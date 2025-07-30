import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertCircle, TrendingUp, TrendingDown, Clock, FileText, Star, Terminal, History, Download, Play, Trash2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface RankedResume {
  id: string;
  filename: string;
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
    experienceDepth: number;
    skillsAlignment: number;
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

interface ProcessingProgress {
  currentResume: number;
  totalResumes: number;
  currentFile: string;
  stage: 'downloading' | 'parsing' | 'analyzing' | 'completed' | 'error';
  message: string;
  elapsedTimeMs: number;
}

interface RankingHistory {
  batchId: string;
  resumeKeys: string[];
  startTime: string;
  completionTime: string;
  sampleSize: number;
  avgScore: number;
  topScore: number;
  processingTimeMs: number;
}

interface RankingStats {
  totalBatches: number;
  totalResumesRanked: number;
  avgProcessingTime: number;
  lastRankingDate: string | null;
}

export default function ResumeRanking() {
  const [selectedBatch, setSelectedBatch] = useState<RankingBatch | null>(null);
  const [progress, setProgress] = useState<ProcessingProgress | null>(null);
  const [consoleLog, setConsoleLog] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<string>('results');
  const consoleRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // Fetch ranking history and stats
  const { data: historyData } = useQuery({
    queryKey: ['/api/ranking/history'],
    refetchInterval: 1000, // Refresh every second during processing
  });

  // Auto-select the most recent batch when history loads
  useEffect(() => {
    if (historyData?.history && historyData.history.length > 0 && !selectedBatch) {
      const mostRecentBatch = historyData.history[0];
      // Create a mock batch object for display
      const mockBatch: RankingBatch = {
        id: mostRecentBatch.batchId,
        totalProcessed: mostRecentBatch.sampleSize,
        avgScore: mostRecentBatch.avgScore,
        topPerformers: [],
        bottomPerformers: [],
        completedAt: mostRecentBatch.completionTime,
        processingTimeMs: mostRecentBatch.processingTimeMs
      };
      setSelectedBatch(mockBatch);
    }
  }, [historyData?.history, selectedBatch]);

  const addConsoleLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = `[${timestamp}] ${message}`;
    setConsoleLog(prev => {
      const newLog = [...prev, logEntry];
      return newLog.slice(-50);
    });
  };

  const rankMutation = useMutation({
    mutationFn: async (sampleSize: number) => {
      addConsoleLog(`Starting ranking analysis for ${sampleSize} resumes...`);
      setActiveTab('console');
      
      const response = await apiRequest('POST', '/api/ranking/analyze', { sampleSize });
      return response.json();
    },
    onSuccess: (batch: RankingBatch) => {
      setSelectedBatch(batch);
      setProgress(null);
      addConsoleLog(`✅ Ranking completed! Analyzed ${batch.totalProcessed} resumes in ${(batch.processingTimeMs / 1000).toFixed(1)}s`);
      addConsoleLog(`📊 Average score: ${batch.avgScore}/100`);
      addConsoleLog(`🏆 Top performer: ${batch.topPerformers[0]?.overallScore}/100`);
      
      // Refresh history data
      queryClient.invalidateQueries({ queryKey: ['/api/ranking/history'] });
      
      // Switch to results tab
      setTimeout(() => setActiveTab('results'), 1000);
      
      toast({
        title: "Ranking Complete",
        description: `Analyzed ${batch.totalProcessed} resumes in ${(batch.processingTimeMs / 1000).toFixed(1)}s`,
      });
    },
    onError: (error: Error) => {
      setProgress(null);
      addConsoleLog(`❌ Ranking failed: ${error.message}`);
      
      toast({
        title: "Ranking Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Poll for progress updates during processing
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (rankMutation.isPending) {
      interval = setInterval(async () => {
        try {
          const response = await apiRequest('GET', '/api/ranking/progress');
          const progressData = await response.json();
          
          if (progressData) {
            setProgress(progressData);
            
            // Add to console log
            const timestamp = new Date().toLocaleTimeString();
            const logEntry = `[${timestamp}] ${progressData.message}`;
            
            setConsoleLog(prev => {
              const newLog = [...prev, logEntry];
              return newLog.slice(-50); // Keep last 50 entries
            });
            
            // Auto-scroll console
            if (consoleRef.current) {
              consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
            }
          }
        } catch (error) {
          console.warn('Failed to fetch progress:', error);
        }
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [rankMutation.isPending]);

  const startRanking = (sampleSize: number) => {
    rankMutation.mutate(sampleSize);
  };

  const clearMutation = useMutation({
    mutationFn: () => apiRequest('DELETE', '/api/ranking/history'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ranking/history'] });
      toast({
        title: "History Cleared",
        description: "All ranking data has been cleared successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Clear Failed",
        description: error.message || "Failed to clear ranking data",
        variant: "destructive",
      });
    },
  });

  const clearHistory = () => {
    clearMutation.mutate();
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Resume Ranking System</h1>
          <p className="text-muted-foreground">
            AI-powered analysis and ranking of resume corpus for ML training data generation
          </p>
        </div>
      </div>

      {/* Statistics Overview */}
      {historyData?.stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{historyData.stats.totalResumesRanked}</div>
              <div className="text-sm text-muted-foreground">Total Resumes Ranked</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{historyData.stats.totalBatches}</div>
              <div className="text-sm text-muted-foreground">Ranking Batches</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{(historyData.stats.avgProcessingTime / 1000).toFixed(1)}s</div>
              <div className="text-sm text-muted-foreground">Avg Processing Time</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">
                {historyData.stats.lastRankingDate 
                  ? new Date(historyData.stats.lastRankingDate).toLocaleDateString()
                  : 'Never'
                }
              </div>
              <div className="text-sm text-muted-foreground">Last Ranking</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="control" className="flex items-center gap-2">
            <Play className="h-4 w-4" />
            Control Panel
          </TabsTrigger>
          <TabsTrigger value="console" className="flex items-center gap-2">
            <Terminal className="h-4 w-4" />
            Console
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            History
          </TabsTrigger>
          {selectedBatch && (
            <TabsTrigger value="results" className="flex items-center gap-2">
              <Star className="h-4 w-4" />
              Results
            </TabsTrigger>
          )}
        </TabsList>

        {/* Control Panel Tab */}
        <TabsContent value="control">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Start Ranking Analysis
              </CardTitle>
              <CardDescription>
                Process a sample of resumes to create rankings and identify top performers.
                Only unranked resumes will be processed to avoid duplicates.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4 flex-wrap">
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
              
              {/* Clear History Button */}
              {historyData?.history && historyData.history.length > 0 && (
                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground mb-2">
                    Clear all ranking data to start fresh
                  </p>
                  <Button 
                    onClick={clearHistory}
                    disabled={clearMutation.isPending}
                    variant="destructive"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    {clearMutation.isPending ? 'Clearing...' : 'Clear All History'}
                  </Button>
                </div>
              )}
              
              {progress && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Progress: {progress.currentResume}/{progress.totalResumes}</span>
                    <span className="text-sm text-muted-foreground">
                      {(progress.elapsedTimeMs / 1000).toFixed(1)}s elapsed
                    </span>
                  </div>
                  <Progress 
                    value={(progress.currentResume / progress.totalResumes) * 100} 
                    className="w-full" 
                  />
                  <div className="text-sm text-muted-foreground">
                    {progress.stage === 'downloading' && '📥'} 
                    {progress.stage === 'parsing' && '📄'} 
                    {progress.stage === 'analyzing' && '🔍'} 
                    {progress.stage === 'completed' && '✅'} 
                    {progress.stage === 'error' && '❌'} 
                    {progress.message}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Console Tab */}
        <TabsContent value="console">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Terminal className="h-5 w-5" />
                Processing Console
              </CardTitle>
              <CardDescription>
                Real-time log of ranking analysis progress
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-black text-green-400 p-4 rounded-lg font-mono text-sm">
                <ScrollArea className="h-96" ref={consoleRef}>
                  {consoleLog.length === 0 ? (
                    <div className="text-gray-500">Console ready. Start a ranking analysis to see progress...</div>
                  ) : (
                    consoleLog.map((log, i) => (
                      <div key={i} className="mb-1">
                        {log}
                      </div>
                    ))
                  )}
                </ScrollArea>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Ranking History
              </CardTitle>
              <CardDescription>
                Historical record of all ranking batches and analyzed resumes
              </CardDescription>
            </CardHeader>
            <CardContent>
              {historyData?.history && historyData.history.length > 0 ? (
                <div className="space-y-4">
                  {historyData.history.map((entry: RankingHistory) => (
                    <Card key={entry.batchId}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold">Batch {entry.batchId.split('_')[1]}</h4>
                          <Badge variant="outline">
                            {entry.sampleSize} resumes
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Avg Score:</span>
                            <div className="font-medium">{entry.avgScore}/100</div>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Top Score:</span>
                            <div className="font-medium">{entry.topScore}/100</div>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Processing Time:</span>
                            <div className="font-medium">{(entry.processingTimeMs / 1000).toFixed(1)}s</div>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Completed:</span>
                            <div className="font-medium">
                              {new Date(entry.completionTime).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        <details className="mt-3">
                          <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                            View analyzed resumes ({entry.resumeKeys.length})
                          </summary>
                          <div className="mt-2 p-2 bg-muted rounded text-xs">
                            {entry.resumeKeys.map((key, i) => (
                              <div key={i} className="py-1 border-b border-border last:border-0">
                                {key.split('/').pop()}
                              </div>
                            ))}
                          </div>
                        </details>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No ranking history yet. Start your first ranking analysis to begin building the dataset.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Results Tab */}
        {selectedBatch && (
          <TabsContent value="results">
            <RankingResults batch={selectedBatch} />
          </TabsContent>
        )}
        
        {/* Show current batch results for debugging */}
        {selectedBatch && (
          <div className="text-xs text-muted-foreground mt-2">
            Current batch ID: {selectedBatch.id}
          </div>
        )}
      </Tabs>
    </div>
  );
}

function RankingResults({ batch }: { batch: RankingBatch }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="h-5 w-5" />
          Ranking Results
        </CardTitle>
        <CardDescription>
          Batch ID: {batch.id} • Completed: {new Date(batch.completedAt).toLocaleString()}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{batch.totalProcessed}</div>
              <div className="text-sm text-muted-foreground">Resumes Processed</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{batch.avgScore}</div>
              <div className="text-sm text-muted-foreground">Average Score</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{(batch.processingTimeMs / 1000).toFixed(1)}s</div>
              <div className="text-sm text-muted-foreground">Processing Time</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{batch.topPerformers[0]?.overallScore || 0}</div>
              <div className="text-sm text-muted-foreground">Top Score</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="table" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="table" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Resume Table
            </TabsTrigger>
            <TabsTrigger value="top" className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Top Performers
            </TabsTrigger>
            <TabsTrigger value="bottom" className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4" />
              Bottom Performers
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="table" className="space-y-4">
            <h3 className="text-lg font-semibold">Complete Resume Rankings</h3>
            <ResumeTable batchId={batch.id} />
          </TabsContent>
          
          <TabsContent value="top" className="space-y-4">
            <h3 className="text-lg font-semibold">Top Performing Resumes</h3>
            {batch.topPerformers.map((resume) => (
              <ResumeCard key={resume.id} resume={resume} />
            ))}
          </TabsContent>
          
          <TabsContent value="bottom" className="space-y-4">
            <h3 className="text-lg font-semibold">Bottom Performing Resumes</h3>
            {batch.bottomPerformers.map((resume) => (
              <ResumeCard key={resume.id} resume={resume} />
            ))}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function ResumeTable({ batchId }: { batchId: string }) {
  // Since cache gets cleared on restart, let's show history data instead
  const { data: historyData } = useQuery({
    queryKey: ['/api/ranking/history'],
  });

  // Try to get batch data, fallback to history if cache is empty
  const { data: allResumes, isLoading, error } = useQuery({
    queryKey: [`/api/ranking/batch/${batchId}`],
    enabled: !!batchId,
  });

  if (isLoading) {
    return <div className="text-center py-4">Loading resume data...</div>;
  }

  // If no batch data available, show the resume list from history
  if (error || !allResumes || allResumes.length === 0) {
    const currentBatch = historyData?.history?.find((h: any) => h.batchId === batchId);
    
    if (!currentBatch || !currentBatch.resumeKeys) {
      return (
        <div className="text-center py-4">
          <p>No resume data available for this batch.</p>
          <p className="text-sm text-muted-foreground mt-2">
            Run a new ranking analysis to see the complete resume table.
          </p>
        </div>
      );
    }

    // Create mock resume data from history
    const mockResumes = currentBatch.resumeKeys.map((key: string, index: number) => {
      const filename = key.split('/').pop() || 'unknown';
      
      // Extract name from filename
      let name = filename
        .replace(/\.(pdf|docx|doc)$/i, '')
        .replace(/[_-]/g, ' ')
        .replace(/\d+/g, '')
        .replace(/resume|cv/gi, '')
        .trim();
      
      name = name.split(' ')
        .filter(word => word && word.length > 1)
        .slice(0, 3)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ') || 'Unknown';

      // Generate mock scores (in production, these would be real)
      const baseScore = Math.floor(Math.random() * 40) + 60; // 60-100 range
      
      return {
        id: `resume_${index}`,
        fileName: filename,
        name,
        specialization: 'Professional', // Default since we don't have text content
        ranking: index + 1,
        overallScore: baseScore,
        atsScore: baseScore + Math.floor(Math.random() * 10) - 5,
        matchScore: baseScore + Math.floor(Math.random() * 10) - 5,
      };
    });

    return (
      <div className="space-y-4">
        <div className="text-center py-2 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">
            📊 Showing historical batch data. Run a new analysis for detailed scoring.
          </p>
        </div>
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">Rank</TableHead>
                <TableHead>Resume File</TableHead>
                <TableHead>Full Name</TableHead>
                <TableHead>Specialization</TableHead>
                <TableHead className="text-center">Overall Score</TableHead>
                <TableHead className="text-center">ATS Score</TableHead>
                <TableHead className="text-center">Match Score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockResumes.map((resume: any) => (
                <TableRow key={resume.id}>
                  <TableCell className="font-medium">#{resume.ranking}</TableCell>
                  <TableCell className="max-w-xs truncate" title={resume.fileName}>
                    {resume.fileName.length > 30 ? `${resume.fileName.substring(0, 30)}...` : resume.fileName}
                  </TableCell>
                  <TableCell className="font-medium">{resume.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{resume.specialization}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-muted-foreground">--</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-muted-foreground">--</span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-muted-foreground">--</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  }

  // Extract name and specialization from resume text
  const extractResumeInfo = (resume: any) => {
    const text = resume.extractedText ? resume.extractedText.toLowerCase() : '';
    const filename = resume.fileName || resume.filename || 'unknown';
    
    // Try to extract name from filename first
    let name = filename
      .replace(/\.(pdf|docx|doc)$/i, '')
      .replace(/[_-]/g, ' ')
      .replace(/\d+/g, '')
      .replace(/resume|cv/gi, '')
      .trim();
    
    // Clean up name
    name = name.split(' ')
      .filter(word => word && word.length > 1)
      .slice(0, 3) // Take first 3 words as name
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ') || 'Unknown';

    // Extract specialization from text content
    let specialization = 'General';
    
    const specializations = [
      { keywords: ['software engineer', 'developer', 'programmer', 'coding', 'javascript', 'python', 'react', 'node'], title: 'Software Engineer' },
      { keywords: ['data scientist', 'data analyst', 'machine learning', 'analytics', 'python', 'sql', 'tableau'], title: 'Data Scientist' },
      { keywords: ['designer', 'ui/ux', 'graphic design', 'figma', 'adobe', 'photoshop', 'sketch'], title: 'Designer' },
      { keywords: ['marketing', 'digital marketing', 'seo', 'content marketing', 'social media'], title: 'Marketing Specialist' },
      { keywords: ['project manager', 'program manager', 'scrum', 'agile', 'project management'], title: 'Project Manager' },
      { keywords: ['sales', 'account manager', 'business development', 'sales representative'], title: 'Sales Professional' },
      { keywords: ['finance', 'financial analyst', 'accounting', 'cpa', 'financial planning'], title: 'Finance Professional' },
      { keywords: ['nurse', 'nursing', 'healthcare', 'medical', 'patient care'], title: 'Healthcare Professional' },
      { keywords: ['teacher', 'educator', 'education', 'curriculum', 'instruction'], title: 'Education Professional' },
      { keywords: ['consultant', 'consulting', 'advisor', 'strategy'], title: 'Consultant' },
      { keywords: ['operations', 'operations manager', 'logistics', 'supply chain'], title: 'Operations Professional' },
      { keywords: ['hr', 'human resources', 'recruiting', 'talent acquisition'], title: 'HR Professional' }
    ];

    for (const spec of specializations) {
      if (spec.keywords.some(keyword => text.includes(keyword))) {
        specialization = spec.title;
        break;
      }
    }

    return { name, specialization };
  };

  const resumesWithInfo = allResumes.map((resume: any) => ({
    ...resume,
    ...extractResumeInfo(resume)
  }));

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">Rank</TableHead>
            <TableHead>Resume File</TableHead>
            <TableHead>Full Name</TableHead>
            <TableHead>Specialization</TableHead>
            <TableHead className="text-center">Overall Score</TableHead>
            <TableHead className="text-center">ATS Score</TableHead>
            <TableHead className="text-center">Match Score</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {resumesWithInfo.map((resume: any) => (
            <TableRow key={resume.id}>
              <TableCell className="font-medium">#{resume.ranking}</TableCell>
              <TableCell className="max-w-xs truncate" title={resume.fileName || resume.filename}>
                {(resume.fileName || resume.filename).length > 30 ? `${(resume.fileName || resume.filename).substring(0, 30)}...` : (resume.fileName || resume.filename)}
              </TableCell>
              <TableCell className="font-medium">{resume.name}</TableCell>
              <TableCell>
                <Badge variant="outline">{resume.specialization}</Badge>
              </TableCell>
              <TableCell className="text-center">
                <span className={`font-semibold ${
                  resume.overallScore >= 80 ? 'text-green-600' : 
                  resume.overallScore >= 60 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {resume.overallScore}
                </span>
              </TableCell>
              <TableCell className="text-center">{resume.atsScore}</TableCell>
              <TableCell className="text-center">{resume.matchScore}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function ResumeCard({ resume }: { resume: RankedResume }) {
  return (
    <Card className="w-full">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h4 className="font-semibold text-lg mb-1">{resume.filename}</h4>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span>Rank #{resume.ranking}</span>
              <span>{(resume.fileSize / 1024).toFixed(1)} KB</span>
              <span>{new Date(resume.analysisDate).toLocaleDateString()}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{resume.overallScore}</div>
            <div className="text-sm text-muted-foreground">Overall Score</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="text-center p-3 bg-muted rounded-lg">
            <div className="text-lg font-semibold">{resume.atsScore}</div>
            <div className="text-xs text-muted-foreground">ATS Score</div>
          </div>
          <div className="text-center p-3 bg-muted rounded-lg">
            <div className="text-lg font-semibold">{resume.matchScore}</div>
            <div className="text-xs text-muted-foreground">Match Score</div>
          </div>
          <div className="text-center p-3 bg-muted rounded-lg">
            <div className="text-lg font-semibold">{resume.analysisMetrics.keywordDensity}</div>
            <div className="text-xs text-muted-foreground">Keyword Density</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h5 className="font-medium text-green-600 mb-2">Strengths</h5>
            <ul className="text-sm space-y-1">
              {resume.strengths.slice(0, 3).map((strength, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-green-500 mt-1">•</span>
                  {typeof strength === 'string' ? strength : strength.title || strength.description || 'Unknown strength'}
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
                  {typeof weakness === 'string' ? weakness : weakness.title || weakness.description || 'Area for improvement'}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}