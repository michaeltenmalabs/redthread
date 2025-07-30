import * as fs from 'fs';
import * as path from 'path';

export interface RankingHistoryEntry {
  batchId: string;
  resumeKeys: string[];
  startTime: Date;
  completionTime: Date;
  sampleSize: number;
  avgScore: number;
  topScore: number;
  processingTimeMs: number;
}

export interface ProcessingProgress {
  currentResume: number;
  totalResumes: number;
  currentFile: string;
  stage: 'downloading' | 'parsing' | 'analyzing' | 'completed' | 'error';
  message: string;
  elapsedTimeMs: number;
}

class RankingHistoryService {
  private static instance: RankingHistoryService;
  private historyFile = path.join(process.cwd(), 'ranking-history.json');
  private progressListeners: Array<(progress: ProcessingProgress) => void> = [];
  private currentProgress: ProcessingProgress | null = null;

  static getInstance(): RankingHistoryService {
    if (!RankingHistoryService.instance) {
      RankingHistoryService.instance = new RankingHistoryService();
    }
    return RankingHistoryService.instance;
  }

  /**
   * Load ranking history from file
   */
  private loadHistory(): RankingHistoryEntry[] {
    try {
      if (fs.existsSync(this.historyFile)) {
        const data = fs.readFileSync(this.historyFile, 'utf8');
        return JSON.parse(data);
      }
    } catch (error) {
      console.warn('Failed to load ranking history:', error);
    }
    return [];
  }

  /**
   * Save ranking history to file
   */
  private saveHistory(history: RankingHistoryEntry[]): void {
    try {
      fs.writeFileSync(this.historyFile, JSON.stringify(history, null, 2));
    } catch (error) {
      console.error('Failed to save ranking history:', error);
    }
  }

  /**
   * Add new ranking entry to history
   */
  addRankingEntry(entry: RankingHistoryEntry): void {
    const history = this.loadHistory();
    history.push(entry);
    this.saveHistory(history);
  }

  /**
   * Get all ranking history
   */
  getRankingHistory(): RankingHistoryEntry[] {
    return this.loadHistory();
  }

  /**
   * Get set of all previously ranked resume keys
   */
  getRankedResumeKeys(): Set<string> {
    const history = this.loadHistory();
    const rankedKeys = new Set<string>();
    
    history.forEach(entry => {
      entry.resumeKeys.forEach(key => rankedKeys.add(key));
    });
    
    return rankedKeys;
  }

  /**
   * Filter out already ranked resumes
   */
  filterUnrankedResumes(allResumes: Array<{ key: string; [key: string]: any }>): Array<{ key: string; [key: string]: any }> {
    const rankedKeys = this.getRankedResumeKeys();
    return allResumes.filter(resume => !rankedKeys.has(resume.key));
  }

  /**
   * Get ranking statistics
   */
  getRankingStats(): {
    totalBatches: number;
    totalResumesRanked: number;
    avgProcessingTime: number;
    lastRankingDate: Date | null;
  } {
    const history = this.loadHistory();
    
    if (history.length === 0) {
      return {
        totalBatches: 0,
        totalResumesRanked: 0,
        avgProcessingTime: 0,
        lastRankingDate: null
      };
    }

    const totalResumesRanked = history.reduce((sum, entry) => sum + entry.resumeKeys.length, 0);
    const avgProcessingTime = history.reduce((sum, entry) => sum + entry.processingTimeMs, 0) / history.length;
    const lastRankingDate = new Date(Math.max(...history.map(entry => new Date(entry.completionTime).getTime())));

    return {
      totalBatches: history.length,
      totalResumesRanked,
      avgProcessingTime: Math.round(avgProcessingTime),
      lastRankingDate
    };
  }

  /**
   * Update processing progress
   */
  updateProgress(progress: Partial<ProcessingProgress>): void {
    this.currentProgress = {
      ...this.currentProgress,
      ...progress,
    } as ProcessingProgress;

    // Notify all listeners
    this.progressListeners.forEach(listener => {
      try {
        listener(this.currentProgress!);
      } catch (error) {
        console.warn('Progress listener error:', error);
      }
    });
  }

  /**
   * Subscribe to progress updates
   */
  onProgress(listener: (progress: ProcessingProgress) => void): () => void {
    this.progressListeners.push(listener);
    
    // Send current progress if available
    if (this.currentProgress) {
      listener(this.currentProgress);
    }

    // Return unsubscribe function
    return () => {
      const index = this.progressListeners.indexOf(listener);
      if (index > -1) {
        this.progressListeners.splice(index, 1);
      }
    };
  }

  /**
   * Clear current progress
   */
  clearProgress(): void {
    this.currentProgress = null;
  }

  /**
   * Get current progress
   */
  getCurrentProgress(): ProcessingProgress | null {
    return this.currentProgress;
  }

  /**
   * Initialize progress tracking for a new batch
   */
  startProgressTracking(totalResumes: number, batchId: string): void {
    this.currentProgress = {
      currentResume: 0,
      totalResumes,
      currentFile: '',
      stage: 'downloading',
      message: `Starting analysis of ${totalResumes} resumes...`,
      elapsedTimeMs: 0
    };
  }

  /**
   * Clear all ranking history
   */
  clearHistory(): void {
    try {
      this.saveHistory([]);
      this.currentProgress = null;
      console.log('Ranking history cleared successfully');
    } catch (error) {
      console.error('Failed to clear ranking history:', error);
      throw error;
    }
  }
}

export const rankingHistoryService = RankingHistoryService.getInstance();