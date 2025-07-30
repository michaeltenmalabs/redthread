import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, TrendingUp, TrendingDown, Clock, FileText, Star } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface RankedResume {
  id: string;
  fileName: string;
  s3Key: string;
  overallScore: number;
  atsScore: number;
  matchScore: number;
  ranking: number;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
  analysisDate: string;
  fileSize: number;
  extractedText: string;
  analysisMetrics: {
    keywordDensity: number;
    contentQuality: number;
    structureScore: number;
    achievementQuantification: number;
  };
}

interface RankingBatch {
  id: string;
  totalProcessed: number;
  avgScore: number;
  topPerformers: RankedResume[];
  bottomPerformers: RankedResume[];
  completedAt: string;
  processingTimeMs: number;
}

export default function ResumeRanking() {
  const [selectedBatch, setSelectedBatch] = useState<RankingBatch | null>(null);
  const queryClient = useQueryClient();

  const rankMutation = useMutation({
    mutationFn: async (sampleSize: number) => {
      const response = await apiRequest('POST', '/api/ranking/analyze', { sampleSize });
      return response.json();
    },
    onSuccess: (batch: RankingBatch) => {
      setSelectedBatch(batch);
      toast({
        title: "Ranking Complete",
        description: `Analyzed ${batch.totalProcessed} resumes in ${(batch.processingTimeMs / 1000).toFixed(1)}s`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ranking Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const startRanking = (sampleSize: number) => {
    rankMutation.mutate(sampleSize);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (score: number): "default" | "secondary" | "destructive" | "outline" => {
    if (score >= 80) return 'default';
    if (score >= 60) return 'secondary';
    return 'destructive';
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Resume Ranking System</h1>
          <p className="text-muted-foreground">
            Analyze and rank resumes from the 8,500+ corpus to understand success patterns
          </p>
        </div>
      </div>

      {/* Control Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Start Ranking Analysis
          </CardTitle>
          <CardDescription>
            Process a sample of resumes to create rankings and identify top performers
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Button 
              onClick={() => startRanking(10)}
              disabled={rankMutation.isPending}
              className="flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Rank 10 Resumes
            </Button>
            <Button 
              onClick={() => startRanking(25)}
              disabled={rankMutation.isPending}
              variant="outline"
              className="flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Rank 25 Resumes
            </Button>
            <Button 
              onClick={() => startRanking(50)}
              disabled={rankMutation.isPending}
              variant="outline"
              className="flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              Rank 50 Resumes
            </Button>
          </div>
          
          {rankMutation.isPending && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 animate-spin" />
                <span>Processing resumes and generating rankings...</span>
              </div>
              <Progress value={undefined} className="w-full" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results Display */}
      {selectedBatch && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5" />
              Ranking Results
            </CardTitle>
            <CardDescription>
              Batch ID: {selectedBatch.id} • Completed: {new Date(selectedBatch.completedAt).toLocaleString()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold">{selectedBatch.totalProcessed}</div>
                  <div className="text-sm text-muted-foreground">Resumes Processed</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold">{selectedBatch.avgScore}</div>
                  <div className="text-sm text-muted-foreground">Average Score</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold">{(selectedBatch.processingTimeMs / 1000).toFixed(1)}s</div>
                  <div className="text-sm text-muted-foreground">Processing Time</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold">{selectedBatch.topPerformers[0]?.overallScore || 0}</div>
                  <div className="text-sm text-muted-foreground">Top Score</div>
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="top" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="top" className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Top Performers
                </TabsTrigger>
                <TabsTrigger value="bottom" className="flex items-center gap-2">
                  <TrendingDown className="h-4 w-4" />
                  Bottom Performers
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="top" className="space-y-4">
                <h3 className="text-lg font-semibold">Top Performing Resumes</h3>
                {selectedBatch.topPerformers.map((resume) => (
                  <ResumeCard key={resume.id} resume={resume} />
                ))}
              </TabsContent>
              
              <TabsContent value="bottom" className="space-y-4">
                <h3 className="text-lg font-semibold">Bottom Performing Resumes</h3>
                {selectedBatch.bottomPerformers.map((resume) => (
                  <ResumeCard key={resume.id} resume={resume} />
                ))}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ResumeCard({ resume }: { resume: RankedResume }) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (score: number): "default" | "secondary" | "destructive" | "outline" => {
    if (score >= 80) return 'default';
    if (score >= 60) return 'secondary';
    return 'destructive';
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h4 className="font-semibold text-lg">#{resume.ranking} - {resume.fileName}</h4>
            <p className="text-sm text-muted-foreground">
              Size: {(resume.fileSize / 1024).toFixed(1)}KB • 
              Analyzed: {new Date(resume.analysisDate).toLocaleDateString()}
            </p>
          </div>
          <Badge variant={getScoreBadgeVariant(resume.overallScore)}>
            Score: {resume.overallScore}
          </Badge>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          <div>
            <div className="text-sm font-medium">Overall Score</div>
            <div className={`text-2xl font-bold ${getScoreColor(resume.overallScore)}`}>
              {resume.overallScore}
            </div>
            <Progress value={resume.overallScore} className="h-2" />
          </div>
          <div>
            <div className="text-sm font-medium">ATS Score</div>
            <div className={`text-2xl font-bold ${getScoreColor(resume.atsScore)}`}>
              {resume.atsScore}
            </div>
            <Progress value={resume.atsScore} className="h-2" />
          </div>
          <div>
            <div className="text-sm font-medium">Content Quality</div>
            <div className={`text-2xl font-bold ${getScoreColor(resume.analysisMetrics.contentQuality)}`}>
              {resume.analysisMetrics.contentQuality}
            </div>
            <Progress value={resume.analysisMetrics.contentQuality} className="h-2" />
          </div>
          <div>
            <div className="text-sm font-medium">Structure</div>
            <div className={`text-2xl font-bold ${getScoreColor(resume.analysisMetrics.structureScore)}`}>
              {resume.analysisMetrics.structureScore}
            </div>
            <Progress value={resume.analysisMetrics.structureScore} className="h-2" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h5 className="font-medium text-green-600 mb-2">Strengths</h5>
            <ul className="text-sm space-y-1">
              {resume.strengths.slice(0, 3).map((strength, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">•</span>
                  {strength}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h5 className="font-medium text-red-600 mb-2">Areas for Improvement</h5>
            <ul className="text-sm space-y-1">
              {resume.weaknesses.slice(0, 3).map((weakness, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-red-500 mt-1">•</span>
                  {weakness}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-4 p-3 bg-muted rounded-lg">
          <h5 className="font-medium mb-2">Resume Preview</h5>
          <p className="text-sm text-muted-foreground line-clamp-3">
            {resume.extractedText}...
          </p>
        </div>
      </CardContent>
    </Card>
  );
}