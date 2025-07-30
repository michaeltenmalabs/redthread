import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { 
  User, 
  Briefcase, 
  GraduationCap, 
  Award, 
  Download, 
  Wand2, 
  Target,
  FileText,
  BarChart3,
  Brain,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Plus,
  X,
  Eye,
  Edit
} from 'lucide-react';

interface ResumeData {
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedIn: string;
    website: string;
    professionalTitle: string;
    summary: string;
  };
  experience: Array<{
    id: string;
    company: string;
    position: string;
    startDate: string;
    endDate: string;
    current: boolean;
    description: string;
    achievements: string[];
  }>;
  education: Array<{
    id: string;
    institution: string;
    degree: string;
    field: string;
    startDate: string;
    endDate: string;
    gpa?: string;
    honors?: string;
  }>;
  skills: {
    technical: string[];
    soft: string[];
    languages: string[];
    certifications: string[];
  };
  projects: Array<{
    id: string;
    name: string;
    description: string;
    technologies: string[];
    url?: string;
  }>;
}

interface ResumeAnalysis {
  overallScore: number;
  atsScore: number;
  strengthAreas: string[];
  improvementAreas: string[];
  keywordDensity: number;
  recommendations: Array<{
    type: 'critical' | 'important' | 'suggestion';
    category: string;
    message: string;
    example?: string;
  }>;
  comparisonMetrics: {
    lengthOptimal: boolean;
    keywordCoverage: number;
    industryAlignment: number;
  };
}

interface SmartSuggestion {
  type: 'bullet-point' | 'skill' | 'keyword' | 'section';
  content: string;
  context: string;
  confidence: number;
  source: 'corpus-analysis' | 'industry-best-practice' | 'job-description';
}

