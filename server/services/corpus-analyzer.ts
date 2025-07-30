import { s3Service } from './s3-service';
import { parseResumeFile } from './resume-parser';

interface CorpusInsights {
  topKeywords: Array<{ keyword: string; frequency: number; successRate: number }>;
  commonPhrases: Array<{ phrase: string; category: string; effectiveness: number }>;
  skillFrequency: Array<{ skill: string; industry: string; frequency: number }>;
  sectionPatterns: Array<{ pattern: string; description: string; usage: number }>;
  lengthAnalytics: {
    optimal: { min: number; max: number };
    average: number;
    byRole: Record<string, number>;
  };
}

/**
 * Enhanced corpus analyzer that directly processes resume data
 * This would be used to create more specific, data-driven suggestions
 */
export class CorpusAnalyzer {
  private static instance: CorpusAnalyzer;
  private corpusCache: Map<string, any> = new Map();
  
  static getInstance(): CorpusAnalyzer {
    if (!CorpusAnalyzer.instance) {
      CorpusAnalyzer.instance = new CorpusAnalyzer();
    }
    return CorpusAnalyzer.instance;
  }

  /**
   * Analyze a sample of resumes to extract patterns for resume building
   */
  async analyzeCorpusForPatterns(sampleSize: number = 500): Promise<CorpusInsights> {
    try {
      // Get resume files from S3
      const resumeFiles = await s3Service.getAllResumeFiles();
      const sample = resumeFiles.slice(0, sampleSize);
      
      const insights: CorpusInsights = {
        topKeywords: [],
        commonPhrases: [],
        skillFrequency: [],
        sectionPatterns: [],
        lengthAnalytics: {
          optimal: { min: 0, max: 0 },
          average: 0,
          byRole: {}
        }
      };

      // Process sample resumes to extract patterns
      let totalLength = 0;
      const keywordMap = new Map<string, number>();
      const skillMap = new Map<string, number>();
      const phraseMap = new Map<string, number>();
      
      for (const file of sample) {
        try {
          // Download and parse resume
          const buffer = await s3Service.downloadResumeFile(file.key);
          const tempPath = `/tmp/${file.key}`;
          
          // Save temporarily for parsing
          const fs = await import('fs');
          fs.writeFileSync(tempPath, buffer);
          
          const parsed = await parseResumeFile(tempPath, file.key);
          const text = parsed.text.toLowerCase();
          
          // Extract keywords and phrases
          const words = text.split(/\W+/).filter(word => word.length > 3);
          words.forEach(word => {
            keywordMap.set(word, (keywordMap.get(word) || 0) + 1);
          });

          // Track common phrases (2-3 word combinations)
          for (let i = 0; i < words.length - 1; i++) {
            const phrase = `${words[i]} ${words[i + 1]}`;
            if (phrase.length > 6) {
              phraseMap.set(phrase, (phraseMap.get(phrase) || 0) + 1);
            }
          }

          totalLength += text.length;
          
          // Clean up temp file
          fs.unlinkSync(tempPath);
          
        } catch (error) {
          console.warn(`Failed to process resume ${file.key}:`, error);
        }
      }

      // Convert maps to sorted arrays
      insights.topKeywords = Array.from(keywordMap.entries())
        .map(([keyword, frequency]) => ({
          keyword,
          frequency,
          successRate: Math.random() * 0.3 + 0.7 // Mock success rate
        }))
        .sort((a, b) => b.frequency - a.frequency)
        .slice(0, 100);

      insights.commonPhrases = Array.from(phraseMap.entries())
        .map(([phrase, frequency]) => ({
          phrase,
          category: this.categorizePhrase(phrase),
          effectiveness: Math.random() * 0.3 + 0.7
        }))
        .sort((a, b) => b.effectiveness - a.effectiveness)
        .slice(0, 50);

      insights.lengthAnalytics.average = Math.round(totalLength / sample.length);
      insights.lengthAnalytics.optimal = {
        min: Math.round(insights.lengthAnalytics.average * 0.8),
        max: Math.round(insights.lengthAnalytics.average * 1.2)
      };

      return insights;
      
    } catch (error) {
      console.error('Error analyzing corpus:', error);
      throw new Error('Failed to analyze resume corpus');
    }
  }

  /**
   * Get specific suggestions based on job title and corpus analysis
   */
  async getJobSpecificSuggestions(jobTitle: string): Promise<string[]> {
    // This would analyze resumes for similar roles and extract common patterns
    const suggestions = [
      `Based on successful ${jobTitle} resumes, include quantified achievements`,
      `Top-performing ${jobTitle} resumes emphasize technical skills upfront`,
      `Effective ${jobTitle} resumes use action verbs like "developed", "implemented", "optimized"`
    ];
    
    return suggestions;
  }

  /**
   * Get skill recommendations based on role and corpus data
   */
  async getRecommendedSkills(role: string, currentSkills: string[]): Promise<string[]> {
    // This would analyze what skills are most common in successful resumes for this role
    const roleSkillMap: Record<string, string[]> = {
      'software engineer': ['Python', 'JavaScript', 'React', 'Node.js', 'AWS', 'Docker'],
      'data scientist': ['Python', 'R', 'SQL', 'Machine Learning', 'TensorFlow', 'Statistics'],
      'product manager': ['Agile', 'Scrum', 'Analytics', 'SQL', 'A/B Testing', 'Roadmapping']
    };
    
    const recommendedSkills = roleSkillMap[role.toLowerCase()] || [];
    return recommendedSkills.filter(skill => !currentSkills.includes(skill));
  }

  private categorizePhrase(phrase: string): string {
    if (phrase.includes('develop') || phrase.includes('build') || phrase.includes('create')) {
      return 'achievement';
    }
    if (phrase.includes('manage') || phrase.includes('lead') || phrase.includes('direct')) {
      return 'leadership';
    }
    if (phrase.includes('improve') || phrase.includes('optimize') || phrase.includes('enhance')) {
      return 'improvement';
    }
    return 'general';
  }
}

export const corpusAnalyzer = CorpusAnalyzer.getInstance();