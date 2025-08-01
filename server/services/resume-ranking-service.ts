import { s3Service } from './s3-service';
import { rankingHistoryService, type RankingHistoryEntry } from './ranking-history-service';
import { atsKeywordsJSONService } from './ats-keywords-json';
import { parseResumeFile } from './resume-parser';
import * as fs from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface RankedResume {
  id: string;
  fileName: string;
  s3Key: string;
  classification: 'VISUAL' | 'DOC' | 'ERROR';
  isVisual: boolean;
  textBoxCount: number;
  pageCount: number;
  wordCount: number;
  atsHeader: string[];
  fontStatus: string;
  ranking: number;
  analysisDate: Date;
  fileSize: number;
  colorRatio?: {
    total_pixels: number;
    black_white_pixels: number;
    color_pixels: number;
    bw_percentage: number;
    color_percentage: number;
  } | null;
  processedSuccessfully: boolean;
  error?: string;
  atsKeywords?: {
    exactMatches: Record<string, number>;
    smartMatches: Record<string, number>;
  };
}

export interface RankingBatch {
  id: string;
  totalProcessed: number;
  visualCount: number;
  docCount: number;
  errorCount: number;
  visualPercentage: number;
  completedAt: Date;
  processingTimeMs: number;
  visualResumes: RankedResume[];
  docResumes: RankedResume[];
}

class ResumeRankingService {
  private static instance: ResumeRankingService;
  private rankingCache = new Map<string, RankedResume[]>();

  static getInstance(): ResumeRankingService {
    if (!ResumeRankingService.instance) {
      ResumeRankingService.instance = new ResumeRankingService();
    }
    return ResumeRankingService.instance;
  }