export default function ResumeBuilder() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Form state
  const [resumeData, setResumeData] = useState<ResumeData>({
    personalInfo: {
      fullName: '',
      email: '',
      phone: '',
      location: '',
      linkedIn: '',
      website: '',
      professionalTitle: '',
      summary: ''
    },
    experience: [],
    education: [],
    skills: {
      technical: [],
      soft: [],
      languages: [],
      certifications: []
    },
    projects: []
  });
  
  // UI state
  const [activeTab, setActiveTab] = useState('personal');
  const [targetJobDescription, setTargetJobDescription] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [currentSkillInput, setCurrentSkillInput] = useState('');
  const [skillCategory, setSkillCategory] = useState<keyof ResumeData['skills']>('technical');

  // Smart suggestions state
  const [smartSuggestions, setSmartSuggestions] = useState<SmartSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Analysis mutation
  const analyzeResumeMutation = useMutation({
    mutationFn: async (data: { resumeData: ResumeData; jobDescription?: string }) => {
      return await apiRequest('POST', '/api/resume-builder/analyze', data);
    },
    onSuccess: (analysis: ResumeAnalysis) => {
      toast({
        title: "Resume Analysis Complete",
        description: `Overall score: ${analysis.overallScore}/100`,
      });
    },
    onError: (error) => {
      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Smart suggestions mutation
  const getSuggestionsMutation = useMutation({
    mutationFn: async (data: { 
      resumeData: ResumeData; 
      jobDescription?: string; 
      context: string;
    }) => {
      return await apiRequest('POST', '/api/resume-builder/suggestions', data);
    },
    onSuccess: (suggestions: SmartSuggestion[]) => {
      setSmartSuggestions(suggestions);
      setShowSuggestions(true);
    }
  });

  // Generate resume mutation
  const generateResumeMutation = useMutation({
    mutationFn: async (data: { 
      resumeData: ResumeData; 
      template: string;
      format: 'pdf' | 'html' | 'docx';
    }) => {
      return await apiRequest('POST', '/api/resume-builder/generate', data);
    },
    onSuccess: (response: { downloadUrl: string; fileName: string }) => {
      // Create download link
      const link = document.createElement('a');
      link.href = response.downloadUrl;
      link.download = response.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: "Resume Generated",
        description: "Your resume has been downloaded successfully.",
      });
    }
  });

  // Helper functions
  const addExperience = () => {
    const newExp = {
      id: Date.now().toString(),
      company: '',
      position: '',
      startDate: '',
      endDate: '',
      current: false,
      description: '',
      achievements: []
    };
    setResumeData(prev => ({
      ...prev,
      experience: [...prev.experience, newExp]
    }));
  };

  const updateExperience = (id: string, field: string, value: any) => {
    setResumeData(prev => ({
      ...prev,
      experience: prev.experience.map(exp => 
        exp.id === id ? { ...exp, [field]: value } : exp
      )
    }));
  };

  const removeExperience = (id: string) => {
    setResumeData(prev => ({
      ...prev,
      experience: prev.experience.filter(exp => exp.id !== id)
    }));
  };

  const addSkill = () => {
    if (!currentSkillInput.trim()) return;
    
    setResumeData(prev => ({
      ...prev,
      skills: {
        ...prev.skills,
        [skillCategory]: [...prev.skills[skillCategory], currentSkillInput.trim()]
      }
    }));
    setCurrentSkillInput('');
  };

  const removeSkill = (category: keyof ResumeData['skills'], skill: string) => {
    setResumeData(prev => ({
      ...prev,
      skills: {
        ...prev.skills,
        [category]: prev.skills[category].filter(s => s !== skill)
      }
    }));
  };

  const getSmartSuggestions = (context: string) => {
    getSuggestionsMutation.mutate({
      resumeData,
      jobDescription: targetJobDescription,
      context
    });
  };

  const applySuggestion = (suggestion: SmartSuggestion) => {
    // Logic to apply suggestion based on type
    if (suggestion.type === 'skill') {
      setResumeData(prev => ({
        ...prev,
        skills: {
          ...prev.skills,
          technical: [...prev.skills.technical, suggestion.content]
        }
      }));
    }
    // Remove applied suggestion
    setSmartSuggestions(prev => prev.filter(s => s !== suggestion));
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Wand2 className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">AI Resume Builder</h1>
              <p className="text-gray-600">Build optimized resumes using insights from 8,500+ professional resumes</p>
            </div>
          </div>
          
          {/* Job Description Input */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Target Job (Optional)
              </CardTitle>
              <CardDescription>
                Paste a job description to get targeted recommendations and keyword optimization
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Paste the job description here for AI-powered optimization..."
                value={targetJobDescription}
                onChange={(e) => setTargetJobDescription(e.target.value)}
                rows={4}
                className="mb-3"
              />
              {targetJobDescription && (
                <Button 
                  onClick={() => getSmartSuggestions('job-optimization')}
                  disabled={getSuggestionsMutation.isPending}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  {getSuggestionsMutation.isPending ? 'Analyzing...' : 'Get Smart Suggestions'}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Resume Builder</CardTitle>
                <CardDescription>
                  Build your resume with AI-powered suggestions and real-time optimization
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="grid w-full grid-cols-5">
                    <TabsTrigger value="personal" className="flex items-center gap-1">
                      <User className="h-4 w-4" />
                      Personal
                    </TabsTrigger>
                    <TabsTrigger value="experience" className="flex items-center gap-1">
                      <Briefcase className="h-4 w-4" />
                      Experience
                    </TabsTrigger>
                    <TabsTrigger value="education" className="flex items-center gap-1">
                      <GraduationCap className="h-4 w-4" />
                      Education
                    </TabsTrigger>
                    <TabsTrigger value="skills" className="flex items-center gap-1">
                      <Award className="h-4 w-4" />
                      Skills
                    </TabsTrigger>
                    <TabsTrigger value="preview" className="flex items-center gap-1">
                      <Eye className="h-4 w-4" />
                      Preview
                    </TabsTrigger>
                  </TabsList>

                  {/* Personal Information Tab */}
                  <TabsContent value="personal" className="space-y-4 mt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="fullName">Full Name *</Label>
                        <Input
                          id="fullName"
                          value={resumeData.personalInfo.fullName}
                          onChange={(e) => setResumeData(prev => ({
                            ...prev,
                            personalInfo: { ...prev.personalInfo, fullName: e.target.value }
                          }))}
                          placeholder="John Doe"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email *</Label>
                        <Input
                          id="email"
                          type="email"
                          value={resumeData.personalInfo.email}
                          onChange={(e) => setResumeData(prev => ({
                            ...prev,
                            personalInfo: { ...prev.personalInfo, email: e.target.value }
                          }))}
                          placeholder="john@example.com"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone</Label>
                        <Input
                          id="phone"
                          value={resumeData.personalInfo.phone}
                          onChange={(e) => setResumeData(prev => ({
                            ...prev,
                            personalInfo: { ...prev.personalInfo, phone: e.target.value }
                          }))}
                          placeholder="+1 (555) 123-4567"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="location">Location</Label>
                        <Input
                          id="location"
                          value={resumeData.personalInfo.location}
                          onChange={(e) => setResumeData(prev => ({
                            ...prev,
                            personalInfo: { ...prev.personalInfo, location: e.target.value }
                          }))}
                          placeholder="San Francisco, CA"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="linkedIn">LinkedIn</Label>
                        <Input
                          id="linkedIn"
                          value={resumeData.personalInfo.linkedIn}
                          onChange={(e) => setResumeData(prev => ({
                            ...prev,
                            personalInfo: { ...prev.personalInfo, linkedIn: e.target.value }
                          }))}
                          placeholder="linkedin.com/in/johndoe"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="website">Website/Portfolio</Label>
                        <Input
                          id="website"
                          value={resumeData.personalInfo.website}
                          onChange={(e) => setResumeData(prev => ({
                            ...prev,
                            personalInfo: { ...prev.personalInfo, website: e.target.value }
                          }))}
                          placeholder="johndoe.com"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="professionalTitle">Professional Title *</Label>
                      <Input
                        id="professionalTitle"
                        value={resumeData.personalInfo.professionalTitle}
                        onChange={(e) => setResumeData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, professionalTitle: e.target.value }
                        }))}
                        placeholder="Senior Software Engineer"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Label htmlFor="summary">Professional Summary</Label>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => getSmartSuggestions('professional-summary')}
                          disabled={getSuggestionsMutation.isPending}
                        >
                          <Sparkles className="h-3 w-3 mr-1" />
                          AI Suggest
                        </Button>
                      </div>
                      <Textarea
                        id="summary"
                        value={resumeData.personalInfo.summary}
                        onChange={(e) => setResumeData(prev => ({
                          ...prev,
                          personalInfo: { ...prev.personalInfo, summary: e.target.value }
                        }))}
                        placeholder="A brief summary of your professional background and key achievements..."
                        rows={4}
                      />
                    </div>
                  </TabsContent>

                  {/* Experience Tab */}
                  <TabsContent value="experience" className="space-y-4 mt-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">Work Experience</h3>
                      <Button onClick={addExperience} size="sm">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Experience
                      </Button>
                    </div>
                    
                    {resumeData.experience.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <Briefcase className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p>No work experience added yet</p>
                        <Button onClick={addExperience} variant="outline" className="mt-2">
                          Add Your First Position
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {resumeData.experience.map((exp, index) => (
                          <Card key={exp.id} className="border-l-4 border-l-blue-500">
                            <CardHeader className="pb-3">
                              <div className="flex items-center justify-between">
                                <h4 className="font-semibold">Position {index + 1}</h4>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeExperience(exp.id)}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label>Company *</Label>
                                  <Input
                                    value={exp.company}
                                    onChange={(e) => updateExperience(exp.id, 'company', e.target.value)}
                                    placeholder="Google"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Position *</Label>
                                  <Input
                                    value={exp.position}
                                    onChange={(e) => updateExperience(exp.id, 'position', e.target.value)}
                                    placeholder="Senior Software Engineer"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>Start Date</Label>
                                  <Input
                                    type="date"
                                    value={exp.startDate}
                                    onChange={(e) => updateExperience(exp.id, 'startDate', e.target.value)}
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label>End Date</Label>
                                  <Input
                                    type="date"
                                    value={exp.endDate}
                                    onChange={(e) => updateExperience(exp.id, 'endDate', e.target.value)}
                                    disabled={exp.current}
                                  />
                                </div>
                              </div>
                              
                              <div className="flex items-center space-x-2">
                                <input
                                  type="checkbox"
                                  id={`current-${exp.id}`}
                                  checked={exp.current}
                                  onChange={(e) => {
                                    updateExperience(exp.id, 'current', e.target.checked);
                                    if (e.target.checked) {
                                      updateExperience(exp.id, 'endDate', '');
                                    }
                                  }}
                                  className="rounded"
                                />
                                <Label htmlFor={`current-${exp.id}`}>Currently working here</Label>
                              </div>
                              
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <Label>Job Description</Label>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => getSmartSuggestions(`experience-${exp.id}`)}
                                    disabled={getSuggestionsMutation.isPending}
                                  >
                                    <Sparkles className="h-3 w-3 mr-1" />
                                    AI Enhance
                                  </Button>
                                </div>
                                <Textarea
                                  value={exp.description}
                                  onChange={(e) => updateExperience(exp.id, 'description', e.target.value)}
                                  placeholder="Describe your responsibilities and achievements..."
                                  rows={4}
                                />
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  {/* Skills Tab */}
                  <TabsContent value="skills" className="space-y-6 mt-6">
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold">Skills & Expertise</h3>
                      
                      {/* Add Skills */}
                      <div className="flex gap-2">
                        <Select value={skillCategory} onValueChange={(value: keyof ResumeData['skills']) => setSkillCategory(value)}>
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="technical">Technical</SelectItem>
                            <SelectItem value="soft">Soft Skills</SelectItem>
                            <SelectItem value="languages">Languages</SelectItem>
                            <SelectItem value="certifications">Certifications</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          value={currentSkillInput}
                          onChange={(e) => setCurrentSkillInput(e.target.value)}
                          placeholder="Add a skill..."
                          onKeyDown={(e) => e.key === 'Enter' && addSkill()}
                          className="flex-1"
                        />
                        <Button onClick={addSkill} disabled={!currentSkillInput.trim()}>
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => getSmartSuggestions('skills')}
                          disabled={getSuggestionsMutation.isPending}
                        >
                          <Sparkles className="h-4 w-4 mr-2" />
                          AI Suggest
                        </Button>
                      </div>

                      {/* Skills Display */}
                      {Object.entries(resumeData.skills).map(([category, skills]) => (
                        <div key={category} className="space-y-2">
                          <h4 className="font-medium capitalize">{category} Skills</h4>
                          <div className="flex flex-wrap gap-2">
                            {skills.map((skill, index) => (
                              <Badge key={index} variant="secondary" className="flex items-center gap-1">
                                {skill}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeSkill(category as keyof ResumeData['skills'], skill)}
                                  className="h-4 w-4 p-0 hover:bg-transparent"
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </Badge>
                            ))}
                            {skills.length === 0 && (
                              <p className="text-gray-500 text-sm">No {category} skills added yet</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  {/* Preview Tab */}
                  <TabsContent value="preview" className="mt-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">Resume Preview</h3>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => analyzeResumeMutation.mutate({ resumeData, jobDescription: targetJobDescription })}
                            disabled={analyzeResumeMutation.isPending}
                            variant="outline"
                          >
                            <BarChart3 className="h-4 w-4 mr-2" />
                            {analyzeResumeMutation.isPending ? 'Analyzing...' : 'Analyze Resume'}
                          </Button>
                          <Button
                            onClick={() => generateResumeMutation.mutate({ 
                              resumeData, 
                              template: 'professional',
                              format: 'pdf'
                            })}
                            disabled={generateResumeMutation.isPending}
                            className="bg-blue-600 hover:bg-blue-700"
                          >
                            <Download className="h-4 w-4 mr-2" />
                            {generateResumeMutation.isPending ? 'Generating...' : 'Download PDF'}
                          </Button>
                        </div>
                      </div>
                      
                      {/* Resume Preview */}
                      <Card className="min-h-96">
                        <CardContent className="p-6">
                          <div className="space-y-6">
                            {/* Header */}
                            <div className="text-center border-b pb-4">
                              <h1 className="text-2xl font-bold">{resumeData.personalInfo.fullName || 'Your Name'}</h1>
                              <p className="text-lg text-gray-600">{resumeData.personalInfo.professionalTitle || 'Professional Title'}</p>
                              <div className="flex justify-center gap-4 mt-2 text-sm text-gray-500">
                                {resumeData.personalInfo.email && <span>{resumeData.personalInfo.email}</span>}
                                {resumeData.personalInfo.phone && <span>{resumeData.personalInfo.phone}</span>}
                                {resumeData.personalInfo.location && <span>{resumeData.personalInfo.location}</span>}
                              </div>
                            </div>
                            
                            {/* Summary */}
                            {resumeData.personalInfo.summary && (
                              <div>
                                <h2 className="text-lg font-semibold mb-2">Professional Summary</h2>
                                <p className="text-gray-700">{resumeData.personalInfo.summary}</p>
                              </div>
                            )}
                            
                            {/* Experience */}
                            {resumeData.experience.length > 0 && (
                              <div>
                                <h2 className="text-lg font-semibold mb-3">Work Experience</h2>
                                <div className="space-y-4">
                                  {resumeData.experience.map((exp) => (
                                    <div key={exp.id} className="border-l-2 border-blue-500 pl-4">
                                      <h3 className="font-semibold">{exp.position}</h3>
                                      <p className="text-gray-600">{exp.company} • {exp.startDate} - {exp.current ? 'Present' : exp.endDate}</p>
                                      {exp.description && <p className="mt-2 text-gray-700">{exp.description}</p>}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                            
                            {/* Skills */}
                            {Object.values(resumeData.skills).some(skills => skills.length > 0) && (
                              <div>
                                <h2 className="text-lg font-semibold mb-3">Skills</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  {Object.entries(resumeData.skills).map(([category, skills]) => (
                                    skills.length > 0 && (
                                      <div key={category}>
                                        <h3 className="font-medium capitalize mb-2">{category}</h3>
                                        <div className="flex flex-wrap gap-1">
                                          {skills.map((skill, index) => (
                                            <Badge key={index} variant="outline" className="text-xs">
                                              {skill}
                                            </Badge>
                                          ))}
                                        </div>
                                      </div>
                                    )
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Analysis Results */}
            {analyzeResumeMutation.data && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Resume Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Overall Score</span>
                        <span className="font-medium">{analyzeResumeMutation.data.overallScore}/100</span>
                      </div>
                      <Progress value={analyzeResumeMutation.data.overallScore} className="h-2" />
                    </div>
                    
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>ATS Compatibility</span>
                        <span className="font-medium">{analyzeResumeMutation.data.atsScore}/100</span>
                      </div>
                      <Progress value={analyzeResumeMutation.data.atsScore} className="h-2" />
                    </div>
                  </div>
                  
                  {analyzeResumeMutation.data.recommendations.slice(0, 3).map((rec, index) => (
                    <Alert key={index} className={rec.type === 'critical' ? 'border-red-200' : 'border-blue-200'}>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-sm">
                        <span className="font-medium">{rec.category}:</span> {rec.message}
                      </AlertDescription>
                    </Alert>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Smart Suggestions */}
            {showSuggestions && smartSuggestions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5" />
                    AI Suggestions
                  </CardTitle>
                  <CardDescription>
                    Based on analysis of {(8532).toLocaleString()} resumes
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {smartSuggestions.slice(0, 5).map((suggestion, index) => (
                    <div key={index} className="p-3 border rounded-lg">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-sm font-medium mb-1">{suggestion.content}</p>
                          <p className="text-xs text-gray-500">{suggestion.context}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline" className="text-xs">
                              {Math.round(suggestion.confidence * 100)}% confidence
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              {suggestion.source.replace('-', ' ')}
                            </Badge>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => applySuggestion(suggestion)}
                          className="ml-2"
                        >
                          <CheckCircle className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Quick Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Resume Stats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Sections Completed</span>
                  <span className="font-medium">
                    {[
                      resumeData.personalInfo.fullName && resumeData.personalInfo.email,
                      resumeData.experience.length > 0,
                      Object.values(resumeData.skills).some(skills => skills.length > 0)
                    ].filter(Boolean).length}/3
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Work Experience</span>
                  <span className="font-medium">{resumeData.experience.length} positions</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Skills</span>
                  <span className="font-medium">
                    {Object.values(resumeData.skills).reduce((total, skills) => total + skills.length, 0)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}