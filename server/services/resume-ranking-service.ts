import { s3Service } from './s3-service';
import { parseResumeFile } from './resume-parser';
import { analyzeResume } from './openai';
import * as fs from 'fs';
import * as path from 'path';

export interface RankedResume {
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
  analysisDate: Date;
  fileSize: number;
  extractedText: string;
  analysisMetrics: {
    keywordDensity: number;
    contentQuality: number;
    structureScore: number;
    achievementQuantification: number;
  };
}

export interface RankingBatch {
  id: string;
  totalProcessed: number;
  avgScore: number;
  topPerformers: RankedResume[];
  bottomPerformers: RankedResume[];
  completedAt: Date;
  processingTimeMs: number;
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
   * Rank a sample of resumes from S3
   */
  async rankResumesSample(sampleSize: number = 10): Promise<RankingBatch> {
    const startTime = Date.now();
    console.log(`Starting ranking analysis for ${sampleSize} resumes...`);
    
    try {
      // Get resume files from S3
      const allFiles = await s3Service.listResumeFiles('', 1000);
      console.log(`Found ${allFiles.length} total resumes in S3`);
      
      // Take random sample
      const shuffled = allFiles.sort(() => 0.5 - Math.random());
      const sample = shuffled.slice(0, sampleSize);
      console.log(`Processing sample of ${sample.length} resumes`);

      const rankedResumes: RankedResume[] = [];

      // Process each resume
      for (let i = 0; i < sample.length; i++) {
        const file = sample[i];
        console.log(`Processing resume ${i + 1}/${sample.length}: ${file.key}`);
        
        try {
          // Download and parse resume
          const buffer = await s3Service.downloadResumeFile(file.key);
          const tempPath = path.join(process.cwd(), 'uploads', `temp_${Date.now()}_${path.basename(file.key)}`);
          
          // Ensure uploads directory exists
          const uploadsDir = path.dirname(tempPath);
          if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
          }
          
          fs.writeFileSync(tempPath, buffer);
          
          // Parse resume content
          const parsed = await parseResumeFile(tempPath, file.key);
          
          // Analyze resume using existing logic
          const analysis = await analyzeResume(parsed.text);
          
          // Create ranked resume object
          const rankedResume: RankedResume = {
            id: `resume_${Date.now()}_${i}`,
            fileName: path.basename(file.key),
            s3Key: file.key,
            overallScore: analysis.overallScore,
            atsScore: analysis.atsScore,
            matchScore: analysis.matchScore,
            ranking: 0, // Will be set after sorting
            strengths: Array.isArray(analysis.strengths) ? analysis.strengths.map(s => typeof s === 'string' ? s : s.title || s.description) : [],
            weaknesses: Array.isArray(analysis.weaknesses) ? analysis.weaknesses.map(w => typeof w === 'string' ? w : w.title || w.description) : [],
            improvements: Array.isArray(analysis.improvements) ? analysis.improvements.map(i => typeof i === 'string' ? i : i.title || i.description) : [],
            analysisDate: new Date(),
            fileSize: file.size,
            extractedText: parsed.text.substring(0, 1000), // First 1000 chars for preview
            analysisMetrics: {
              keywordDensity: this.calculateKeywordDensity(parsed.text),
              contentQuality: this.assessContentQuality(parsed.text),
              structureScore: this.assessStructure(parsed.text),
              achievementQuantification: this.assessAchievementQuantification(parsed.text)
            }
          };

          rankedResumes.push(rankedResume);
          
          // Clean up temp file
          fs.unlinkSync(tempPath);
          
        } catch (error) {
          console.error(`Failed to process resume ${file.key}:`, error);
        }
      }

      // Sort by overall score and assign rankings
      rankedResumes.sort((a, b) => b.overallScore - a.overallScore);
      rankedResumes.forEach((resume, index) => {
        resume.ranking = index + 1;
      });

      // Calculate batch statistics
      const avgScore = rankedResumes.reduce((sum, r) => sum + r.overallScore, 0) / rankedResumes.length;
      const topPerformers = rankedResumes.slice(0, 3);
      const bottomPerformers = rankedResumes.slice(-3);

      const batch: RankingBatch = {
        id: `batch_${Date.now()}`,
        totalProcessed: rankedResumes.length,
        avgScore: Math.round(avgScore * 10) / 10,
        topPerformers,
        bottomPerformers,
        completedAt: new Date(),
        processingTimeMs: Date.now() - startTime
      };

      // Cache results
      this.rankingCache.set(batch.id, rankedResumes);
      
      console.log(`Ranking completed in ${batch.processingTimeMs}ms`);
      console.log(`Average score: ${batch.avgScore}`);
      console.log(`Top performer: ${topPerformers[0]?.fileName} (${topPerformers[0]?.overallScore})`);
      
      return batch;

    } catch (error) {
      console.error('Error in resume ranking:', error);
      throw new Error(`Failed to rank resumes: ${error}`);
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

  private calculateKeywordDensity(text: string): number {
    const commonKeywords = [
      'experience', 'management', 'development', 'leadership', 'technical',
      'project', 'team', 'strategy', 'analysis', 'implementation'
    ];
    
    const words = text.toLowerCase().split(/\W+/);
    const keywordCount = words.filter(word => commonKeywords.includes(word)).length;
    return Math.round((keywordCount / words.length) * 100 * 10) / 10;
  }

  private assessContentQuality(text: string): number {
    let score = 50; // Base score
    
    // Check for quantified achievements
    const numberRegex = /\d+%|\$[\d,]+|\d+\+/g;
    const quantifications = (text.match(numberRegex) || []).length;
    score += Math.min(quantifications * 5, 25);
    
    // Check for action verbs
    const actionVerbs = ['developed', 'implemented', 'managed', 'led', 'created', 'improved'];
    const actionVerbCount = actionVerbs.filter(verb => text.toLowerCase().includes(verb)).length;
    score += Math.min(actionVerbCount * 3, 15);
    
    // Penalize for excessive repetition
    const words = text.toLowerCase().split(/\W+/);
    const uniqueWords = new Set(words).size;
    const repetitionRatio = uniqueWords / words.length;
    if (repetitionRatio < 0.3) score -= 10;
    
    return Math.max(0, Math.min(100, score));
  }

  private assessStructure(text: string): number {
    let score = 0;
    
    // Check for common sections
    const sections = ['experience', 'education', 'skills', 'summary'];
    sections.forEach(section => {
      if (text.toLowerCase().includes(section)) score += 20;
    });
    
    // Check for proper formatting indicators
    if (text.includes('\n') || text.includes('•') || text.includes('-')) {
      score += 20;
    }
    
    return Math.min(100, score);
  }

  private assessAchievementQuantification(text: string): number {
    const quantificationPatterns = [
      /increased.*by \d+%/gi,
      /reduced.*by \d+%/gi,
      /saved \$[\d,]+/gi,
      /generated \$[\d,]+/gi,
      /managed.*\d+ people/gi,
      /\d+ years? of experience/gi
    ];
    
    let score = 0;
    quantificationPatterns.forEach(pattern => {
      const matches = (text.match(pattern) || []).length;
      score += matches * 10;
    });
    
    return Math.min(100, score);
  }
}

export const resumeRankingService = ResumeRankingService.getInstance();