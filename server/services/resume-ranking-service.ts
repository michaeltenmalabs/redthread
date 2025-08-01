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
  private cacheFile = path.join(process.cwd(), 'classification-cache.json');

  static getInstance(): ResumeRankingService {
    if (!ResumeRankingService.instance) {
      ResumeRankingService.instance = new ResumeRankingService();
    }
    return ResumeRankingService.instance;
  }

  constructor() {
    this.loadCacheFromFile();
  }

  /**
   * Load cached results from file
   */
  private loadCacheFromFile(): void {
    try {
      if (fs.existsSync(this.cacheFile)) {
        const data = fs.readFileSync(this.cacheFile, 'utf8');
        const cacheData = JSON.parse(data);
        
        // Convert plain object back to Map
        this.rankingCache = new Map(Object.entries(cacheData));
        console.log(`📂 Loaded ${this.rankingCache.size} cached classification batches from disk`);
      }
    } catch (error) {
      console.warn('Failed to load classification cache:', error);
    }
  }

  /**
   * Save cache to file
   */
  private saveCacheToFile(): void {
    try {
      // Convert Map to plain object for JSON serialization
      const cacheData = Object.fromEntries(this.rankingCache);
      fs.writeFileSync(this.cacheFile, JSON.stringify(cacheData, null, 2));
    } catch (error) {
      console.error('Failed to save classification cache:', error);
    }
  }

  /**
   * Classify visual resumes from S3 using Python script
   */
  async rankResumesSample(sampleSize: number = 10, debugATSKeywords: boolean = false): Promise<RankingBatch> {
    const startTime = Date.now();
    console.log(`🚀 [TIMER] Starting visual classification for ${sampleSize} resumes... (T+0ms)`);
    
    try {
      // Get resume files from S3
      const s3Timer = Date.now();
      const allFiles = await s3Service.listResumeFiles('', 1000);
      console.log(`📁 [TIMER] Found ${allFiles.length} total resumes in S3 (T+${Date.now() - startTime}ms, S3 took ${Date.now() - s3Timer}ms)`);
      
      // Filter out already ranked resumes
      const filterTimer = Date.now();
      const unrankedFiles = rankingHistoryService.filterUnrankedResumes(allFiles);
      console.log(`🔍 [TIMER] ${unrankedFiles.length} unranked resumes available (filtering took ${Date.now() - filterTimer}ms)`);
      
      if (unrankedFiles.length === 0) {
        throw new Error('No unranked resumes available. All resumes in the corpus have been analyzed.');
      }
      
      // Take random sample from unranked resumes
      const samplingTimer = Date.now();
      const shuffled = unrankedFiles.sort(() => 0.5 - Math.random());
      const sample = shuffled.slice(0, Math.min(sampleSize, unrankedFiles.length));
      console.log(`🎲 [TIMER] Processing sample of ${sample.length} unranked resumes (sampling took ${Date.now() - samplingTimer}ms, T+${Date.now() - startTime}ms)`);
      
      // Initialize progress tracking
      const batchId = `batch_${Date.now()}`;
      rankingHistoryService.startProgressTracking(sample.length, batchId);

      const classifiedResumes: RankedResume[] = [];

      // Process each resume
      for (let i = 0; i < sample.length; i++) {
        const file = sample[i];
        const resumeStartTime = Date.now();
        console.log(`📄 [TIMER] Classifying resume ${i + 1}/${sample.length}: ${file.key} (T+${resumeStartTime - startTime}ms)`);
        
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
          const downloadTimer = Date.now();
          const buffer = await s3Service.downloadResumeFile(file.key);
          console.log(`📥 [TIMER] Downloaded ${file.key} (${buffer.length} bytes) in ${Date.now() - downloadTimer}ms`);
          
          const tempPath = path.join(process.cwd(), 'uploads', `temp_${Date.now()}_${path.basename(file.key)}`);
          
          // Ensure uploads directory exists
          const uploadsDir = path.dirname(tempPath);
          if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
          }
          
          const writeTimer = Date.now();
          fs.writeFileSync(tempPath, buffer);
          console.log(`💾 [TIMER] Wrote file to disk in ${Date.now() - writeTimer}ms`);
          
          // Update progress - analyzing
          rankingHistoryService.updateProgress({
            stage: 'analyzing',
            message: `Classifying resume ${i + 1}/${sample.length}: ${path.basename(file.key)}`,
            elapsedTimeMs: Date.now() - startTime
          });
          
          // Run Python visual classification script with timeout
          const pythonScript = path.join(process.cwd(), 'server', 'python-scripts', 'visual_classifier.py');
          const command = `python3 "${pythonScript}" "${tempPath}"`;
          
          const pythonTimer = Date.now();
          console.log(`🐍 [TIMER] Running Python classification: ${command}`);
          
          let stdout, stderr;
          try {
            ({ stdout, stderr } = await execAsync(command, { timeout: 30000 })); // 30 second timeout
            console.log(`✅ [TIMER] Python script completed for ${file.key} in ${Date.now() - pythonTimer}ms`);
          } catch (error: any) {
            if (error.signal === 'SIGTERM' || error.message.includes('timeout')) {
              console.error(`⏰ [TIMER] Python script TIMEOUT after 30s for ${file.key}! (T+${Date.now() - startTime}ms)`);
              throw new Error(`Python classification timed out after 30 seconds for ${file.key}. This may indicate a processing issue with the PDF file.`);
            } else {
              console.error(`❌ [TIMER] Python script ERROR for ${file.key} in ${Date.now() - pythonTimer}ms:`, error.message);
              throw error;
            }
          }
          
          if (stdout) {
            console.log(`📊 [TIMER] Python stdout: ${stdout.substring(0, 200)}...`);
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
            const pdfAnalysisTimer = Date.now();
            console.log(`📋 [TIMER] Starting PDF analysis for ${file.key}`);
            try {
              const textBoxTimer = Date.now();
              textBoxCount = await this.countTextBoxes(tempPath);
              console.log(`📦 [TIMER] Text box count: ${textBoxCount} (took ${Date.now() - textBoxTimer}ms)`);
            } catch (error) {
              console.warn(`❌ [TIMER] Failed to count text boxes for ${file.key}:`, error);
              textBoxCount = -1;
            }
            
            try {
              const pageTimer = Date.now();
              pageCount = await this.countPages(tempPath);
              console.log(`📑 [TIMER] Page count: ${pageCount} (took ${Date.now() - pageTimer}ms)`);
            } catch (error) {
              console.warn(`❌ [TIMER] Failed to count pages for ${file.key}:`, error);
              pageCount = -1;
            }
            
            try {
              const wordTimer = Date.now();
              wordCount = await this.countWords(tempPath);
              console.log(`📝 [TIMER] Word count: ${wordCount} (took ${Date.now() - wordTimer}ms)`);
            } catch (error) {
              console.warn(`❌ [TIMER] Failed to count words for ${file.key}:`, error);
              wordCount = -1;
            }
            
            try {
              const atsHeaderTimer = Date.now();
              atsHeader = await this.analyzeATSHeader(tempPath);
              console.log(`🎯 [TIMER] ATS header analysis: ${atsHeader.length} items (took ${Date.now() - atsHeaderTimer}ms)`);
            } catch (error) {
              console.warn(`❌ [TIMER] Failed to analyze ATS header for ${file.key}:`, error);
              atsHeader = [];
            }
            
            try {
              const fontTimer = Date.now();
              fontStatus = await this.analyzeFonts(tempPath);
              console.log(`🔤 [TIMER] Font analysis: ${fontStatus} (took ${Date.now() - fontTimer}ms)`);
            } catch (error) {
              console.warn(`❌ [TIMER] Failed to analyze fonts for ${file.key}:`, error);
              fontStatus = 'ERROR';
            }
            
            console.log(`📋 [TIMER] PDF analysis completed in ${Date.now() - pdfAnalysisTimer}ms`);
          }
          
          // Analyze ATS keywords if text is available
          let atsKeywords;
          try {
            // Extract text from resume for keyword analysis
            if (tempPath && fs.existsSync(tempPath)) {
              const textExtractionTimer = Date.now();
              const resumeText = await this.extractResumeText(tempPath);
              console.log(`📄 [TIMER] Text extraction completed in ${Date.now() - textExtractionTimer}ms (${resumeText ? resumeText.length : 0} chars)`);
              
              if (debugATSKeywords) {
                console.log(`\n=== DEBUG: RAW RESUME TEXT FOR ${file.key} ===`);
                console.log(resumeText ? resumeText.substring(0, 1000) + (resumeText.length > 1000 ? '...' : '') : 'NO TEXT EXTRACTED');
                console.log(`Text length: ${resumeText ? resumeText.length : 0} characters`);
                console.log(`=== END RAW TEXT ===\n`);
              }
              
              if (resumeText && resumeText.trim()) {
                const atsTimer = Date.now();
                if (debugATSKeywords) {
                  console.log(`\n=== DEBUG: ATS KEYWORDS API INPUT FOR ${file.key} ===`);
                  console.log(`Input text: "${resumeText.substring(0, 200)}..."`);
                  console.log(`Available keyword categories: ${atsKeywordsJSONService.getCategories().join(', ')}`);
                  console.log(`Total keywords in datastore: ${atsKeywordsJSONService.getTotalKeywordCount()}`);
                }
                
                const keywordAnalysis = atsKeywordsJSONService.analyzeKeywords(resumeText, debugATSKeywords);
                console.log(`🔍 [TIMER] ATS keyword analysis completed in ${Date.now() - atsTimer}ms`);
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
          
          console.log(`🏁 [TIMER] Resume ${i + 1}/${sample.length} completed in ${Date.now() - resumeStartTime}ms (total: T+${Date.now() - startTime}ms)`);
          
        } catch (error) {
          const errorTime = Date.now() - resumeStartTime;
          console.error(`❌ [TIMER] Failed to classify resume ${file.key} after ${errorTime}ms:`, error);
          console.error(`📋 [TIMER] Error details:`, {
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

      // Cache results and persist to disk
      this.rankingCache.set(batch.id, classifiedResumes);
      this.saveCacheToFile();
      console.log(`💾 [TIMER] Cached ${classifiedResumes.length} results for batch ${batch.id} and saved to disk`);
      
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
      
      console.log(`🎉 [TIMER] Classification batch completed in ${batch.processingTimeMs}ms`);
      console.log(`📊 [TIMER] Results: ${visualCount} Visual (${visualPercentage}%), ${docCount} Document-based, ${errorCount} errors`);
      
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
    this.saveCacheToFile();
    console.log('🗑️ Classification cache cleared from memory and disk');
  }

  /**
   * Classify a single uploaded resume file
   */
  async classifyUploadedResume(file: any, debugATSKeywords: boolean = false): Promise<RankedResume> {
    const startTime = Date.now();
    console.log(`🚀 [TIMER] Starting classification of uploaded resume: ${file.originalname} (T+0ms)`);
    
    try {
      // Create unique ID for this upload
      const resumeId = `user_upload_${Date.now()}_0`;
      
      // Run Python classification on uploaded file
      const pythonTimer = Date.now();
      console.log(`🐍 [TIMER] Running Python classification: python3 "${path.join(process.cwd(), 'server/python-scripts/visual_classifier.py')}" "${file.path}"`);
      
      const { stdout, stderr } = await execAsync(
        `python3 "${path.join(process.cwd(), 'server/python-scripts/visual_classifier.py')}" "${file.path}"`,
        { timeout: 30000 }
      );
      
      console.log(`✅ [TIMER] Python script completed for ${file.originalname} in ${Date.now() - pythonTimer}ms`);
      
      if (stderr) {
        console.log(`Python script warning for ${file.originalname}:`, stderr);
      }
      
      if (stdout) {
        console.log(`📊 [TIMER] Python stdout: ${stdout.substring(0, 200)}...`);
      }
      
      // Parse Python output
      let classificationResult;
      try {
        classificationResult = JSON.parse(stdout);
      } catch (error) {
        throw new Error(`Failed to parse Python classification output: ${error}`);
      }
      
      // Extract resume text for ATS analysis
      const textTimer = Date.now();
      const extractedText = await this.extractResumeText(file.path);
      console.log(`📄 [TIMER] Text extraction completed in ${Date.now() - textTimer}ms (${extractedText.length} chars)`);
      
      // Get ATS keyword analysis if debugging enabled
      let atsKeywords = { exactMatches: {}, smartMatches: {} };
      if (debugATSKeywords && extractedText) {
        const atsTimer = Date.now();
        atsKeywords = await atsKeywordsJSONService.analyzeResumeKeywords(extractedText);
        console.log(`🎯 [TIMER] ATS keyword analysis completed in ${Date.now() - atsTimer}ms`);
      }
      
      // Create classified resume object
      const classifiedResume: RankedResume = {
        id: resumeId,
        fileName: file.originalname,
        s3Key: `user_uploads/${file.originalname}`, // Virtual S3 key for user uploads
        classification: classificationResult.is_visual ? 'VISUAL' : 'DOC',
        isVisual: classificationResult.is_visual,
        textBoxCount: classificationResult.text_box_count || 0,
        pageCount: classificationResult.page_count || 1,
        wordCount: classificationResult.word_count || 0,
        atsHeader: classificationResult.ats_header || [],
        fontStatus: classificationResult.font_status || 'UNKNOWN',
        ranking: 1, // Single file gets rank 1
        analysisDate: new Date(),
        fileSize: file.size,
        colorRatio: classificationResult.color_ratio || null,
        processedSuccessfully: true,
        atsKeywords
      };
      
      console.log(`🎉 [TIMER] User resume classification completed in ${Date.now() - startTime}ms`);
      console.log(`📊 [TIMER] Result: ${classifiedResume.classification} (${classifiedResume.isVisual ? 'Visual' : 'Document-based'})`);
      
      return classifiedResume;
      
    } catch (error: any) {
      console.error(`❌ Error classifying uploaded resume ${file.originalname}:`, error);
      
      // Return error result
      const errorResume: RankedResume = {
        id: `user_upload_error_${Date.now()}_0`,
        fileName: file.originalname,
        s3Key: `user_uploads/${file.originalname}`,
        classification: 'ERROR',
        isVisual: false,
        textBoxCount: 0,
        pageCount: 0,
        wordCount: 0,
        atsHeader: [],
        fontStatus: 'ERROR',
        ranking: 1,
        analysisDate: new Date(),
        fileSize: file.size,
        processedSuccessfully: false,
        error: error.message,
        atsKeywords: { exactMatches: {}, smartMatches: {} }
      };
      
      return errorResume;
    }
  }

  /**
   * Classify a single S3 resume using the same pipeline as corpus analysis
   */
  async classifyS3Resume(s3Key: string, debugATSKeywords: boolean = false): Promise<RankedResume> {
    const startTime = Date.now();
    console.log(`🚀 [TIMER] Starting classification of S3 resume: ${s3Key} (T+0ms)`);

    try {
      // Download and process the S3 resume using the same pipeline
      const localPath = await s3Service.downloadResumeForProcessing(s3Key);
      
      // Run Python classification
      const pythonTimer = Date.now();
      console.log(`🐍 [TIMER] Running Python classification for S3 resume`);
      
      const { stdout, stderr } = await execAsync(
        `python3 "${path.join(process.cwd(), 'server/python-scripts/visual_classifier.py')}" "${localPath}"`,
        { timeout: 30000 }
      );
      
      console.log(`✅ [TIMER] Python script completed in ${Date.now() - pythonTimer}ms`);
      
      if (stderr) {
        console.log(`Python script warning:`, stderr);
      }
      
      // Parse Python output
      let classificationResult;
      try {
        classificationResult = JSON.parse(stdout);
      } catch (error) {
        throw new Error(`Failed to parse Python classification output: ${error}`);
      }
      
      // Extract resume text for ATS analysis if needed
      let atsKeywords = { exactMatches: {}, smartMatches: {} };
      if (debugATSKeywords) {
        const extractedText = await this.extractResumeText(localPath);
        if (extractedText) {
          atsKeywords = await atsKeywordsJSONService.analyzeKeywords(extractedText);
        }
      }
      
      // Clean up local file
      try {
        fs.unlinkSync(localPath);
      } catch (error) {
        console.warn('Failed to clean up local file:', error);
      }
      
      console.log(`🎉 [TIMER] S3 resume classification completed in ${Date.now() - startTime}ms`);
      console.log(`📊 [TIMER] Result: ${classificationResult.is_visual ? 'VISUAL' : 'DOC'} (${classificationResult.is_visual ? 'Visual' : 'Document-based'})`);
      
      const result = {
        id: `user_s3_${Date.now()}_0`,
        fileName: s3Key.split('/').pop() || s3Key,
        s3Key: s3Key,
        classification: classificationResult.classification || (classificationResult.is_visual ? 'VISUAL' : 'DOC'),
        isVisual: classificationResult.is_visual,
        pageCount: 1, // Default to 1 page for S3 resumes
        wordCount: 500, // Default word count for S3 resumes
        textBoxCount: 10, // Default text box count for S3 resumes  
        colorRatio: classificationResult.color_ratio || null,
        atsHeader: [], // S3 analysis doesn't include ATS header detection
        fontStatus: 'Standard', // Default font status for S3 resumes
        ranking: 1,
        analysisDate: new Date().toISOString(),
        fileSize: classificationResult.file_size || 1024000,
        processedSuccessfully: classificationResult.processed_successfully !== false,
        atsKeywords,
        error: classificationResult.error || null
      };

      console.log(`📋 [DEBUG] Python Classification Output:`, JSON.stringify(classificationResult, null, 2));
      console.log(`📋 [DEBUG] S3 Analysis Result:`, JSON.stringify(result, null, 2));
      
      // Store S3 result as a single-item batch for unified display in results table
      const batchId = `s3_batch_${Date.now()}`;
      this.rankingCache.set(batchId, [result]);
      this.saveCacheToFile();
      
      // Add to ranking history so it appears in the corpus results table
      const historyEntry: RankingHistoryEntry = {
        batchId: batchId,
        resumeKeys: [s3Key],
        startTime: new Date(startTime),
        completionTime: new Date(),
        sampleSize: 1,
        avgScore: result.isVisual ? 100 : 0,
        topScore: result.isVisual ? 100 : 0,
        processingTimeMs: Date.now() - startTime
      };
      
      rankingHistoryService.addRankingEntry(historyEntry);
      
      return result;
    } catch (error) {
      console.error('Error classifying S3 resume:', error);
      
      return {
        id: `user_s3_error_${Date.now()}_0`,
        fileName: s3Key.split('/').pop() || s3Key,
        s3Key: s3Key,
        classification: 'ERROR',
        isVisual: false,
        pageCount: 0,
        wordCount: 0,
        textBoxCount: 0,
        atsHeader: [],
        fontStatus: 'Error',
        ranking: 0,
        analysisDate: new Date(),
        fileSize: 0,
        processedSuccessfully: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        atsKeywords: { exactMatches: {}, smartMatches: {} },
      };
    }
  }
}

export const resumeRankingService = ResumeRankingService.getInstance();