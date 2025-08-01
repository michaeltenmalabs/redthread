import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { AlertCircle, TrendingUp, TrendingDown, Clock, FileText, Star, Terminal, History, Download, Play, Trash2, Save, Upload, X } from 'lucide-react';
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

interface ClassifiedResume {
  id: string;
  fileName: string;
  classification: 'VISUAL' | 'DOC' | 'ERROR';
  isVisual: boolean;
  textBoxCount: number;
  pageCount: number;
  wordCount: number;
  atsHeader: string[];
  fontStatus: string;
  ranking: number;
  analysisDate: string;
  fileSize: number;
  processedSuccessfully: boolean;
  error?: string;
  atsKeywords?: {
    exactMatches: Record<string, number>;
    smartMatches: Record<string, number>;
  };
}

interface ClassificationBatch {
  id: string;
  totalProcessed: number;
  visualCount: number;
  docCount: number;
  errorCount: number;
  visualPercentage: number;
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

interface ClassificationHistory {
  batchId: string;
  resumeKeys: string[];
  startTime: string;
  completionTime: string;
  sampleSize: number;
  avgScore: number;
  topScore: number;
  processingTimeMs: number;
}

// Component to display ATS keyword matches as category tags
function ATSKeywordCell({ keywords }: { keywords?: Record<string, number> }) {
  if (!keywords) {
    return <span className="text-gray-500 text-xs">Loading...</span>;
  }

  const nonZeroMatches = Object.entries(keywords).filter(([, count]) => count > 0);
  
  if (nonZeroMatches.length === 0) {
    return <span className="text-gray-500 text-xs">None</span>;
  }

  return (
    <div className="flex flex-wrap gap-1 justify-center max-w-40">
      {nonZeroMatches.map(([category, count]) => {
        const displayCategory = category.toLowerCase().replace('technology ', '').replace(' skills', '');
        return (
          <Badge 
            key={category}
            variant="outline" 
            className="text-xs bg-blue-50 text-blue-700 border-blue-300"
          >
            {count} {displayCategory}
          </Badge>
        );
      })}
    </div>
  );
}

// Component to display ATS keyword matches as categorized arrays
function ATSKeywordArrayCell({ keywordArray, type }: { keywordArray?: string[]; type: 'exact' | 'smart' }) {
  if (!keywordArray || keywordArray.length === 0) {
    return <span className="text-gray-500 text-xs">0 {type}</span>;
  }

  const colorClass = type === 'exact' 
    ? 'bg-green-50 text-green-700 border-green-300' 
    : 'bg-blue-50 text-blue-700 border-blue-300';

  return (
    <div className="flex flex-wrap gap-0.5 justify-center max-w-40">
      {keywordArray.map((match, idx) => (
        <Badge 
          key={idx}
          variant="outline" 
          className={`text-[10px] px-1 py-0 ${colorClass}`}
          title={`${type} match: ${match}`}
        >
          {match}
        </Badge>
      ))}
    </div>
  );
}

export default function ResumeRanking() {
  const [consoleLog, setConsoleLog] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<string>("classify");
  const [debugATSKeywords, setDebugATSKeywords] = useState<boolean>(false);
  const [s3Address, setS3Address] = useState<string>('');
  const consoleRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const s3AnalyzeMutation = useMutation({
    mutationFn: async ({ s3Key, debugATSKeywords }: { s3Key: string; debugATSKeywords: boolean }) => {
      const response = await apiRequest('POST', '/api/ranking/analyze-s3', {
        s3Key,
        debugATSKeywords,
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Analysis Complete",
        description: `S3 resume analyzed successfully: ${data.classification}`,
      });
      
      // Store result in query cache for results tab
      queryClient.setQueryData(['upload-result'], data);
      
      // Switch to results tab
      setActiveTab('results');
      
      // Clear S3 address
      setS3Address('');
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const analyzeS3Resume = () => {
    if (!s3Address.trim()) return;
    
    // Switch to console tab to show progress
    setActiveTab('console');
    
    s3AnalyzeMutation.mutate({
      s3Key: s3Address.trim(),
      debugATSKeywords,
    });
  };

  const { data: historyData } = useQuery({
    queryKey: ['/api/ranking/history'],
    refetchInterval: 2000,
  });

  const { data: s3Data } = useQuery({
    queryKey: ['/api/s3/resume-count'],
  });

  const progress = historyData?.currentProgress as ProcessingProgress | null;

  // CSV Export Function for Results Table
  const exportResultsToCSV = (resumes: ClassifiedResume[]) => {
    const headers = [
      'Rank',
      'Resume File',
      'Classification',
      'Color Ratio (Color %)',
      'Color Ratio (B&W %)',
      'Text Boxes',
      'Pages',
      'Words',
      'ATS Header',
      'Font',
      'ATS Exact Matches',
      'ATS Smart Matches',
      'File Size (KB)',
      'Status'
    ];

    const csvData = resumes.map(resume => [
      resume.ranking,
      resume.fileName,
      resume.classification,
      (resume as any).colorRatio?.color_percentage || 'N/A',
      (resume as any).colorRatio?.bw_percentage || 'N/A',
      resume.textBoxCount >= 0 ? resume.textBoxCount : 'N/A',
      resume.pageCount >= 0 ? resume.pageCount : 'N/A',
      resume.wordCount >= 0 ? resume.wordCount : 'N/A',
      Array.isArray(resume.atsHeader) ? resume.atsHeader.join('; ') : 'N/A',
      resume.fontStatus || 'N/A',
      resume.atsKeywords?.exactMatches ? Object.entries(resume.atsKeywords.exactMatches).map(([k, v]) => `${v} ${k}`).join(', ') : 'No data',
      resume.atsKeywords?.smartMatches ? Object.entries(resume.atsKeywords.smartMatches).map(([k, v]) => `${v} ${k}`).join(', ') : 'No data',
      resume.fileSize ? Math.round(resume.fileSize / 1024) : 'N/A',
      resume.processedSuccessfully ? '200' : '500'
    ]);

    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `resume-ranking-results-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "CSV Downloaded",
      description: `Exported ${resumes.length} resume results to CSV file`,
    });
  };

  // CSV Export Function for History
  const exportHistoryToCsv = async () => {
    if (!historyData?.history || historyData.history.length === 0) {
      toast({
        title: "No Data",
        description: "No classification history to export.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Fetch all batch data for detailed export
      const allBatchData = await Promise.all(
        historyData.history.map(batch => 
          apiRequest(`/api/ranking/batch/${batch.batchId}`)
            .then(response => response.json())
            .catch(() => [])
        )
      );

      // Prepare CSV data
      const csvRows = [];
      
      // Add header
      csvRows.push([
        'Batch ID',
        'Sample Size',
        'Processing Time (s)',
        'Completion Date',
        'Resume File',
        'Classification',
        'Is Visual',
        'Text Box Count',
        'Page Count',
        'Word Count',
        'ATS Headers',
        'Font Status',
        'Ranking Score',
        'File Size (KB)',
        'Processing Status',
        'Error Message'
      ]);

      // Add data rows
      historyData.history.forEach((batch, batchIndex) => {
        const batchData = allBatchData[batchIndex] || [];
        
        if (batchData.length === 0) {
          // Add batch summary row if no detailed data
          csvRows.push([
            batch.batchId,
            batch.sampleSize,
            (batch.processingTimeMs / 1000).toFixed(1),
            new Date(batch.completionTime).toLocaleString(),
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            'Batch Summary',
            ''
          ]);
        } else {
          // Add detailed resume data
          batchData.forEach((resume: ClassifiedResume) => {
            csvRows.push([
              batch.batchId,
              batch.sampleSize,
              (batch.processingTimeMs / 1000).toFixed(1),
              new Date(batch.completionTime).toLocaleString(),
              resume.fileName,
              resume.classification,
              resume.isVisual ? 'Yes' : 'No',
              resume.textBoxCount,
              resume.pageCount,
              resume.wordCount,
              resume.atsHeader.join('; '),
              resume.fontStatus,
              resume.ranking,
              (resume.fileSize / 1024).toFixed(1),
              resume.processedSuccessfully ? 'Success' : 'Error',
              resume.error || ''
            ]);
          });
        }
      });

      // Convert to CSV string
      const csvContent = csvRows
        .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

      // Download CSV
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `resume-classification-history-${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Export Complete",
        description: `Successfully exported ${csvRows.length - 1} records to CSV`,
      });
    } catch (error) {
      console.error('CSV export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export classification history",
        variant: "destructive",
      });
    }
  };

  const classifyMutation = useMutation({
    mutationFn: (sampleSize: number) => 
      apiRequest('POST', '/api/ranking/start', { sampleSize, debugATSKeywords }),
    onSuccess: (data) => {
      setConsoleLog(prev => [...prev, `✅ Started classification of ${data.sampleSize} resumes${debugATSKeywords ? ' (ATS Debug Mode)' : ''}`]);
      queryClient.invalidateQueries({ queryKey: ['/api/ranking/history'] });
      // Navigate to Console tab immediately
      setActiveTab("console");
      toast({
        title: "Classification Started",
        description: `Analyzing ${data.sampleSize} resumes for visual classification.`,
      });
    },
    onError: (error: any) => {
      setConsoleLog(prev => [...prev, `❌ Error: ${error.message}`]);
      toast({
        title: "Classification Failed",
        description: error.message || "Failed to start classification analysis",
        variant: "destructive",
      });
    },
  });

  const clearMutation = useMutation({
    mutationFn: () => apiRequest('DELETE', '/api/ranking/history'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/ranking/history'] });
      setConsoleLog([]);
      toast({
        title: "History Cleared",
        description: "All classification data has been cleared successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Clear Failed",
        description: error.message || "Failed to clear classification data",
        variant: "destructive",
      });
    },
  });

  const startClassification = (sampleSize: number) => {
    setConsoleLog([`🚀 Starting visual classification analysis...`]);
    classifyMutation.mutate(sampleSize);
  };

  // Upload mutation for user resumes
  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) => 
      fetch('/api/ranking/upload', {
        method: 'POST',
        body: formData
      }).then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      }),
    onSuccess: (result) => {
      setConsoleLog(prev => [...prev, 
        `✅ Upload completed: ${result.fileName}`,
        `📊 Classification: ${result.classification} (${result.isVisual ? 'Visual' : 'Document-based'})`,
        `📄 Pages: ${result.pageCount}, Words: ${result.wordCount}, Text Boxes: ${result.textBoxCount}`,
        `🎯 ATS Header: ${result.atsHeader.join(', ') || 'None detected'}`,
        `💾 File Size: ${(result.fileSize / 1024).toFixed(1)} KB`
      ]);
      
      // Store the result for display in Results tab
      queryClient.setQueryData(['upload-result'], result);
      
      toast({
        title: "Upload Analysis Complete",
        description: `${result.fileName} classified as ${result.classification}`,
      });
      
      // Navigate to Console first, then Results
      setActiveTab("console");
      setTimeout(() => {
        setActiveTab("results");
      }, 2000);
    },
    onError: (error: any) => {
      const errorMessage = error.message.includes('413') ? 'File too large (max 10MB)' : 
                          error.message || 'Upload failed';
      setConsoleLog(prev => [...prev, `❌ Upload failed: ${errorMessage}`]);
      toast({
        title: "Upload Failed",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
    }
  };

  const uploadResume = () => {
    if (!uploadedFile) return;
    
    const formData = new FormData();
    formData.append('resume', uploadedFile);
    formData.append('debugATSKeywords', debugATSKeywords.toString());
    
    setConsoleLog([`📤 Uploading resume: ${uploadedFile.name}...`]);
    // Navigate to Console to show progress
    setActiveTab("console");
    uploadMutation.mutate(formData);
  };

  const removeUploadedFile = () => {
    setUploadedFile(null);
  };

  const clearHistory = () => {
    clearMutation.mutate();
  };



  useEffect(() => {
    if (progress) {
      const statusEmoji = {
        downloading: '📥',
        parsing: '📄', 
        analyzing: '🔍',
        completed: '✅',
        error: '❌'
      }[progress.stage];
      
      setConsoleLog(prev => [...prev, `${statusEmoji} ${progress.message}`]);
      
      // Navigate to Results tab when classification is completed
      if (progress.stage === 'completed') {
        setTimeout(() => {
          setActiveTab("results");
        }, 1000); // Small delay to let user see completion message
      }
    }
  }, [progress]);

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [consoleLog]);

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Visual Resume Classification</h1>
          <p className="text-muted-foreground">
            AI-powered visual classification of resume corpus using pixel analysis
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="classify" className="flex items-center gap-2">
            <Play className="h-4 w-4" />
            Classify
          </TabsTrigger>
          <TabsTrigger value="console" className="flex items-center gap-2">
            <Terminal className="h-4 w-4" />
            Console
          </TabsTrigger>
          <TabsTrigger value="results" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Results
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <History className="h-4 w-4" />
            History
          </TabsTrigger>
        </TabsList>

        {/* Classification Tab */}
        <TabsContent value="classify">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="h-5 w-5" />
                Start Classification
              </CardTitle>
              <CardDescription>
                Run visual classification analysis on random sample of resumes
                {s3Data && (
                  <span className="block mt-2 text-sm text-green-600">
                    📊 {s3Data.total.toLocaleString()} total resumes available 
                    ({s3Data.breakdown.pdf.toLocaleString()} PDFs, {s3Data.breakdown.docx.toLocaleString()} DOCX, {s3Data.breakdown.doc.toLocaleString()} DOC)
                  </span>
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Debug Options */}
              <div className="flex items-center space-x-2 mb-4 p-3 bg-slate-50 rounded-lg border">
                <Checkbox 
                  id="debug-ats"
                  checked={debugATSKeywords}
                  onCheckedChange={setDebugATSKeywords}
                />
                <Label htmlFor="debug-ats" className="text-sm cursor-pointer">
                  Debug ATS Keywords (Show API input/output in console)
                </Label>
              </div>

              {/* S3 Address Section */}
              <div className="mb-6 p-4 border rounded-lg bg-blue-50">
                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Analyze S3 Resume
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Enter an S3 key path to analyze a specific resume file (e.g., "resumes/john-doe.pdf")
                </p>
                
                <div className="space-y-3">
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={s3Address}
                      onChange={(e) => setS3Address(e.target.value)}
                      placeholder="Enter S3 key (e.g., resumes/john-doe.pdf)"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <Button
                      onClick={analyzeS3Resume}
                      disabled={s3AnalyzeMutation.isPending || !s3Address.trim()}
                      className="flex items-center gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      {s3AnalyzeMutation.isPending ? 'Analyzing...' : 'Analyze'}
                    </Button>
                  </div>
                  {s3Address && (
                    <p className="text-xs text-gray-500">
                      Will analyze: {s3Address}
                    </p>
                  )}
                </div>
              </div>

              {/* Corpus Classification Section */}
              <div className="mb-4">
                <h3 className="text-lg font-semibold mb-3">Or Classify Random Sample from Corpus</h3>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                <Button 
                  onClick={() => startClassification(1)}
                  disabled={classifyMutation.isPending}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Classify 1 Resume
                </Button>
                <Button 
                  onClick={() => startClassification(3)}
                  disabled={classifyMutation.isPending}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Classify 3 Resumes
                </Button>
                <Button 
                  onClick={() => startClassification(10)}
                  disabled={classifyMutation.isPending}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Classify 10 Resumes
                </Button>
                <Button 
                  onClick={() => startClassification(25)}
                  disabled={classifyMutation.isPending}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Classify 25 Resumes
                </Button>
                <Button 
                  onClick={() => startClassification(100)}
                  disabled={classifyMutation.isPending}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Classify 100 Resumes
                </Button>
                <Button 
                  onClick={() => startClassification(1000)}
                  disabled={classifyMutation.isPending}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Classify 1,000 Resumes
                </Button>
              </div>
              
              {/* Clear History Button */}
              {historyData?.history && historyData.history.length > 0 && (
                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground mb-2">
                    Clear all classification data to start fresh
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
                    className="w-full [&>div]:bg-green-500"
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
                Real-time log of classification analysis progress
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-black text-green-400 p-4 rounded-lg font-mono text-sm">
                <ScrollArea className="h-96" ref={consoleRef}>
                  {consoleLog.length === 0 ? (
                    <div className="text-gray-500">Console ready. Start a classification analysis to see progress...</div>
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
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <History className="h-5 w-5" />
                    Classification History
                  </CardTitle>
                  <CardDescription>
                    Historical record of all classification batches and analyzed resumes
                  </CardDescription>
                </div>
                {historyData?.history && historyData.history.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={exportHistoryToCsv}
                    className="flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Export CSV
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {historyData?.history && historyData.history.length > 0 ? (
                <div className="space-y-4">
                  {historyData.history.map((entry: ClassificationHistory) => (
                    <Card key={entry.batchId}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold">Batch {entry.batchId.split('_')[1]}</h4>
                          <Badge variant="outline">
                            {entry.sampleSize} resumes
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Sample Size:</span>
                            <div className="font-medium">{entry.sampleSize}</div>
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
                            View classified resumes ({entry.resumeKeys.length})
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
                  No classification history yet. Start your first classification analysis to begin building the dataset.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Results Tab */}
        <TabsContent value="results">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Classification Results
              </CardTitle>
              <CardDescription>
                Visual analysis results from classifications and uploads
              </CardDescription>
            </CardHeader>
            <CardContent>
              <UploadAndCorpusResultsDisplay />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Component to handle both upload and corpus results
function UploadAndCorpusResultsDisplay() {
  const { data: uploadResult } = useQuery({
    queryKey: ['upload-result'],
    enabled: true, // Enable to check for cached S3 results
  });

  const { data: historyData } = useQuery({
    queryKey: ['/api/ranking/history'],
  });

  const hasUploadResult = !!uploadResult;
  const hasCorpusResults = historyData?.history && historyData.history.length > 0;

  if (!hasUploadResult && !hasCorpusResults) {
    return (
      <div className="text-center py-8">
        <FileText className="h-12 w-12 mx-auto text-gray-400 mb-4" />
        <p className="text-gray-600 mb-2">No classification results available</p>
        <p className="text-sm text-gray-500">Upload a resume or run a corpus classification to see results here</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {hasUploadResult && (
        <div>
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Your Uploaded Resume
          </h3>
          <UploadedResumeResult result={uploadResult as ClassifiedResume} />
        </div>
      )}

      {hasCorpusResults && (
        <div>
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Corpus Classification Results
          </h3>
          <ClassificationTable batchId={historyData.history[historyData.history.length - 1].batchId} />
        </div>
      )}
    </div>
  );
}

// Component to display uploaded resume result
function UploadedResumeResult({ result }: { result: ClassifiedResume }) {
  return (
    <Card className="border-blue-200 bg-blue-50">
      <CardContent className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="font-semibold text-lg mb-2">{result.fileName}</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant={result.classification === 'VISUAL' ? 'default' : 'secondary'}>
                  {result.classification}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {result.isVisual ? 'Visual Resume' : 'Document-based Resume'}
                </span>
              </div>
              <div className="text-sm">
                <span className="font-medium">File Size:</span> {(result.fileSize / 1024).toFixed(1)} KB
              </div>
              <div className="text-sm">
                <span className="font-medium">Analysis Date:</span> {new Date(result.analysisDate).toLocaleString()}
              </div>
            </div>
          </div>
          <div>
            <h5 className="font-medium mb-2">Analysis Details</h5>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-muted-foreground">Pages:</span>
                <div className="font-medium">{result.pageCount}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Words:</span>
                <div className="font-medium">{result.wordCount}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Text Boxes:</span>
                <div className="font-medium">{result.textBoxCount}</div>
              </div>
              <div>
                <span className="text-muted-foreground">Font Status:</span>
                <div className="font-medium">{result.fontStatus}</div>
              </div>
            </div>
            {result.atsHeader && result.atsHeader.length > 0 && (
              <div className="mt-3">
                <span className="text-sm text-muted-foreground">ATS Header Detected:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {result.atsHeader.map((header, i) => (
                    <Badge key={i} variant="outline" className="text-xs">
                      {header}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {result.colorRatio && (
              <div className="mt-3">
                <div className="text-sm">
                  <span className="text-muted-foreground">Color Analysis:</span>
                  <div className="text-xs mt-1">
                    {result.colorRatio.color_percentage.toFixed(2)}% Color, {result.colorRatio.bw_percentage.toFixed(2)}% B&W
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {!result.processedSuccessfully && result.error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 text-red-700">
              <AlertCircle className="h-4 w-4" />
              <span className="font-medium">Analysis Error</span>
            </div>
            <p className="text-sm text-red-600 mt-1">{result.error}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ClassificationTable({ batchId }: { batchId: string }) {
  const { data: allResumes, isLoading, error } = useQuery({
    queryKey: [`/api/ranking/batch/${batchId}`],
    enabled: !!batchId,
  });

  // Export function specifically for this table
  const exportCurrentResults = () => {
    if (!allResumes || allResumes.length === 0) {
      toast({
        title: "No Data",
        description: "No results available to export.",
        variant: "destructive",
      });
      return;
    }

    const headers = [
      'Rank',
      'Resume File',
      'Classification',
      'Color Ratio (Color %)',
      'Color Ratio (B&W %)',
      'Text Boxes',
      'Pages',
      'Words',
      'ATS Header',
      'Font',
      'ATS Exact Matches',
      'ATS Smart Matches',
      'File Size (KB)',
      'Status'
    ];

    const csvData = allResumes.map((resume: ClassifiedResume) => [
      resume.ranking,
      resume.fileName,
      resume.classification,
      (resume as any).colorRatio?.color_percentage || 'N/A',
      (resume as any).colorRatio?.bw_percentage || 'N/A',
      resume.textBoxCount >= 0 ? resume.textBoxCount : 'N/A',
      resume.pageCount >= 0 ? resume.pageCount : 'N/A',
      resume.wordCount >= 0 ? resume.wordCount : 'N/A',
      Array.isArray(resume.atsHeader) ? resume.atsHeader.join('; ') : 'N/A',
      resume.fontStatus || 'N/A',
      resume.atsKeywords?.exactMatches ? Object.entries(resume.atsKeywords.exactMatches).map(([k, v]) => `${v} ${k}`).join(', ') : 'No data',
      resume.atsKeywords?.smartMatches ? Object.entries(resume.atsKeywords.smartMatches).map(([k, v]) => `${v} ${k}`).join(', ') : 'No data',
      resume.fileSize ? Math.round(resume.fileSize / 1024) : 'N/A',
      resume.processedSuccessfully ? '200' : '500'
    ]);

    const csvContent = [headers, ...csvData]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `resume-ranking-results-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "CSV Downloaded",
      description: `Exported ${allResumes.length} resume results to CSV file`,
    });
  };

  if (isLoading) {
    return <div className="text-center py-4">Loading classification data...</div>;
  }

  if (error || !allResumes || allResumes.length === 0) {
    return (
      <div className="text-center py-4">
        <p>No classification data available for this batch.</p>
        <p className="text-sm text-muted-foreground mt-2">
          Run a new classification analysis to see the complete resume table.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Export Button */}
      <div className="flex justify-end">
        <Button 
          onClick={exportCurrentResults}
          variant="outline"
          className="flex items-center gap-2"
        >
          <Save className="h-4 w-4" />
          Save Results
        </Button>
      </div>
      
      <div className="border rounded-lg">
        <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">Rank</TableHead>
            <TableHead>Resume File</TableHead>
            <TableHead className="text-center">Classification</TableHead>
            <TableHead className="text-center">Color Ratio</TableHead>
            <TableHead className="text-center">Text Boxes</TableHead>
            <TableHead className="text-center">Pages</TableHead>
            <TableHead className="text-center">Words</TableHead>
            <TableHead className="text-center">ATS Header</TableHead>
            <TableHead className="text-center">Font</TableHead>
            <TableHead className="text-center">ATS Exact</TableHead>
            <TableHead className="text-center">ATS Smart</TableHead>
            <TableHead className="text-center">File Size</TableHead>
            <TableHead className="text-center">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {allResumes.map((resume: ClassifiedResume) => (
            <TableRow key={resume.id}>
              <TableCell className="font-medium">#{resume.ranking}</TableCell>
              <TableCell className="max-w-xs">
                <a 
                  href={`https://tenma-resumes.s3.us-west-2.amazonaws.com/${encodeURIComponent(resume.s3Key)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 hover:underline truncate block"
                  title={`Open ${resume.fileName} in new tab`}
                >
                  {resume.fileName.length > 30 ? `${resume.fileName.substring(0, 30)}...` : resume.fileName}
                </a>
              </TableCell>
              <TableCell className="text-center">
                <Badge 
                  variant={resume.classification === 'VISUAL' ? 'default' : resume.classification === 'DOC' ? 'secondary' : 'destructive'}
                  className={
                    resume.classification === 'VISUAL' 
                      ? 'bg-purple-100 text-purple-800 border-purple-300' 
                      : resume.classification === 'DOC' 
                      ? 'bg-blue-100 text-blue-800 border-blue-300'
                      : 'bg-red-100 text-red-800 border-red-300'
                  }
                >
                  {resume.classification}
                </Badge>
              </TableCell>
              <TableCell className="text-center">
                {resume.fileName.toLowerCase().endsWith('.pdf') ? (
                  (resume as any).colorRatio ? (
                    <div className="text-xs space-y-0.5">
                      <div className="font-medium">
                        {(resume as any).colorRatio.color_percentage}% Color
                      </div>
                      <div className="text-muted-foreground">
                        {(resume as any).colorRatio.bw_percentage}% B&W
                      </div>
                    </div>
                  ) : (
                    <span className="text-gray-500 text-xs">No data</span>
                  )
                ) : (
                  <span className="text-gray-500 text-xs">N/A</span>
                )}
              </TableCell>
              <TableCell className="text-center">
                <span className="font-mono text-sm">
                  {resume.fileName.toLowerCase().endsWith('.pdf') 
                    ? resume.textBoxCount >= 0 
                      ? resume.textBoxCount 
                      : 'Error'
                    : 'N/A'
                  }
                </span>
              </TableCell>
              <TableCell className="text-center">
                <span className="font-mono text-sm">
                  {resume.fileName.toLowerCase().endsWith('.pdf') 
                    ? resume.pageCount >= 0 
                      ? resume.pageCount 
                      : 'Error'
                    : 'N/A'
                  }
                </span>
              </TableCell>
              <TableCell className="text-center">
                <span className="font-mono text-sm">
                  {resume.fileName.toLowerCase().endsWith('.pdf') 
                    ? resume.wordCount >= 0 
                      ? resume.wordCount.toLocaleString()
                      : 'Error'
                    : 'N/A'
                  }
                </span>
              </TableCell>
              <TableCell className="text-center">
                <div className="flex flex-wrap gap-1 justify-center">
                  {resume.fileName.toLowerCase().endsWith('.pdf') ? (
                    resume.atsHeader && resume.atsHeader.length > 0 ? (
                      resume.atsHeader.map((type, index) => (
                        <Badge 
                          key={index}
                          variant="outline" 
                          className={`text-xs ${
                            type === 'Duplicate' ? 'bg-red-50 text-red-700 border-red-300' :
                            type === 'Name' ? 'bg-blue-50 text-blue-700 border-blue-300' :
                            type === 'Email' ? 'bg-green-50 text-green-700 border-green-300' :
                            type === 'Phone' ? 'bg-yellow-50 text-yellow-700 border-yellow-300' :
                            type === 'URL' ? 'bg-purple-50 text-purple-700 border-purple-300' :
                            'bg-gray-50 text-gray-700 border-gray-300'
                          }`}
                        >
                          {type}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-gray-500 text-xs">None</span>
                    )
                  ) : (
                    <span className="text-gray-500 text-xs">N/A</span>
                  )}
                </div>
              </TableCell>
              <TableCell className="text-center">
                {resume.fileName.toLowerCase().endsWith('.pdf') ? (
                  <Badge 
                    variant="outline"
                    className={`text-xs ${
                      resume.fontStatus === 'STANDARD' ? 'bg-green-50 text-green-700 border-green-300' :
                      resume.fontStatus === 'NOT STANDARD' ? 'bg-orange-50 text-orange-700 border-orange-300' :
                      resume.fontStatus === 'ERROR' ? 'bg-red-50 text-red-700 border-red-300' :
                      'bg-gray-50 text-gray-700 border-gray-300'
                    }`}
                  >
                    {resume.fontStatus === 'STANDARD' ? 'Standard' :
                     resume.fontStatus === 'NOT STANDARD' ? 'Non-Standard' :
                     resume.fontStatus === 'ERROR' ? 'Error' :
                     'Unknown'}
                  </Badge>
                ) : (
                  <span className="text-gray-500 text-xs">N/A</span>
                )}
              </TableCell>
              <TableCell className="text-center">
                <ATSKeywordArrayCell keywordArray={(resume as any).atsKeywords?.exactMatchesArray} type="exact" />
              </TableCell>
              <TableCell className="text-center">
                <ATSKeywordArrayCell keywordArray={(resume as any).atsKeywords?.smartMatchesArray} type="smart" />
              </TableCell>
              <TableCell className="text-center">
                <span className="text-gray-600">
                  {resume.fileSize ? `${Math.round(resume.fileSize / 1024)} KB` : 'N/A'}
                </span>
              </TableCell>
              <TableCell className="text-center">
                {resume.processedSuccessfully ? (
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                    200
                  </Badge>
                ) : (
                  <Badge variant="outline" className="bg-red-50 text-red-700 border-red-300" title={resume.error}>
                    500
                  </Badge>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </div>
    </div>
  );
}