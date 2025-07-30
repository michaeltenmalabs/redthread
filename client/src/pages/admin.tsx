import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { 
  Play, 
  Database, 
  Brain, 
  Layers, 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  Clock,
  Eye,
  Download,
  Terminal,
  X,
  Minimize
} from 'lucide-react';

interface PipelineProgress {
  trainingId: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  phase: string;
  progress: number;
  totalResumes: number;
  processedResumes: number;
  clustersFound: number;
  templatesGenerated: number;
  errorMessage?: string;
}

interface TrainingSession {
  id: number;
  status: string;
  totalResumes: number;
  processedResumes: number;
  clustersFound: number;
  templatesGenerated: number;
  startedAt: string;
  completedAt?: string;
  errorLog?: string;
}

interface Template {
  id: number;
  name: string;
  description: string;
  category: string;
  visualPreviewUrl: string;
  isActive: boolean;
  usageCount: number;
  createdAt: string;
  clusterInfo?: {
    clusterIndex: number;
    resumeCount: number;
    layoutFeatures: any;
  };
}

export default function AdminPage() {
  const [maxResumes, setMaxResumes] = useState(1000);
  const [activePipeline, setActivePipeline] = useState<number | null>(null);
  const [showProgressView, setShowProgressView] = useState(false);
  const [progressLogs, setProgressLogs] = useState<string[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch S3 resume count
  const { data: s3Stats } = useQuery<{
    total: number;
    breakdown: { pdf: number; docx: number; doc: number };
  }>({
    queryKey: ['/api/s3/resume-count'],
    retry: false,
  });

  // Fetch training sessions
  const { data: trainingSessions } = useQuery<TrainingSession[]>({
    queryKey: ['/api/ml-pipeline/sessions'],
    retry: false,
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  // Fetch generated templates
  const { data: templates } = useQuery<Template[]>({
    queryKey: ['/api/templates'],
    retry: false,
  });

  // Fetch active pipeline progress
  const { data: pipelineProgress } = useQuery<PipelineProgress>({
    queryKey: ['/api/ml-pipeline/progress', activePipeline],
    enabled: !!activePipeline,
    refetchInterval: 2000, // Refresh every 2 seconds
    retry: false,
  });

  // Start pipeline mutation
  const startPipelineMutation = useMutation({
    mutationFn: async (maxResumes: number) => {
      return await apiRequest('POST', '/api/ml-pipeline/start', { maxResumes });
    },
    onSuccess: (data: any) => {
      setActivePipeline(data.trainingId);
      setShowProgressView(true);
      setProgressLogs([
        `[${new Date().toLocaleTimeString()}] Pipeline started with ID: ${data.trainingId}`,
        `[${new Date().toLocaleTimeString()}] Processing up to ${maxResumes} resumes`,
        `[${new Date().toLocaleTimeString()}] Initializing ML pipeline...`
      ]);
      queryClient.invalidateQueries({ queryKey: ['/api/ml-pipeline/sessions'] });
    },
    onError: (error) => {
      toast({
        title: "Pipeline Failed",
        description: error.message || "Failed to start ML pipeline",
        variant: "destructive",
      });
    },
  });

  // Check if pipeline is active
  useEffect(() => {
    if (trainingSessions && trainingSessions.length > 0) {
      const activeSession = trainingSessions.find((session: TrainingSession) => 
        session.status === 'pending' || session.status === 'processing'
      );
      if (activeSession && !activePipeline) {
        setActivePipeline(activeSession.id);
      }
    }
  }, [trainingSessions, activePipeline]);

  // Update progress logs and handle completion
  useEffect(() => {
    if (pipelineProgress && showProgressView) {
      const timestamp = new Date().toLocaleTimeString();
      const newLogs = [...progressLogs];

      // Add current progress to logs
      if (pipelineProgress.phase) {
        newLogs.push(`[${timestamp}] Phase: ${pipelineProgress.phase}`);
      }
      if (pipelineProgress.processedResumes && pipelineProgress.totalResumes) {
        newLogs.push(`[${timestamp}] Processed: ${pipelineProgress.processedResumes}/${pipelineProgress.totalResumes} resumes`);
      }
      if (pipelineProgress.clustersFound > 0) {
        newLogs.push(`[${timestamp}] Found ${pipelineProgress.clustersFound} layout clusters`);
      }
      if (pipelineProgress.templatesGenerated > 0) {
        newLogs.push(`[${timestamp}] Generated ${pipelineProgress.templatesGenerated} templates`);
      }

      if (pipelineProgress.status === 'completed') {
        newLogs.push(`[${timestamp}] ✓ Pipeline completed successfully!`);
        newLogs.push(`[${timestamp}] Final result: ${pipelineProgress.templatesGenerated} templates from ${pipelineProgress.clustersFound} clusters`);
        setActivePipeline(null);
        queryClient.invalidateQueries({ queryKey: ['/api/templates'] });
      } else if (pipelineProgress.status === 'failed') {
        newLogs.push(`[${timestamp}] ✗ Pipeline failed: ${pipelineProgress.errorMessage || "Unknown error"}`);
        setActivePipeline(null);
      }

      setProgressLogs(newLogs.slice(-100)); // Keep last 100 log entries
    }
  }, [pipelineProgress, showProgressView]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed': return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'processing': return <Clock className="h-4 w-4 text-blue-500 animate-spin" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">ML Pipeline Administration</h1>
          <p className="text-gray-600">Manage resume template generation using machine learning</p>
        </div>

        {/* Terminal-style Progress View */}
        {showProgressView && (
          <Card className="border-gray-800 bg-gray-900 text-green-400">
            <CardHeader className="border-b border-gray-800 bg-gray-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4" />
                  <CardTitle className="text-green-400 text-sm">ML Pipeline Console</CardTitle>
                  <Badge variant="secondary" className="bg-green-900 text-green-400 border-green-600">
                    Live
                  </Badge>
                </div>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                    onClick={() => setShowProgressView(false)}
                  >
                    <Minimize className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0 text-gray-400 hover:text-white"
                    onClick={() => setShowProgressView(false)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div 
                className="font-mono text-xs bg-black rounded border border-gray-700 p-4 h-64 overflow-y-auto"
                style={{ scrollBehavior: 'smooth' }}
                ref={(el) => el && (el.scrollTop = el.scrollHeight)}
              >
                <div className="text-green-500 mb-2">RedThread ML Pipeline v1.0.0</div>
                <div className="text-gray-400 mb-4">{'>'} Starting resume template generation pipeline...</div>
                {progressLogs.map((log, index) => (
                  <div key={index} className="text-green-400 mb-1">
                    {log}
                  </div>
                ))}
                {activePipeline && (
                  <div className="text-green-400 animate-pulse">
                    {'>'} <span className="animate-pulse">_</span>
                  </div>
                )}
              </div>
              {activePipeline && pipelineProgress && (
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between text-xs text-green-400">
                    <span>Progress: {pipelineProgress.progress || 0}%</span>
                    <span>Phase: {pipelineProgress.phase || 'Initializing'}</span>
                  </div>
                  <Progress 
                    value={pipelineProgress.progress || 0} 
                    className="h-2 bg-gray-700"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6">
          {/* Dataset Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Resume Dataset Overview
              </CardTitle>
              <CardDescription>
                Current status of the resume dataset in S3 storage
              </CardDescription>
            </CardHeader>
            <CardContent>
              {s3Stats ? (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{s3Stats.total.toLocaleString()}</div>
                    <div className="text-sm text-blue-700">Total Resumes</div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{s3Stats.breakdown.pdf.toLocaleString()}</div>
                    <div className="text-sm text-green-700">PDF Files</div>
                  </div>
                  <div className="bg-purple-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">{s3Stats.breakdown.docx.toLocaleString()}</div>
                    <div className="text-sm text-purple-700">DOCX Files</div>
                  </div>
                  <div className="bg-orange-50 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-orange-600">{s3Stats.breakdown.doc.toLocaleString()}</div>
                    <div className="text-sm text-orange-700">DOC Files</div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">Loading dataset information...</div>
              )}
            </CardContent>
          </Card>

          {/* Pipeline Controls */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                ML Pipeline Controls
              </CardTitle>
              <CardDescription>
                Start a new machine learning pipeline to generate resume templates
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Label htmlFor="maxResumes">Maximum Resumes to Process</Label>
                  <Input
                    id="maxResumes"
                    type="number"
                    value={maxResumes}
                    onChange={(e) => setMaxResumes(parseInt(e.target.value) || 1000)}
                    min="100"
                    max="10000"
                    step="100"
                    className="mt-1"
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Recommended: 1000-5000 resumes for balanced speed and quality
                  </p>
                </div>
                <Button
                  onClick={() => startPipelineMutation.mutate(maxResumes)}
                  disabled={startPipelineMutation.isPending || !!activePipeline}
                  className="mt-6"
                >
                  <Play className="h-4 w-4 mr-2" />
                  {startPipelineMutation.isPending ? 'Starting...' : 'Start Pipeline'}
                </Button>
              </div>

              {activePipeline && pipelineProgress && (
                <Alert>
                  <Brain className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{pipelineProgress.phase}</span>
                        <Badge className={getStatusColor(pipelineProgress.status)}>
                          {pipelineProgress.status}
                        </Badge>
                      </div>
                      <Progress value={pipelineProgress.progress} className="w-full" />
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                        <div>Processed: {pipelineProgress.processedResumes}/{pipelineProgress.totalResumes}</div>
                        <div>Clusters: {pipelineProgress.clustersFound}</div>
                        <div>Templates: {pipelineProgress.templatesGenerated}</div>
                        <div>Progress: {pipelineProgress.progress}%</div>
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Training History */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-5 w-5" />
                Training Sessions
              </CardTitle>
              <CardDescription>
                History of ML pipeline executions and their results
              </CardDescription>
            </CardHeader>
            <CardContent>
              {trainingSessions && trainingSessions.length > 0 ? (
                <div className="space-y-3">
                  {trainingSessions.map((session: TrainingSession) => (
                    <div key={session.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(session.status)}
                          <span className="font-medium">Training #{session.id}</span>
                          <Badge className={getStatusColor(session.status)}>
                            {session.status}
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(session.startedAt).toLocaleString()}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Resumes:</span>
                          <div className="font-medium">{session.processedResumes}/{session.totalResumes}</div>
                        </div>
                        <div>
                          <span className="text-gray-500">Clusters:</span>
                          <div className="font-medium">{session.clustersFound}</div>
                        </div>
                        <div>
                          <span className="text-gray-500">Templates:</span>
                          <div className="font-medium">{session.templatesGenerated}</div>
                        </div>
                        <div>
                          <span className="text-gray-500">Duration:</span>
                          <div className="font-medium">
                            {session.completedAt 
                              ? `${Math.round((new Date(session.completedAt).getTime() - new Date(session.startedAt).getTime()) / 60000)} min`
                              : 'Running...'
                            }
                          </div>
                        </div>
                      </div>
                      {session.errorLog && (
                        <div className="mt-2 p-2 bg-red-50 rounded text-red-700 text-sm">
                          Error: {session.errorLog}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">No training sessions found</div>
              )}
            </CardContent>
          </Card>

          {/* Generated Templates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Generated Templates
              </CardTitle>
              <CardDescription>
                Resume templates generated from the ML pipeline
              </CardDescription>
            </CardHeader>
            <CardContent>
              {templates && templates.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {templates.map((template: Template) => (
                    <Card key={template.id} className="overflow-hidden">
                      <div className="aspect-[3/4] bg-gray-100 relative">
                        {template.visualPreviewUrl ? (
                          <img 
                            src={template.visualPreviewUrl} 
                            alt={template.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <FileText className="h-12 w-12" />
                          </div>
                        )}
                        <div className="absolute top-2 right-2">
                          <Badge variant={template.isActive ? "default" : "secondary"}>
                            {template.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-medium text-sm mb-1">{template.name}</h3>
                        <p className="text-xs text-gray-600 mb-2">{template.description}</p>
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <Badge variant="outline" className="text-xs">
                            {template.category}
                          </Badge>
                          <span>Used {template.usageCount} times</span>
                        </div>
                        {template.clusterInfo && (
                          <div className="mt-2 text-xs text-gray-500">
                            Cluster {template.clusterInfo.clusterIndex} • {template.clusterInfo.resumeCount} resumes
                          </div>
                        )}
                        <div className="flex gap-1 mt-2">
                          <Button size="sm" variant="outline" className="text-xs h-6">
                            <Eye className="h-3 w-3 mr-1" />
                            Preview
                          </Button>
                          <Button size="sm" variant="outline" className="text-xs h-6">
                            <Download className="h-3 w-3 mr-1" />
                            Download
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No templates generated yet</p>
                  <p className="text-sm">Start an ML pipeline to generate templates</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
    </div>
  );
}