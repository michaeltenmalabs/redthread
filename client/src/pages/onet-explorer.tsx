import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, Database, TrendingUp, Users, BookOpen, Target } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface OccupationData {
  code: string;
  title: string;
  description: string;
  typical_education: string;
  work_experience: string;
  job_training: string;
  median_wages: number;
  employment_outlook: string;
  job_openings: number;
}

interface SkillData {
  skill_id: string;
  skill_name: string;
  level_required: number;
  importance: number;
  occupation_code: string;
}

interface TaskData {
  task_id: string;
  task_description: string;
  importance: number;
  frequency: number;
  occupation_code: string;
}

export default function ONetExplorer() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedOccupation, setSelectedOccupation] = useState<string | null>(null);

  // Search occupations
  const searchMutation = useMutation({
    mutationFn: (params: { query: string; category: string }) => 
      apiRequest('POST', '/api/onet/search', params),
    onError: (error: any) => {
      toast({
        title: "Search Failed",
        description: error.message || "Failed to search O*NET database",
        variant: "destructive",
      });
    },
  });

  // Get occupation details
  const { data: occupationDetails } = useQuery({
    queryKey: ['/api/onet/occupation', selectedOccupation],
    enabled: !!selectedOccupation,
  });

  // Get occupation skills
  const { data: occupationSkills } = useQuery({
    queryKey: ['/api/onet/skills', selectedOccupation],
    enabled: !!selectedOccupation,
  });

  // Get occupation tasks
  const { data: occupationTasks } = useQuery({
    queryKey: ['/api/onet/tasks', selectedOccupation],
    enabled: !!selectedOccupation,
  });

  // Get database stats
  const { data: dbStats } = useQuery({
    queryKey: ['/api/onet/stats'],
  });

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      toast({
        title: "Search Required",
        description: "Please enter a job title, skill, or keyword to search",
        variant: "destructive",
      });
      return;
    }
    searchMutation.mutate({ query: searchQuery, category: selectedCategory });
  };

  const searchResults = searchMutation.data || [];

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">O*NET Career Explorer</h1>
          <p className="text-muted-foreground">
            Explore occupational data, skills, and career pathways from the O*NET® 29.3 Database
          </p>
        </div>
        {dbStats && (
          <Card className="w-64">
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-blue-600">{dbStats.total_occupations?.toLocaleString()}</div>
              <div className="text-sm text-muted-foreground">Total Occupations</div>
            </CardContent>
          </Card>
        )}
      </div>

      <Tabs defaultValue="search" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="search" className="flex items-center gap-2">
            <Search className="h-4 w-4" />
            Search
          </TabsTrigger>
          <TabsTrigger value="details" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Details
          </TabsTrigger>
          <TabsTrigger value="skills" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            Skills
          </TabsTrigger>
          <TabsTrigger value="tasks" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Tasks
          </TabsTrigger>
        </TabsList>

        {/* Search Tab */}
        <TabsContent value="search">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Search Occupations
              </CardTitle>
              <CardDescription>
                Search the O*NET database by job title, industry, or keywords
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <Input
                    placeholder="Enter job title, skill, or keyword..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  />
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="management">Management</SelectItem>
                    <SelectItem value="business">Business & Financial</SelectItem>
                    <SelectItem value="computer">Computer & Mathematical</SelectItem>
                    <SelectItem value="engineering">Architecture & Engineering</SelectItem>
                    <SelectItem value="science">Life, Physical & Social Science</SelectItem>
                    <SelectItem value="healthcare">Healthcare</SelectItem>
                    <SelectItem value="education">Education & Training</SelectItem>
                    <SelectItem value="arts">Arts, Design & Media</SelectItem>
                    <SelectItem value="legal">Legal</SelectItem>
                    <SelectItem value="service">Service</SelectItem>
                    <SelectItem value="sales">Sales</SelectItem>
                    <SelectItem value="office">Office & Administrative</SelectItem>
                    <SelectItem value="farming">Farming, Fishing & Forestry</SelectItem>
                    <SelectItem value="construction">Construction & Extraction</SelectItem>
                    <SelectItem value="maintenance">Installation & Maintenance</SelectItem>
                    <SelectItem value="production">Production</SelectItem>
                    <SelectItem value="transportation">Transportation</SelectItem>
                  </SelectContent>
                </Select>
                <Button 
                  onClick={handleSearch}
                  disabled={searchMutation.isPending}
                  className="flex items-center gap-2"
                >
                  <Search className="h-4 w-4" />
                  Search
                </Button>
              </div>

              {searchMutation.isPending && (
                <div className="text-center py-8">
                  <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
                  <p>Searching O*NET database...</p>
                </div>
              )}

              {searchResults.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Search Results ({searchResults.length})</h3>
                  <div className="grid gap-4">
                    {searchResults.map((occupation: OccupationData) => (
                      <Card 
                        key={occupation.code} 
                        className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                          selectedOccupation === occupation.code ? 'ring-2 ring-primary' : ''
                        }`}
                        onClick={() => setSelectedOccupation(occupation.code)}
                      >
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <h4 className="font-semibold">{occupation.title}</h4>
                                <Badge variant="outline">{occupation.code}</Badge>
                              </div>
                              <p className="text-sm text-muted-foreground line-clamp-2">
                                {occupation.description}
                              </p>
                              <div className="flex gap-4 text-sm">
                                {occupation.typical_education && (
                                  <span>📚 {occupation.typical_education}</span>
                                )}
                                {occupation.median_wages && (
                                  <span>💰 ${occupation.median_wages.toLocaleString()}/year</span>
                                )}
                                {occupation.employment_outlook && (
                                  <span>📈 {occupation.employment_outlook}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {searchMutation.isSuccess && searchResults.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No occupations found for "{searchQuery}"</p>
                  <p className="text-sm">Try different keywords or check spelling</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Details Tab */}
        <TabsContent value="details">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Occupation Details
              </CardTitle>
              <CardDescription>
                Detailed information about the selected occupation
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedOccupation && occupationDetails ? (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-semibold mb-2">{occupationDetails.title}</h3>
                    <Badge className="mb-4">{occupationDetails.code}</Badge>
                    <p className="text-muted-foreground leading-relaxed">
                      {occupationDetails.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card>
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold text-green-600">
                          ${occupationDetails.median_wages?.toLocaleString() || 'N/A'}
                        </div>
                        <div className="text-sm text-muted-foreground">Median Annual Wage</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="text-2xl font-bold text-blue-600">
                          {occupationDetails.job_openings?.toLocaleString() || 'N/A'}
                        </div>
                        <div className="text-sm text-muted-foreground">Annual Job Openings</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="text-sm font-medium text-orange-600">
                          {occupationDetails.typical_education || 'N/A'}
                        </div>
                        <div className="text-sm text-muted-foreground">Typical Education</div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="p-4">
                        <div className="text-sm font-medium text-purple-600">
                          {occupationDetails.employment_outlook || 'N/A'}
                        </div>
                        <div className="text-sm text-muted-foreground">Employment Outlook</div>
                      </CardContent>
                    </Card>
                  </div>

                  {occupationDetails.work_experience && (
                    <div>
                      <h4 className="font-semibold mb-2">Work Experience Requirements</h4>
                      <p className="text-muted-foreground">{occupationDetails.work_experience}</p>
                    </div>
                  )}

                  {occupationDetails.job_training && (
                    <div>
                      <h4 className="font-semibold mb-2">On-the-Job Training</h4>
                      <p className="text-muted-foreground">{occupationDetails.job_training}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Select an occupation from the search results to view details</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Skills Tab */}
        <TabsContent value="skills">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Required Skills
              </CardTitle>
              <CardDescription>
                Key skills and their importance levels for this occupation
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedOccupation && occupationSkills ? (
                <div className="space-y-4">
                  {occupationSkills.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Skill</TableHead>
                          <TableHead className="text-center">Importance</TableHead>
                          <TableHead className="text-center">Level Required</TableHead>
                          <TableHead className="text-center">Rating</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {occupationSkills.map((skill: SkillData) => (
                          <TableRow key={skill.skill_id}>
                            <TableCell className="font-medium">{skill.skill_name}</TableCell>
                            <TableCell className="text-center">
                              <Badge 
                                variant={skill.importance >= 4 ? 'default' : skill.importance >= 3 ? 'secondary' : 'outline'}
                                className={
                                  skill.importance >= 4 
                                    ? 'bg-red-100 text-red-800 border-red-300' 
                                    : skill.importance >= 3
                                    ? 'bg-orange-100 text-orange-800 border-orange-300'
                                    : 'bg-gray-100 text-gray-800 border-gray-300'
                                }
                              >
                                {skill.importance}/5
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex justify-center">
                                <div className="w-16 bg-gray-200 rounded-full h-2 relative">
                                  <div 
                                    className="bg-blue-600 h-2 rounded-full" 
                                    style={{ width: `${(skill.level_required / 7) * 100}%` }}
                                  />
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-center">{skill.level_required}/7</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No skills data available for this occupation</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Select an occupation to view required skills</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tasks Tab */}
        <TabsContent value="tasks">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Job Tasks
              </CardTitle>
              <CardDescription>
                Typical tasks and responsibilities for this occupation
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedOccupation && occupationTasks ? (
                <div className="space-y-4">
                  {occupationTasks.length > 0 ? (
                    <div className="space-y-4">
                      {occupationTasks.map((task: TaskData, index: number) => (
                        <Card key={task.task_id}>
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <Badge variant="outline">Task #{index + 1}</Badge>
                                  <Badge 
                                    variant={task.importance >= 4 ? 'default' : 'secondary'}
                                    className={
                                      task.importance >= 4 
                                        ? 'bg-green-100 text-green-800 border-green-300' 
                                        : 'bg-blue-100 text-blue-800 border-blue-300'
                                    }
                                  >
                                    Importance: {task.importance}/5
                                  </Badge>
                                  <Badge 
                                    variant={task.frequency >= 4 ? 'default' : 'secondary'}
                                    className={
                                      task.frequency >= 4 
                                        ? 'bg-purple-100 text-purple-800 border-purple-300' 
                                        : 'bg-gray-100 text-gray-800 border-gray-300'
                                    }
                                  >
                                    Frequency: {task.frequency}/5
                                  </Badge>
                                </div>
                                <p className="text-muted-foreground leading-relaxed">
                                  {task.task_description}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No tasks data available for this occupation</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Select an occupation to view job tasks</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}