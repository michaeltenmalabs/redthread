import { db } from '../db';
import { atsKeywords } from '../../shared/schema';
import { migrateATSKeywordsToDatabase } from './ats-keywords-migration';

export interface KeywordAnalysisResult {
  exactMatches: Record<string, number>;
  smartMatches: Record<string, number>;
  detailedMatches: {
    exactMatches: Record<string, string[]>;
    smartMatches: Record<string, string[]>;
  };
  totalExactMatches: number;
  totalSmartMatches: number;
}

export class ATSKeywordsService {
  private keywords: Map<string, string[]> = new Map();
  private isLoaded = false;
  
  constructor() {
    this.initializeKeywords();
  }
  
  private async initializeKeywords() {
    try {
      // Run migration if needed
      await migrateATSKeywordsToDatabase();
      
      // Load keywords from database
      await this.loadKeywordsFromDatabase();
      
    } catch (error) {
      console.error('Error initializing ATS keywords:', error);
      throw new Error('Failed to initialize ATS keywords database');
    }
  }
  
  private async loadKeywordsFromDatabase() {
    try {
      console.log('Loading ATS keywords from database...');
      
      const records = await db.select().from(atsKeywords);
      
      // Initialize categories
      const categories = ['Technology Skills', 'Skills', 'Knowledge', 'Abilities'];
      
      categories.forEach(category => {
        this.keywords.set(category, []);
      });
      
      // Process each record and group by category
      records.forEach((record: any) => {
        if (record.keyword && record.category && record.keyword.trim()) {
          const keywordArray = this.keywords.get(record.category) || [];
          keywordArray.push(record.keyword.trim());
          this.keywords.set(record.category, keywordArray);
        }
      });
      
      this.isLoaded = true;
      
      console.log('ATS Keywords loaded successfully from database:');
      categories.forEach(category => {
        const count = this.keywords.get(category)?.length || 0;
        console.log(`- ${category}: ${count} keywords`);
      });
      
    } catch (error) {
      console.error('Error loading ATS keywords from database:', error);
      throw new Error('Failed to load ATS keywords from database');
    }
  }
  
  private async ensureLoaded() {
    if (!this.isLoaded) {
      await this.loadKeywordsFromDatabase();
    }
  }
  
  async analyzeResume(resumeText: string): Promise<KeywordAnalysisResult> {
    await this.ensureLoaded();
    const result: KeywordAnalysisResult = {
      exactMatches: {},
      smartMatches: {},
      detailedMatches: {
        exactMatches: {},
        smartMatches: {},
      },
      totalExactMatches: 0,
      totalSmartMatches: 0,
    };
    
    // Normalize resume text for analysis
    const normalizedResume = resumeText.toLowerCase();
    
    // Analyze each category
    for (const [category, keywords] of Array.from(this.keywords.entries())) {
      result.exactMatches[category] = 0;
      result.smartMatches[category] = 0;
      result.detailedMatches.exactMatches[category] = [];
      result.detailedMatches.smartMatches[category] = [];
      
      keywords.forEach((keyword: string) => {
        const normalizedKeyword = keyword.toLowerCase();
        
        // EXACT MATCH: Check if keyword appears exactly in the resume
        if (this.hasExactMatch(normalizedResume, normalizedKeyword)) {
          result.exactMatches[category]++;
          result.detailedMatches.exactMatches[category].push(keyword);
        }
        
        // SMART MATCH: Check for variations, synonyms, abbreviations
        else if (this.hasSmartMatch(normalizedResume, normalizedKeyword)) {
          result.smartMatches[category]++;
          result.detailedMatches.smartMatches[category].push(keyword);
        }
      });
    }
    
    // Calculate totals
    result.totalExactMatches = Object.values(result.exactMatches).reduce((sum, count) => sum + count, 0);
    result.totalSmartMatches = Object.values(result.smartMatches).reduce((sum, count) => sum + count, 0);
    
    return result;
  }
  
  private hasExactMatch(resumeText: string, keyword: string): boolean {
    // Create word boundaries to ensure exact word matching
    const regex = new RegExp(`\\b${this.escapeRegExp(keyword)}\\b`, 'i');
    return regex.test(resumeText);
  }
  
  private hasSmartMatch(resumeText: string, keyword: string): boolean {
    // Smart matching includes:
    // 1. Partial matches for compound terms
    // 2. Common abbreviations
    // 3. Technology variations
    
    // Handle compound keywords (e.g., "Microsoft Excel" -> check for "Excel")
    if (keyword.includes(' ')) {
      const words = keyword.split(' ');
      const significantWords = words.filter(word => 
        word.length > 2 && 
        !['and', 'the', 'for', 'of', 'in', 'software', 'system'].includes(word)
      );
      
      if (significantWords.some(word => this.hasExactMatch(resumeText, word))) {
        return true;
      }
    }
    
    // Common abbreviations and variations
    const smartVariations = this.getSmartVariations(keyword);
    return smartVariations.some(variation => this.hasExactMatch(resumeText, variation));
  }
  
  private getSmartVariations(keyword: string): string[] {
    const variations: string[] = [];
    const lower = keyword.toLowerCase();
    
    // Technology abbreviations
    const techAbbreviations: Record<string, string[]> = {
      'javascript': ['js'],
      'typescript': ['ts'],
      'python': ['py'],
      'microsoft': ['ms'],
      'adobe': ['adobe'],
      'structured query language': ['sql'],
      'hypertext markup language': ['html'],
      'cascading style sheets': ['css'],
      'amazon web services': ['aws'],
      'application programming interface': ['api'],
      'user interface': ['ui'],
      'user experience': ['ux'],
      'machine learning': ['ml'],
      'artificial intelligence': ['ai'],
      'customer relationship management': ['crm'],
      'enterprise resource planning': ['erp'],
      'human resources': ['hr'],
      'quality assurance': ['qa'],
      'search engine optimization': ['seo'],
    };
    
    // Check for abbreviations
    for (const [full, abbrevs] of Object.entries(techAbbreviations)) {
      if (lower.includes(full)) {
        variations.push(...abbrevs);
      }
      if (abbrevs.includes(lower)) {
        variations.push(full);
      }
    }
    
    // Common software variations
    if (lower.includes('microsoft') && lower.includes('office')) {
      variations.push('ms office', 'office suite');
    }
    
    if (lower.includes('adobe') && lower.includes('creative')) {
      variations.push('creative suite', 'creative cloud');
    }
    
    // Programming language variations
    if (lower.includes('c++')) {
      variations.push('cpp', 'c plus plus');
    }
    
    if (lower.includes('c#')) {
      variations.push('csharp', 'c sharp');
    }
    
    return variations;
  }
  
  private escapeRegExp(string: string): string {
    // Escape special regex characters
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  
  getKeywordsByCategory(category: string): string[] {
    return this.keywords.get(category) || [];
  }
  
  getAllCategories(): string[] {
    return Array.from(this.keywords.keys());
  }
  
  getTotalKeywords(): number {
    return Array.from(this.keywords.values()).reduce((total, keywords) => total + keywords.length, 0);
  }
}

// Singleton instance
export const atsKeywordsService = new ATSKeywordsService();