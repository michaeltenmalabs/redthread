import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { nanoid } from 'nanoid';

export interface TrainingJob {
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

export interface ModelInfo {
  id: string;
  name: string;
  version: string;
  trainedOn: string;
  accuracy?: number;
  sampleCount: number;
  status: 'active' | 'archived';
  modelPath: string;
}

export class MLService {
  private trainingJobs: Map<string, TrainingJob> = new Map();
  private models: Map<string, ModelInfo> = new Map();
  private modelsDir = path.join(process.cwd(), 'ml-models');
  private tempDir = path.join(process.cwd(), 'temp-ml');

  constructor() {
    // Ensure directories exist
    if (!fs.existsSync(this.modelsDir)) {
      fs.mkdirSync(this.modelsDir, { recursive: true });
    }
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  async startTraining(
    datasetBuffer: Buffer,
    modelName: string,
    scoreColumn: string,
    textColumn: string,
    trainingParams: TrainingJob['trainingParams']
  ): Promise<string> {
    const jobId = nanoid();
    const datasetPath = path.join(this.tempDir, `${jobId}_dataset.csv`);
    
    // Save dataset to temporary file
    fs.writeFileSync(datasetPath, datasetBuffer);
    
    // Parse CSV to get sample count
    const csvContent = datasetBuffer.toString();
    const lines = csvContent.split('\n').filter(line => line.trim());
    const totalSamples = Math.max(0, lines.length - 1); // Subtract header

    const trainingJob: TrainingJob = {
      id: jobId,
      status: 'pending',
      modelName,
      datasetInfo: {
        totalSamples,
        scoreColumn,
        textColumn,
      },
      trainingParams,
      startTime: new Date().toISOString(),
    };

    this.trainingJobs.set(jobId, trainingJob);

    // Start training in background
    this.runTraining(jobId, datasetPath, modelName, scoreColumn, textColumn, trainingParams);

    return jobId;
  }

  private async runTraining(
    jobId: string,
    datasetPath: string,
    modelName: string,
    scoreColumn: string,
    textColumn: string,
    trainingParams: TrainingJob['trainingParams']
  ) {
    const job = this.trainingJobs.get(jobId)!;
    job.status = 'training';

    try {
      const modelOutputPath = path.join(this.modelsDir, `${modelName}_${jobId}`);
      const scriptPath = path.join(process.cwd(), 'server/python-scripts/bert_trainer.py');
      const trainingParamsJson = JSON.stringify(trainingParams);
      
      // Run Python training script
      const pythonProcess = spawn('python3', [
        scriptPath,
        datasetPath,
        modelName,
        scoreColumn,
        textColumn,
        modelOutputPath,
        trainingParamsJson
      ], {
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';

      pythonProcess.stdout.on('data', (data) => {
        stdout += data.toString();
        console.log(`Training ${jobId}: ${data.toString().trim()}`);
        
        // Simple progress tracking based on output
        const output = data.toString();
        if (output.includes('Epoch')) {
          const epochMatch = output.match(/Epoch (\d+)/);
          if (epochMatch) {
            const currentEpoch = parseInt(epochMatch[1]);
            job.progress = {
              currentEpoch,
              totalEpochs: trainingParams.epochs,
              loss: 0,
            };
          }
        }
      });

      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString();
        console.error(`Training ${jobId} error: ${data.toString().trim()}`);
      });

      pythonProcess.on('close', (code) => {
        if (code === 0) {
          // Training successful
          job.status = 'completed';
          job.completionTime = new Date().toISOString();
          
          // Register model
          const modelId = nanoid();
          const modelInfo: ModelInfo = {
            id: modelId,
            name: modelName,
            version: '1.0.0',
            trainedOn: new Date().toISOString(),
            sampleCount: job.datasetInfo.totalSamples,
            status: 'active',
            modelPath: modelOutputPath,
          };
          
          try {
            const infoPath = path.join(modelOutputPath, 'model_info.json');
            if (fs.existsSync(infoPath)) {
              const savedInfo = JSON.parse(fs.readFileSync(infoPath, 'utf8'));
              modelInfo.accuracy = 1 - (savedInfo.eval_loss || 0); // Convert loss to accuracy approximation
            }
          } catch (error) {
            console.error('Failed to read model info:', error);
          }
          
          this.models.set(modelId, modelInfo);
          console.log(`Training ${jobId} completed successfully`);
        } else {
          // Training failed - check if it's due to missing dependencies
          if (stderr.includes('Missing required packages') || stderr.includes('ImportError')) {
            job.status = 'failed';
            job.error = 'Missing Python dependencies. Please install: pip install transformers torch pandas numpy scikit-learn';
          } else {
            job.status = 'failed';
            job.error = stderr || stdout || 'Training process failed';
          }
          console.error(`Training ${jobId} failed with code ${code}`);
        }

        // Cleanup temporary files
        try {
          fs.unlinkSync(datasetPath);
        } catch (error) {
          console.error('Cleanup error:', error);
        }
      });

    } catch (error) {
      job.status = 'failed';
      job.error = error instanceof Error ? error.message : 'Unknown error';
      console.error(`Training ${jobId} setup failed:`, error);
    }
  }

  async predict(modelId: string, text: string): Promise<{ score: number }> {
    const model = this.models.get(modelId);
    if (!model) {
      throw new Error('Model not found');
    }

    const scriptId = nanoid();
    const scriptPath = path.join(process.cwd(), 'server/python-scripts/bert_predictor.py');
    const resultPath = path.join(this.tempDir, `${scriptId}_result.json`);

    return new Promise((resolve, reject) => {
      const pythonProcess = spawn('python3', [
        scriptPath,
        model.modelPath,
        text,
        resultPath
      ]);

      let stderr = '';

      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      pythonProcess.on('close', (code) => {
        try {
          if (fs.existsSync(resultPath)) {
            const result = JSON.parse(fs.readFileSync(resultPath, 'utf8'));
            
            // Cleanup
            fs.unlinkSync(resultPath);
            
            if (result.success) {
              resolve({ score: result.score });
            } else {
              if (result.error.includes('Missing required packages')) {
                reject(new Error('Missing Python dependencies. Please install: pip install transformers torch'));
              } else {
                reject(new Error(result.error));
              }
            }
          } else {
            if (stderr.includes('Missing required packages')) {
              reject(new Error('Missing Python dependencies. Please install: pip install transformers torch'));
            } else {
              reject(new Error('Prediction failed: No result file generated'));
            }
          }
        } catch (error) {
          reject(error);
        }
      });

      pythonProcess.on('error', (error) => {
        reject(error);
      });
    });
  }

  getTrainingJobs(): TrainingJob[] {
    return Array.from(this.trainingJobs.values()).sort(
      (a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
    );
  }

  getModels(): ModelInfo[] {
    return Array.from(this.models.values()).sort(
      (a, b) => new Date(b.trainedOn).getTime() - new Date(a.trainedOn).getTime()
    );
  }

  getTrainingJob(id: string): TrainingJob | undefined {
    return this.trainingJobs.get(id);
  }

  getModel(id: string): ModelInfo | undefined {
    return this.models.get(id);
  }
}

export const mlService = new MLService();