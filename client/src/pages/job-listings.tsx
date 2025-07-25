import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { MapPin, DollarSign, Building, Clock, Target, TrendingUp, AlertCircle, Users, ExternalLink, FileText } from "lucide-react";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { JobListing, ResumeAnalysis, ResumeJobMatch } from "@shared/schema";

export default function JobListings() {
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [analyzingJobId, setAnalyzingJobId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch job listings
  const { data: jobListings, isLoading: jobsLoading } = useQuery({
    queryKey: ["/api/job-listings"],
  });

  // Fetch recent resume analyses for dropdown
  const { data: recentAnalyses, isLoading: resumesLoading } = useQuery({
    queryKey: ["/api/analyses/recent"],
  });

  // Auto-select the first resume if available and none selected
  useEffect(() => {
    if (Array.isArray(recentAnalyses) && recentAnalyses.length > 0 && !selectedResumeId) {
      setSelectedResumeId(recentAnalyses[0].id);
    }
  }, [recentAnalyses, selectedResumeId]);

  // Mutation for analyzing resume-job match
  const matchMutation = useMutation({
    mutationFn: async ({ resumeAnalysisId, jobListingId }: { resumeAnalysisId: number; jobListingId: string }) => {
      const response = await apiRequest("POST", "/api/analyze-resume-job-match", {
        resumeAnalysisId,
        jobListingId,
      });
      return response.json();
    },
    onSuccess: (data: ResumeJobMatch, variables) => {
      toast({
        title: "Match Analysis Complete",
        description: `Match score: ${data.matchScore}% for this position`,
      });
      setAnalyzingJobId(null);
    },
    onError: (error) => {
      toast({
        title: "Analysis Failed",
        description: "Failed to analyze job match. Please try again.",
        variant: "destructive",
      });
      setAnalyzingJobId(null);
    },
  });

  const handleAnalyzeMatch = (jobId: string) => {
    if (!selectedResumeId) {
      toast({
        title: "Select Resume",
        description: "Please select a resume to analyze the match",
        variant: "destructive",
      });
      return;
    }

    setAnalyzingJobId(jobId);
    matchMutation.mutate({ resumeAnalysisId: selectedResumeId, jobListingId: jobId });
  };

  const getExperienceBadgeColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'entry-level':
      case 'entry': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'mid-senior level':
      case 'mid': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'senior level':
      case 'senior': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'associate': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
    }
  };

  const formatSalary = (job: JobListing) => {
    if (job.salary) return job.salary;
    if (job.salaryInfo && job.salaryInfo.length > 0 && job.salaryInfo[0]) {
      return job.salaryInfo.length === 2 
        ? `${job.salaryInfo[0]} - ${job.salaryInfo[1]}`
        : job.salaryInfo[0];
    }
    return null;
  };

  const getJobTypeBadgeColor = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'full-time': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200';
      case 'part-time': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'contract': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'internship': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
    }
  };

  if (jobsLoading || resumesLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-slate-300 border-t-slate-600 rounded-full" aria-label="Loading"/>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero Section - matching Resume Analysis styling */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-4">Job Listings & Resume Matching</h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          Find the perfect job match for your resume using AI-powered analysis. Select a resume and discover compatible opportunities.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Resume Selection Sidebar */}
        <div className="lg:col-span-1">
          <Card className="p-6">
            <CardContent className="p-0">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">Resume Selection</h3>
              
              {Array.isArray(recentAnalyses) && recentAnalyses.length > 0 ? (
                <div>
                  <Label htmlFor="resume-select" className="block text-sm font-medium text-slate-700 mb-2">
                    Choose Resume for Matching
                  </Label>
                  <Select onValueChange={(value) => setSelectedResumeId(parseInt(value))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select resume..." />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.isArray(recentAnalyses) && recentAnalyses.map((analysis: ResumeAnalysis) => (
                        <SelectItem key={analysis.id} value={analysis.id.toString()}>
                          {analysis.filename} ({analysis.overallScore}% score)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  {selectedResumeId && (
                    <div className="mt-4 p-3 bg-slate-50 rounded-lg">
                      <p className="text-sm text-slate-600">
                        Selected resume will be matched against job requirements
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-6">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                  <p className="text-sm text-slate-600 mb-4">
                    No analyzed resumes found. Upload a resume first to enable job matching.
                  </p>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/">Upload Resume</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Job Listings Grid */}
        <div className="lg:col-span-3">
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {Array.isArray(jobListings) && jobListings.map((job: JobListing) => (
              <Card key={job.id} className="hover:shadow-lg transition-all duration-200 border-slate-200 bg-white">
                <CardHeader className="space-y-3 pb-4">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1 min-w-0">
                      <CardTitle className="text-lg leading-tight text-slate-900 truncate">
                        {job.title}
                      </CardTitle>
                      <div className="flex items-center gap-1 text-slate-600">
                        <Building className="h-4 w-4 flex-shrink-0" />
                        <span className="text-sm truncate">{job.companyName}</span>
                      </div>
                    </div>
                    {job.companyLogo && (
                      <img 
                        src={job.companyLogo} 
                        alt={`${job.companyName} logo`}
                        className="w-10 h-10 rounded-lg object-cover flex-shrink-0 ml-2"
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-1 text-sm text-slate-600">
                      <MapPin className="h-4 w-4 flex-shrink-0" />
                      <span className="truncate">{job.location}</span>
                    </div>
                    
                    {formatSalary(job) && (
                      <div className="flex items-center gap-1 text-sm text-slate-600">
                        <DollarSign className="h-4 w-4 flex-shrink-0" />
                        <span className="font-medium text-slate-900">
                          {formatSalary(job)}
                        </span>
                      </div>
                    )}

                    {job.applicantsCount && (
                      <div className="flex items-center gap-1 text-sm text-slate-600">
                        <Users className="h-4 w-4 flex-shrink-0" />
                        <span>{job.applicantsCount} applicants</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {job.seniorityLevel && (
                      <Badge className={getExperienceBadgeColor(job.seniorityLevel)}>
                        {job.seniorityLevel}
                      </Badge>
                    )}
                    {job.employmentType && (
                      <Badge className={getJobTypeBadgeColor(job.employmentType)}>
                        {job.employmentType}
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="pt-0">
                  <div className="space-y-4">
                    {/* Job Description Preview */}
                    <div>
                      <h4 className="text-sm font-medium text-slate-900 mb-2">Description</h4>
                      <p className="text-sm text-slate-600 line-clamp-3">
                        {job.descriptionText ? job.descriptionText.substring(0, 150) + "..." : "No description available"}
                      </p>
                    </div>

                    {/* Benefits */}
                    {Array.isArray(job.benefits) && job.benefits.length > 0 && job.benefits[0] && (
                      <div>
                        <h4 className="text-sm font-medium text-slate-900 mb-2">Benefits</h4>
                        <div className="flex flex-wrap gap-1">
                          {job.benefits.slice(0, 3).map((benefit, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {benefit}
                            </Badge>
                          ))}
                          {job.benefits.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{job.benefits.length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={() => handleAnalyzeMatch(job.id)}
                        disabled={!selectedResumeId || analyzingJobId === job.id}
                        className="flex-1"
                        size="sm"
                      >
                        {analyzingJobId === job.id ? (
                          <>
                            <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                            Analyzing...
                          </>
                        ) : (
                          <>
                            <Target className="w-4 h-4 mr-1" />
                            Match Resume
                          </>
                        )}
                      </Button>
                      
                      {(job.link || job.applyUrl) && (
                        <Button asChild variant="outline" size="sm">
                          <a 
                            href={job.applyUrl || job.link} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {(!Array.isArray(jobListings) || jobListings.length === 0) && (
            <div className="text-center py-12">
              <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">No Job Listings Found</h3>
              <p className="text-slate-600">
                Check back later for new job opportunities.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}