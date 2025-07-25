import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { MapPin, DollarSign, Building, Clock, Target, TrendingUp, AlertCircle } from "lucide-react";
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
    switch (level) {
      case 'entry': return 'bg-green-100 text-green-800';
      case 'mid': return 'bg-blue-100 text-blue-800';
      case 'senior': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getJobTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'full-time': return 'bg-emerald-100 text-emerald-800';
      case 'part-time': return 'bg-yellow-100 text-yellow-800';
      case 'contract': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (jobsLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-80 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent">
            Job Listings & Resume Matching
          </h1>
          <p className="text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Find your perfect role and see how well your resume matches with AI-powered analysis
          </p>
        </div>

        {/* Resume Selection */}
        <Card className="border-red-200 dark:border-red-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-red-600" />
              Resume Selection
            </CardTitle>
            <CardDescription>
              Choose which resume to use for job matching analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Select
                  value={selectedResumeId?.toString() || ""}
                  onValueChange={(value) => setSelectedResumeId(parseInt(value))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a resume to use for matching..." />
                  </SelectTrigger>
                  <SelectContent>
                    {resumesLoading ? (
                      <SelectItem value="loading" disabled>Loading resumes...</SelectItem>
                    ) : recentAnalyses?.length > 0 ? (
                      recentAnalyses.map((resume: ResumeAnalysis) => (
                        <SelectItem key={resume.id} value={resume.id.toString()}>
                          {resume.filename} - Score: {resume.overallScore}/100
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="none" disabled>
                        No resumes found. Upload a resume first.
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
              {selectedResumeId && (
                <Badge variant="outline" className="text-green-700 border-green-200">
                  Resume Selected
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Job Listings Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {jobListings?.map((job: JobListing) => (
            <Card key={job.id} className="hover:shadow-lg transition-all duration-200 border-gray-200 dark:border-gray-700">
              <CardHeader className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg leading-tight">{job.title}</CardTitle>
                    <div className="flex items-center gap-1 text-gray-600 dark:text-gray-300">
                      <Building className="h-4 w-4" />
                      <span className="text-sm">{job.company}</span>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Badge className={getExperienceBadgeColor(job.experienceLevel)}>
                      {job.experienceLevel}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300">
                    <MapPin className="h-4 w-4" />
                    <span>{job.location}</span>
                  </div>
                  
                  {job.salaryRange && (
                    <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300">
                      <DollarSign className="h-4 w-4" />
                      <span>{job.salaryRange}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300">
                    <Clock className="h-4 w-4" />
                    <span>
                      {job.postedDate ? new Date(job.postedDate).toLocaleDateString() : 'Recently posted'}
                    </span>
                  </div>
                </div>

                <div className="flex gap-1">
                  <Badge className={getJobTypeBadgeColor(job.jobType)}>
                    {job.jobType}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium text-sm mb-2">Description</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3">
                    {job.description}
                  </p>
                </div>

                {job.requirements && (
                  <div>
                    <h4 className="font-medium text-sm mb-2">Requirements</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                      {job.requirements}
                    </p>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleAnalyzeMatch(job.id)}
                    disabled={!selectedResumeId || analyzingJobId === job.id}
                  >
                    {analyzingJobId === job.id ? (
                      <>
                        <div className="animate-spin w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full mr-2" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <TrendingUp className="h-4 w-4 mr-2" />
                        Analyze Match
                      </>
                    )}
                  </Button>
                  
                  {job.applicationUrl && (
                    <Button
                      size="sm"
                      className="bg-red-600 hover:bg-red-700"
                      onClick={() => window.open(job.applicationUrl, '_blank')}
                    >
                      Apply
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* No Jobs State */}
        {jobListings?.length === 0 && (
          <Card className="text-center p-8">
            <CardContent>
              <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                No Job Listings Found
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Check back later for new opportunities
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}