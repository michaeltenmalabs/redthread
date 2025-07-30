import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertCircle, TrendingUp, TrendingDown, Clock, FileText, Star, Terminal, History, Download, Play } from 'lucide-react';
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
  const [activeTab, setActiveTab] = useState<string>('control');
  const consoleRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // Fetch ranking history and stats
  const { data: historyData } = useQuery({
    queryKey: ['/api/ranking/history'],
    refetchInterval: 1000, // Refresh every second during processing
  });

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