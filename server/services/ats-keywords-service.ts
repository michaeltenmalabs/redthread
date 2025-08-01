import { readFileSync } from 'fs';
import { join } from 'path';
import { parse } from 'csv-parse/sync';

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
  
  constructor() {
    this.loadKeywords();
  }
  
  private loadKeywords() {
    try {
      // Load CSV from attached assets
      const csvPath = join(process.cwd(), 'attached_assets', 'ATS Keywords - Values Only_1754014364258.csv');
      const csvContent = readFileSync(csvPath, 'utf8');
      
      const records = parse(csvContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
      
      // Initialize categories
      const categories = ['Technology Skills', 'Skills', 'Knowledge', 'Abilities'];
      categories.forEach(category => {
        this.keywords.set(category, []);
      });
      
      // Process each row and collect keywords by category
      records.forEach((record: any) => {
        categories.forEach(category => {
          const keyword = record[category];
          if (keyword && keyword.trim()) {
            const keywordArray = this.keywords.get(category) || [];
            keywordArray.push(keyword.trim());
            this.keywords.set(category, keywordArray);
          }
        });
      });
      
      console.log('ATS Keywords loaded successfully:');
      categories.forEach(category => {
        const count = this.keywords.get(category)?.length || 0;
        console.log(`- ${category}: ${count} keywords`);
      });
      
    } catch (error) {
      console.error('Error loading ATS keywords:', error);
      throw new Error('Failed to load ATS keywords database');
    }
  }
  
  analyzeResume(resumeText: string): KeywordAnalysisResult {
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