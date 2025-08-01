import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Upload, 
  Brain, 
  Settings, 
  Play, 
  Download, 
  FileText, 
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface TrainingJob {
  id: string;
  status: 'pending' | 'training' | 'completed' | 'failed';
  modelName: string;
  datasetInfo: {
    totalSamples: number;
    scoreColumn: string;
    textColumn: string;
  };
  trainingParams: {
    epochs: number;
    batchSize: number;
    learningRate: number;
    testSplit: number;
  };
  progress?: {
    currentEpoch: number;
    totalEpochs: number;
    loss: number;
    evalLoss?: number;
  };
  startTime: string;
  completionTime?: string;
  error?: string;
}

interface ModelInfo {
  id: string;
  name: string;
  version: string;
  trainedOn: string;
  accuracy?: number;
  sampleCount: number;
  status: 'active' | 'archived';
}

export default function MLAdmin() {
  const [activeTab, setActiveTab] = useState("train");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [modelName, setModelName] = useState("");
  const [scoreColumn, setScoreColumn] = useState("score");
  const [textColumn, setTextColumn] = useState("resume_text");
  const [trainingParams, setTrainingParams] = useState({
    epochs: 3,
    batchSize: 8,
    learningRate: 2e-5,
    testSplit: 0.1
  });
  const [testText, setTestText] = useState("");

  const queryClient = useQueryClient();

  // Query training jobs
  const { data: trainingJobs = [] } = useQuery({
    queryKey: ['/api/ml/training-jobs'],
    refetchInterval: 2000,
  });

  // Query available models
  const { data: models = [] } = useQuery({
    queryKey: ['/api/ml/models'],
  });

  // File upload handler
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'text/csv') {
      setUploadedFile(file);
      toast({
        title: "File Selected",
        description: `${file.name} (${(file.size / 1024).toFixed(1)} KB)`,
      });
    } else {
      toast({
        title: "Invalid File",
        description: "Please select a CSV file",
        variant: "destructive",
      });
    }
  };

  // Start training mutation
  const trainModelMutation = useMutation({
    mutationFn: async () => {
      if (!uploadedFile || !modelName) {
        throw new Error("Missing required fields");
      }

      const formData = new FormData();
      formData.append('dataset', uploadedFile);
      formData.append('modelName', modelName);
      formData.append('scoreColumn', scoreColumn);
      formData.append('textColumn', textColumn);
      formData.append('trainingParams', JSON.stringify(trainingParams));

      const response = await fetch('/api/ml/train', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Training Started",
        description: `BERT model training initiated for ${modelName}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/ml/training-jobs'] });
      setActiveTab("monitor");
    },
    onError: (error: any) => {
      toast({
        title: "Training Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Test model mutation
  const testModelMutation = useMutation({
    mutationFn: async ({ modelId, text }: { modelId: string; text: string }) => {
      return apiRequest('POST', '/api/ml/predict', { modelId, text });
    },
    onSuccess: (data: any) => {
      toast({
        title: "Prediction Complete",
        description: `Score: ${data.score.toFixed(3)}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Prediction Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Brain className="h-8 w-8 text-purple-600" />
        <div>
          <h1 className="text-3xl font-bold">ML Pipeline Administration</h1>
          <p className="text-muted-foreground">Train and manage BERT models for resume scoring</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="train" className="flex items-center gap-2">
            <Upload className="h-4 w-4" />
            Train Model
          </TabsTrigger>
          <TabsTrigger value="monitor" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Monitor Training
          </TabsTrigger>
          <TabsTrigger value="models" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Models
          </TabsTrigger>
          <TabsTrigger value="test" className="flex items-center gap-2">
            <Play className="h-4 w-4" />
            Test Model
          </TabsTrigger>
        </TabsList>

        {/* Train Model Tab */}
        <TabsContent value="train" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Train New BERT Model
              </CardTitle>
              <CardDescription>
                Upload a CSV file with resume text and scores to train a custom BERT model
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Dataset Upload */}
              <div className="space-y-4">
                <div>
                  <Label htmlFor="dataset">Training Dataset (CSV)</Label>
                  <Input
                    id="dataset"
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="mt-1"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    CSV should contain columns: {textColumn} and {scoreColumn}
                  </p>
                </div>

                {uploadedFile && (
                  <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-green-800">
                      ✅ {uploadedFile.name} selected ({(uploadedFile.size / 1024).toFixed(1)} KB)
                    </p>
                  </div>
                )}
              </div>

              {/* Model Configuration */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="modelName">Model Name</Label>
                  <Input
                    id="modelName"
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    placeholder="e.g., resume-scorer-v1"
                  />
                </div>
                <div>
                  <Label htmlFor="scoreColumn">Score Column Name</Label>
                  <Input
                    id="scoreColumn"
                    value={scoreColumn}
                    onChange={(e) => setScoreColumn(e.target.value)}
                    placeholder="score"
                  />
                </div>
                <div>
                  <Label htmlFor="textColumn">Text Column Name</Label>
                  <Input
                    id="textColumn"
                    value={textColumn}
                    onChange={(e) => setTextColumn(e.target.value)}
                    placeholder="resume_text"
                  />
                </div>
              </div>

              {/* Training Parameters */}
              <div className="border rounded-lg p-4 space-y-4">
                <h3 className="font-medium text-sm">Training Parameters</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <Label htmlFor="epochs">Epochs</Label>
                    <Input
                      id="epochs"
                      type="number"
                      value={trainingParams.epochs}
                      onChange={(e) => setTrainingParams({
                        ...trainingParams,
                        epochs: parseInt(e.target.value)
                      })}
                      min="1"
                      max="10"
                    />
                  </div>
                  <div>
                    <Label htmlFor="batchSize">Batch Size</Label>
                    <Input
                      id="batchSize"
                      type="number"
                      value={trainingParams.batchSize}
                      onChange={(e) => setTrainingParams({
                        ...trainingParams,
                        batchSize: parseInt(e.target.value)
                      })}
                      min="1"
                      max="32"
                    />
                  </div>
                  <div>
                    <Label htmlFor="learningRate">Learning Rate</Label>
                    <Input
                      id="learningRate"
                      type="number"
                      step="0.00001"
                      value={trainingParams.learningRate}
                      onChange={(e) => setTrainingParams({
                        ...trainingParams,
                        learningRate: parseFloat(e.target.value)
                      })}
                      min="0.00001"
                      max="0.001"
                    />
                  </div>
                  <div>
                    <Label htmlFor="testSplit">Test Split</Label>
                    <Input
                      id="testSplit"
                      type="number"
                      step="0.01"
                      value={trainingParams.testSplit}
                      onChange={(e) => setTrainingParams({
                        ...trainingParams,
                        testSplit: parseFloat(e.target.value)
                      })}
                      min="0.05"
                      max="0.5"
                    />
                  </div>
                </div>
              </div>

              <Button
                onClick={() => trainModelMutation.mutate()}
                disabled={!uploadedFile || !modelName || trainModelMutation.isPending}
                className="w-full"
              >
                {trainModelMutation.isPending ? (
                  <>
                    <Clock className="h-4 w-4 mr-2 animate-spin" />
                    Starting Training...
                  </>
                ) : (
                  <>
                    <Brain className="h-4 w-4 mr-2" />
                    Start BERT Training
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Monitor Training Tab */}
        <TabsContent value="monitor" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Training Jobs
              </CardTitle>
              <CardDescription>
                Monitor active and completed training jobs
              </CardDescription>
            </CardHeader>
            <CardContent>
              {Array.isArray(trainingJobs) && trainingJobs.length > 0 ? (
                <div className="space-y-4">
                  {trainingJobs.map((job: TrainingJob) => (
                    <div key={job.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-medium">{job.modelName}</h3>
                          <p className="text-sm text-muted-foreground">
                            {job.datasetInfo.totalSamples} samples • Started {new Date(job.startTime).toLocaleString()}
                          </p>
                        </div>
                        <Badge 
                          variant={
                            job.status === 'completed' ? 'default' :
                            job.status === 'training' ? 'secondary' :
                            job.status === 'failed' ? 'destructive' : 'outline'
                          }
                        >
                          {job.status === 'training' && <Clock className="h-3 w-3 mr-1" />}
                          {job.status === 'completed' && <CheckCircle className="h-3 w-3 mr-1" />}
                          {job.status === 'failed' && <AlertCircle className="h-3 w-3 mr-1" />}
                          {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
                        </Badge>
                      </div>

                      {job.status === 'training' && job.progress && (
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Epoch {job.progress.currentEpoch} of {job.progress.totalEpochs}</span>
                            <span>Loss: {job.progress.loss.toFixed(4)}</span>
                          </div>
                          <Progress 
                            value={(job.progress.currentEpoch / job.progress.totalEpochs) * 100} 
                            className="h-2"
                          />
                        </div>
                      )}

                      {job.status === 'failed' && job.error && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-800">
                          {job.error}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium mb-2">No training jobs yet</p>
                  <p>Start your first BERT model training to see progress here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Models Tab */}
        <TabsContent value="models" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Trained Models
              </CardTitle>
              <CardDescription>
                Manage your trained BERT models
              </CardDescription>
            </CardHeader>
            <CardContent>
              {Array.isArray(models) && models.length > 0 ? (
                <div className="space-y-4">
                  {models.map((model: ModelInfo) => (
                    <div key={model.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <h3 className="font-medium">{model.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            Version {model.version} • {model.sampleCount} training samples
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {model.accuracy && (
                            <Badge variant="outline">
                              {(model.accuracy * 100).toFixed(1)}% accuracy
                            </Badge>
                          )}
                          <Badge 
                            variant={model.status === 'active' ? 'default' : 'secondary'}
                          >
                            {model.status}
                          </Badge>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Trained on {new Date(model.trainedOn).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium mb-2">No trained models</p>
                  <p>Complete a training job to see your models here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Test Model Tab */}
        <TabsContent value="test" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="h-5 w-5" />
                Test Model
              </CardTitle>
              <CardDescription>
                Test your trained models with sample resume text
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="testText">Resume Text</Label>
                <Textarea
                  id="testText"
                  value={testText}
                  onChange={(e) => setTestText(e.target.value)}
                  placeholder="Senior software engineer with 10 years at Amazon..."
                  rows={6}
                  className="mt-1"
                />
              </div>

              {Array.isArray(models) && models.length > 0 && (
                <div className="space-y-2">
                  <Label>Select Model</Label>
                  <div className="grid grid-cols-1 gap-2">
                    {models.filter((m: ModelInfo) => m.status === 'active').map((model: ModelInfo) => (
                      <Button
                        key={model.id}
                        variant="outline"
                        onClick={() => testModelMutation.mutate({ modelId: model.id, text: testText })}
                        disabled={!testText || testModelMutation.isPending}
                        className="justify-start"
                      >
                        <Brain className="h-4 w-4 mr-2" />
                        Test with {model.name}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {(!Array.isArray(models) || models.length === 0) && (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    No active models available. Train a model first to test predictions.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}