  /**
   * Classify visual resumes from S3 using Python script
   */
  async rankResumesSample(sampleSize: number = 10, debugATSKeywords: boolean = false): Promise<RankingBatch> {
    const startTime = Date.now();
    console.log(`Starting visual classification for ${sampleSize} resumes...`);
    
    try {
      // Get resume files from S3
      const allFiles = await s3Service.listResumeFiles('', 1000);
      console.log(`Found ${allFiles.length} total resumes in S3`);
      
      // Filter out already ranked resumes
      const unrankedFiles = rankingHistoryService.filterUnrankedResumes(allFiles);
      console.log(`${unrankedFiles.length} unranked resumes available`);
      
      if (unrankedFiles.length === 0) {
        throw new Error('No unranked resumes available. All resumes in the corpus have been analyzed.');
      }
      
      // Take random sample from unranked resumes
      const shuffled = unrankedFiles.sort(() => 0.5 - Math.random());
      const sample = shuffled.slice(0, Math.min(sampleSize, unrankedFiles.length));
      console.log(`Processing sample of ${sample.length} unranked resumes`);
      
      // Initialize progress tracking
      const batchId = `batch_${Date.now()}`;
      rankingHistoryService.startProgressTracking(sample.length, batchId);

      const classifiedResumes: RankedResume[] = [];

      // Process each resume
      for (let i = 0; i < sample.length; i++) {
        const file = sample[i];
        console.log(`Classifying resume ${i + 1}/${sample.length}: ${file.key}`);
        
        // Update progress
        rankingHistoryService.updateProgress({
          currentResume: i + 1,
          totalResumes: sample.length,
          currentFile: path.basename(file.key),
          stage: 'downloading',
          message: `Downloading resume ${i + 1}/${sample.length}: ${path.basename(file.key)}`,
          elapsedTimeMs: Date.now() - startTime
        });
        
        try {
          // Download resume from S3
          const buffer = await s3Service.downloadResumeFile(file.key);
          const tempPath = path.join(process.cwd(), 'uploads', `temp_${Date.now()}_${path.basename(file.key)}`);
          
          // Ensure uploads directory exists
          const uploadsDir = path.dirname(tempPath);
          if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
          }
          
          fs.writeFileSync(tempPath, buffer);
          
          // Update progress - analyzing
          rankingHistoryService.updateProgress({
            stage: 'analyzing',
            message: `Classifying resume ${i + 1}/${sample.length}: ${path.basename(file.key)}`,
            elapsedTimeMs: Date.now() - startTime
          });
          
          // Run Python visual classification script with timeout
          const pythonScript = path.join(process.cwd(), 'server', 'python-scripts', 'visual_classifier.py');
          const command = `python3 "${pythonScript}" "${tempPath}"`;
          
          console.log(`Running Python classification: ${command}`);
          const { stdout, stderr } = await execAsync(command, { timeout: 30000 }); // 30 second timeout
          console.log(`Python script completed for ${file.key}`);
          
          if (stdout) {
            console.log(`Python stdout: ${stdout.substring(0, 200)}...`);
          }
          
          if (stderr) {
            console.warn(`Python script warning for ${file.key}:`, stderr);
          }
          
          // Parse Python script output
          const classificationResult = JSON.parse(stdout.trim());
          
          // Count text boxes, pages, words, analyze ATS header, and check fonts for PDF files
          let textBoxCount = 0;
          let pageCount = 0;
          let wordCount = 0;
          let atsHeader: string[] = [];
          let fontStatus = 'UNKNOWN';
          if (path.extname(file.key).toLowerCase() === '.pdf') {
            try {
              textBoxCount = await this.countTextBoxes(tempPath);
            } catch (error) {
              console.warn(`Failed to count text boxes for ${file.key}:`, error);
              textBoxCount = -1;
            }
            
            try {
              pageCount = await this.countPages(tempPath);
            } catch (error) {
              console.warn(`Failed to count pages for ${file.key}:`, error);
              pageCount = -1;
            }
            
            try {
              wordCount = await this.countWords(tempPath);
            } catch (error) {
              console.warn(`Failed to count words for ${file.key}:`, error);
              wordCount = -1;
            }
            
            try {
              atsHeader = await this.analyzeATSHeader(tempPath);
            } catch (error) {
              console.warn(`Failed to analyze ATS header for ${file.key}:`, error);
              atsHeader = [];
            }
            
            try {
              fontStatus = await this.analyzeFonts(tempPath);
            } catch (error) {
              console.warn(`Failed to analyze fonts for ${file.key}:`, error);
              fontStatus = 'ERROR';
            }
          }
          
          // Analyze ATS keywords if text is available
          let atsKeywords;
          try {
            // Extract text from resume for keyword analysis
            if (tempPath && fs.existsSync(tempPath)) {
              const resumeText = await this.extractResumeText(tempPath);
              
              if (debugATSKeywords) {
                console.log(`\n=== DEBUG: RAW RESUME TEXT FOR ${file.key} ===`);
                console.log(resumeText ? resumeText.substring(0, 1000) + (resumeText.length > 1000 ? '...' : '') : 'NO TEXT EXTRACTED');
                console.log(`Text length: ${resumeText ? resumeText.length : 0} characters`);
                console.log(`=== END RAW TEXT ===\n`);
              }
              
              if (resumeText && resumeText.trim()) {
                if (debugATSKeywords) {
                  console.log(`\n=== DEBUG: ATS KEYWORDS API INPUT FOR ${file.key} ===`);
                  console.log(`Input text: "${resumeText.substring(0, 200)}..."`);
                  console.log(`Available keyword categories: ${atsKeywordsJSONService.getCategories().join(', ')}`);
                  console.log(`Total keywords in datastore: ${atsKeywordsJSONService.getTotalKeywordCount()}`);
                }
                
                const keywordAnalysis = atsKeywordsJSONService.analyzeKeywords(resumeText, debugATSKeywords);
                atsKeywords = {
                  exactMatches: keywordAnalysis.exactMatches,
                  smartMatches: keywordAnalysis.smartMatches,
                  exactMatchesArray: keywordAnalysis.exactMatchesArray,
                  smartMatchesArray: keywordAnalysis.smartMatchesArray
                };
                
                if (debugATSKeywords) {
                  console.log(`\n=== DEBUG: ATS KEYWORDS API OUTPUT FOR ${file.key} ===`);
                  console.log(`Total exact matches: ${keywordAnalysis.totalExactMatches}`);
                  console.log(`Total smart matches: ${keywordAnalysis.totalSmartMatches}`);
                  console.log('Exact matches by category:', JSON.stringify(keywordAnalysis.exactMatches, null, 2));
                  console.log('Smart matches by category:', JSON.stringify(keywordAnalysis.smartMatches, null, 2));
                  console.log('Detailed exact matches:', JSON.stringify(keywordAnalysis.detailedMatches.exactMatches, null, 2));
                  console.log('Detailed smart matches:', JSON.stringify(keywordAnalysis.detailedMatches.smartMatches, null, 2));
                  console.log(`=== END DEBUG ATS ANALYSIS ===\n`);
                }
              } else {
                if (debugATSKeywords) {
                  console.log(`DEBUG: No text extracted from ${file.key} for ATS analysis`);
                }
              }
            } else {
              if (debugATSKeywords) {
                console.log(`DEBUG: Invalid or missing file path for ATS analysis: ${tempPath}`);
              }
            }
          } catch (error) {
            console.warn(`Failed to analyze ATS keywords for ${file.key}:`, error);
          }
          
          // Create classified resume object
          const classifiedResume: RankedResume = {
            id: `resume_${Date.now()}_${i}`,
            fileName: path.basename(file.key),
            s3Key: file.key,
            classification: classificationResult.classification,
            isVisual: classificationResult.is_visual,
            textBoxCount,
            pageCount,
            wordCount,
            atsHeader,
            fontStatus,
            ranking: i + 1, // Simple sequential ranking for now
            analysisDate: new Date(),
            fileSize: classificationResult.file_size || file.size,
            colorRatio: classificationResult.color_ratio,
            processedSuccessfully: classificationResult.processed_successfully,
            error: classificationResult.error,
            atsKeywords: atsKeywords || {
              exactMatches: {},
              smartMatches: {}
            }
          };

          classifiedResumes.push(classifiedResume);
          
          // Clean up temp file
          fs.unlinkSync(tempPath);
          
        } catch (error) {
          console.error(`Failed to classify resume ${file.key}:`, error);
          console.error(`Error details:`, {
            message: error instanceof Error ? error.message : String(error),
            code: (error as any)?.code,
            killed: (error as any)?.killed,
            signal: (error as any)?.signal,
            timeout: (error as any)?.timeout
          });
          
          // Create error entry
          const errorResume: RankedResume = {
            id: `resume_${Date.now()}_${i}_error`,
            fileName: path.basename(file.key),
            s3Key: file.key,
            classification: 'ERROR',
            isVisual: false,
            textBoxCount: -1,
            pageCount: -1,
            wordCount: -1,
            atsHeader: [],
            fontStatus: 'ERROR',
            ranking: i + 1,
            analysisDate: new Date(),
            fileSize: file.size,
            colorRatio: null,
            processedSuccessfully: false,
            error: error instanceof Error ? error.message : String(error),
            atsKeywords: {
              exactMatches: {},
              smartMatches: {}
            }
          };
          
          classifiedResumes.push(errorResume);
        }
      }

      // Separate by classification type
      const visualResumes = classifiedResumes.filter(r => r.classification === 'VISUAL');
      const docResumes = classifiedResumes.filter(r => r.classification === 'DOC');
      const errorResumes = classifiedResumes.filter(r => r.classification === 'ERROR');

      // Calculate statistics
      const visualCount = visualResumes.length;
      const docCount = docResumes.length;
      const errorCount = errorResumes.length;
      const visualPercentage = Math.round((visualCount / classifiedResumes.length) * 100);

      const batch: RankingBatch = {
        id: batchId,
        totalProcessed: classifiedResumes.length,
        visualCount,
        docCount,
        errorCount,
        visualPercentage,
        completedAt: new Date(),
        processingTimeMs: Date.now() - startTime,
        visualResumes,
        docResumes
      };

      // Update final progress
      rankingHistoryService.updateProgress({
        stage: 'completed',
        message: `Completed classification of ${classifiedResumes.length} resumes. ${visualCount} Visual, ${docCount} Document-based`,
        elapsedTimeMs: batch.processingTimeMs
      });

      // Cache results
      this.rankingCache.set(batch.id, classifiedResumes);
      
      // Add to history
      const historyEntry: RankingHistoryEntry = {
        batchId: batch.id,
        resumeKeys: sample.map(f => f.key),
        startTime: new Date(startTime),
        completionTime: batch.completedAt,
        sampleSize: sample.length,
        avgScore: visualPercentage, // Using visual percentage as the "score"
        topScore: visualPercentage,
        processingTimeMs: batch.processingTimeMs
      };
      
      rankingHistoryService.addRankingEntry(historyEntry);
      
      console.log(`Classification completed in ${batch.processingTimeMs}ms`);
      console.log(`Results: ${visualCount} Visual (${visualPercentage}%), ${docCount} Document-based`);
      
      return batch;

    } catch (error) {
      console.error('Error in resume classification:', error);
      throw new Error(`Failed to classify resumes: ${error}`);
    }
  }

  /**
   * Get cached ranking results
   */
  getRankingBatch(batchId: string): RankedResume[] | undefined {
    return this.rankingCache.get(batchId);
  }

  /**
   * Get all cached batches
   */
  getAllBatches(): string[] {
    return Array.from(this.rankingCache.keys());
  }

  /**
   * Get ranking history and statistics
   */
  getRankingHistory() {
    return {
      history: rankingHistoryService.getRankingHistory(),
      stats: rankingHistoryService.getRankingStats(),
      currentProgress: rankingHistoryService.getCurrentProgress()
    };
  }



  /**
   * Count text boxes in a PDF file using pdfminer
   */
  private async countTextBoxes(pdfPath: string): Promise<number> {
    try {
      const pythonScript = path.join(process.cwd(), 'server', 'python-scripts', 'text_box_counter.py');
      const command = `python3 "${pythonScript}" "${pdfPath}"`;
      
      const { stdout, stderr } = await execAsync(command);
      
      if (stderr) {
        console.warn(`Text box counter warning:`, stderr);
      }
      
      const result = JSON.parse(stdout.trim());
      
      if (result.success) {
        return result.textBoxCount;
      } else {
        throw new Error(result.error || 'Failed to count text boxes');
      }
    } catch (error) {
      console.error('Error counting text boxes:', error);
      return -1;
    }
  }

  /**
   * Count pages in a PDF file using pdf2image
   */
  private async countPages(pdfPath: string): Promise<number> {
    try {
      const pythonScript = path.join(process.cwd(), 'server', 'python-scripts', 'page_counter.py');
      const command = `python3 "${pythonScript}" "${pdfPath}"`;
      
      const { stdout, stderr } = await execAsync(command);
      
      if (stderr) {
        console.warn(`Page counter warning:`, stderr);
      }
      
      const result = JSON.parse(stdout.trim());
      
      if (result.success) {
        return result.pageCount;
      } else {
        throw new Error(result.error || 'Failed to count pages');
      }
    } catch (error) {
      console.error('Error counting pages:', error);
      return -1;
    }
  }

  /**
   * Count words in a PDF file using pdfminer
   */
  private async countWords(pdfPath: string): Promise<number> {
    try {
      const pythonScript = path.join(process.cwd(), 'server', 'python-scripts', 'word_counter.py');
      const command = `python3 "${pythonScript}" "${pdfPath}"`;
      
      const { stdout, stderr } = await execAsync(command);
      
      if (stderr) {
        console.warn(`Word counter warning:`, stderr);
      }
      
      const result = JSON.parse(stdout.trim());
      
      if (result.success) {
        return result.wordCount;
      } else {
        throw new Error(result.error || 'Failed to count words');
      }
    } catch (error) {
      console.error('Error counting words:', error);
      return -1;
    }
  }

  /**
   * Analyze ATS header section for contact information
   */
  private async analyzeATSHeader(pdfPath: string): Promise<string[]> {
    try {
      const pythonScript = path.join(process.cwd(), 'server', 'python-scripts', 'ats_header_analyzer.py');
      const command = `python3 "${pythonScript}" "${pdfPath}"`;
      
      const { stdout, stderr } = await execAsync(command);
      
      if (stderr) {
        console.warn(`ATS header analyzer warning:`, stderr);
      }
      
      const result = JSON.parse(stdout.trim());
      
      if (result.success) {
        return result.atsHeader;
      } else {
        throw new Error(result.error || 'Failed to analyze ATS header');
      }
    } catch (error) {
      console.error('Error analyzing ATS header:', error);
      return [];
    }
  }

  /**
   * Analyze fonts used in PDF and determine if they are standard
   */
  private async analyzeFonts(pdfPath: string): Promise<string> {
    try {
      const pythonScript = path.join(process.cwd(), 'server', 'python-scripts', 'font_analyzer.py');
      const command = `python3 "${pythonScript}" "${pdfPath}"`;
      
      const { stdout, stderr } = await execAsync(command);
      
      if (stderr) {
        console.warn(`Font analyzer warning:`, stderr);
      }
      
      const result = JSON.parse(stdout.trim());
      
      if (result.success) {
        return result.fontStatus;
      } else {
        throw new Error(result.error || 'Failed to analyze fonts');
      }
    } catch (error) {
      console.error('Error analyzing fonts:', error);
      return 'ERROR';
    }
  }

  /**
   * Extract text content from resume file
   */
  private async extractResumeText(filePath: string): Promise<string> {
    try {
      if (!filePath || typeof filePath !== 'string') {
        throw new Error(`Invalid file path: ${filePath}`);
      }
      
      if (!fs.existsSync(filePath)) {
        throw new Error(`File does not exist: ${filePath}`);
      }
      
      const result = await parseResumeFile(filePath);
      return result.text || '';
    } catch (error) {
      console.error('Error extracting resume text:', error);
      return '';
    }
  }

  /**
   * Clear all ranking cache data
   */
  clearCache(): void {
    this.rankingCache.clear();
    console.log('Resume ranking cache cleared successfully');
  }
}

export const resumeRankingService = ResumeRankingService.getInstance();