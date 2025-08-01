import * as fs from 'fs';
import * as path from 'path';
import type { RankedResume } from './resume-ranking-service';

export interface ClassificationBatch {
  id: string;
  totalProcessed: number;
  visualCount: number;
  docCount: number;
  errorCount: number;
  visualPercentage: number;
  completedAt: Date;
  processingTimeMs: number;
  sampleSize: number;
  resumes: RankedResume[];
}

class ClassificationBatchService {
  private static instance: ClassificationBatchService;
  private batchesDir = path.join(process.cwd(), 'classification-batches');

  static getInstance(): ClassificationBatchService {
    if (!ClassificationBatchService.instance) {
      ClassificationBatchService.instance = new ClassificationBatchService();
    }
    return ClassificationBatchService.instance;
  }

  constructor() {
    // Ensure batches directory exists
    if (!fs.existsSync(this.batchesDir)) {
      fs.mkdirSync(this.batchesDir, { recursive: true });
    }
  }

  /**
   * Save a classification batch to persistent storage
   */
  saveBatch(batch: ClassificationBatch): void {
    try {
      const batchFile = path.join(this.batchesDir, `${batch.id}.json`);
      fs.writeFileSync(batchFile, JSON.stringify(batch, null, 2));
      console.log(`Saved classification batch ${batch.id} with ${batch.resumes.length} resumes`);
    } catch (error) {
      console.error(`Failed to save batch ${batch.id}:`, error);
    }
  }

  /**
   * Load a specific batch by ID
   */
  loadBatch(batchId: string): ClassificationBatch | null {
    try {
      const batchFile = path.join(this.batchesDir, `${batchId}.json`);
      if (fs.existsSync(batchFile)) {
        const data = fs.readFileSync(batchFile, 'utf8');
        return JSON.parse(data);
      }
    } catch (error) {
      console.error(`Failed to load batch ${batchId}:`, error);
    }
    return null;
  }

  /**
   * Get all batch IDs sorted by completion time (newest first)
   */
  getAllBatchIds(): string[] {
    try {
      const files = fs.readdirSync(this.batchesDir)
        .filter(file => file.endsWith('.json'))
        .map(file => file.replace('.json', ''));
      
      // Sort by batch ID (which includes timestamp) - newest first
      return files.sort((a, b) => b.localeCompare(a));
    } catch (error) {
      console.error('Failed to list batch files:', error);
      return [];
    }
  }

  /**
   * Get the latest batch (most recent)
   */
  getLatestBatch(): ClassificationBatch | null {
    const batchIds = this.getAllBatchIds();
    if (batchIds.length > 0) {
      return this.loadBatch(batchIds[0]);
    }
    return null;
  }

  /**
   * Get all batches for history view (excluding the latest which is shown in Results)
   */
  getHistoryBatches(): ClassificationBatch[] {
    const batchIds = this.getAllBatchIds();
    const batches: ClassificationBatch[] = [];
    
    // Skip the first (latest) batch - it's shown in Results tab
    for (let i = 1; i < batchIds.length; i++) {
      const batch = this.loadBatch(batchIds[i]);
      if (batch) {
        batches.push(batch);
      }
    }
    
    return batches;
  }

  /**
   * Get all batches including the latest
   */
  getAllBatches(): ClassificationBatch[] {
    const batchIds = this.getAllBatchIds();
    const batches: ClassificationBatch[] = [];
    
    for (const batchId of batchIds) {
      const batch = this.loadBatch(batchId);
      if (batch) {
        batches.push(batch);
      }
    }
    
    return batches;
  }

  /**
   * Clear all batches (for reset functionality)
   */
  clearAllBatches(): void {
    try {
      const files = fs.readdirSync(this.batchesDir);
      for (const file of files) {
        if (file.endsWith('.json')) {
          fs.unlinkSync(path.join(this.batchesDir, file));
        }
      }
      console.log('Cleared all classification batches');
    } catch (error) {
      console.error('Failed to clear batches:', error);
    }
  }

  /**
   * Get summary statistics for all batches
   */
  getBatchStatistics(): {
    totalBatches: number;
    totalResumes: number;
    totalVisualResumes: number;
    totalDocResumes: number;
    averageVisualPercentage: number;
  } {
    const batches = this.getAllBatches();
    
    if (batches.length === 0) {
      return {
        totalBatches: 0,
        totalResumes: 0,
        totalVisualResumes: 0,
        totalDocResumes: 0,
        averageVisualPercentage: 0
      };
    }

    const totalResumes = batches.reduce((sum, batch) => sum + batch.totalProcessed, 0);
    const totalVisualResumes = batches.reduce((sum, batch) => sum + batch.visualCount, 0);
    const totalDocResumes = batches.reduce((sum, batch) => sum + batch.docCount, 0);
    const averageVisualPercentage = batches.reduce((sum, batch) => sum + batch.visualPercentage, 0) / batches.length;

    return {
      totalBatches: batches.length,
      totalResumes,
      totalVisualResumes,
      totalDocResumes,
      averageVisualPercentage: Math.round(averageVisualPercentage * 100) / 100
    };
  }
}

export const classificationBatchService = ClassificationBatchService.getInstance();