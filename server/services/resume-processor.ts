import { db } from "../db";
import { resumeDatabase, resumeReferenceTemplates } from "@shared/schema";
import { analyzeResumeEnhanced, extractKeyStrengths } from "./enhanced-openai";
import { eq, desc, asc, and, sql } from "drizzle-orm";

interface CSVResumeRow {
  name: string;
  email: string;
  phone: string;
  address: string;
  salary: string;
  resume: string;
  position: string;
  stage: string;
  source: string;
  date: string;
}

export class ResumeProcessor {
  
  // Process CSV data and rank resumes
  async processCSVData(csvData: CSVResumeRow[]): Promise<void> {
    console.log(`Processing ${csvData.length} resumes...`);
    
    for (const row of csvData) {
      try {
        const processedResume = await this.processSingleResume(row);
        await db.insert(resumeDatabase).values(processedResume);
        console.log(`Processed: ${row.name || 'Unknown'} - ${row.position}`);
      } catch (error) {
        console.error(`Failed to process resume for ${row.name}:`, error);
      }
    }
    
    // After processing all resumes, create reference templates
    await this.generateReferenceTemplates();
  }
  
  // Process individual resume and calculate ranking
  private async processSingleResume(row: CSVResumeRow) {
    const salaryNumeric = this.parseSalary(row.salary);
    const qualityScore = await this.calculateQualityScore(row.resume);
    const positionLevel = this.determinePositionLevel(row.position, salaryNumeric);
    const keySkills = this.extractSkills(row.resume);
    const keywordDensity = this.calculateKeywordDensity(row.resume);
    
    // Calculate final rank score
    const rankScore = this.calculateRankScore({
      salaryNumeric,
      stage: row.stage,
      qualityScore,
      positionLevel,
      keywordDensity
    });
    
    return {
      id: `resume_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: row.name,
      email: row.email,
      phone: row.phone,
      address: row.address,
      salary: row.salary,
      resumeText: row.resume,
      position: row.position,
      stage: row.stage,
      source: row.source,
      date: row.date,
      salaryNumeric,
      qualityScore,
      rankScore,
      positionLevel,
      keySkills,
      keywordDensity
    };
  }
  
  // Parse salary string to numeric value
  private parseSalary(salaryStr: string): number {
    if (!salaryStr) return 0;
    
    // Remove common currency symbols and text
    const cleaned = salaryStr.replace(/[$,k]/gi, '').replace(/\D/g, '');
    const numeric = parseInt(cleaned) || 0;
    
    // Handle 'k' notation (e.g., "75k" = 75000)
    if (salaryStr.toLowerCase().includes('k')) {
      return numeric * 1000;
    }
    
    return numeric;
  }
  
  // Use AI to calculate resume quality score
  private async calculateQualityScore(resumeText: string): Promise<number> {
    try {
      // Simple quality indicators for now - could enhance with AI
      let score = 50; // Base score
      
      // Length check
      if (resumeText.length > 1000) score += 10;
      if (resumeText.length > 2000) score += 10;
      
      // Quantified achievements
      const hasNumbers = /\d+/.test(resumeText);
      if (hasNumbers) score += 15;
      
      // Professional keywords
      const professionalWords = ['achieved', 'led', 'managed', 'developed', 'increased', 'improved'];
      const wordCount = professionalWords.filter(word => 
        resumeText.toLowerCase().includes(word)
      ).length;
      score += Math.min(wordCount * 5, 20);
      
      return Math.min(score, 100);
    } catch (error) {
      console.error('Error calculating quality score:', error);
      return 50;
    }
  }
  
  // Determine position level from title and salary
  private determinePositionLevel(position: string, salary: number): string {
    const title = position?.toLowerCase() || '';
    
    if (title.includes('director') || title.includes('vp') || title.includes('chief') || salary > 150000) {
      return 'executive';
    }
    if (title.includes('senior') || title.includes('lead') || title.includes('principal') || salary > 100000) {
      return 'senior';
    }
    if (title.includes('junior') || title.includes('entry') || title.includes('intern') || salary < 60000) {
      return 'entry';
    }
    
    return 'mid';
  }
  
  // Extract key skills from resume text
  private extractSkills(resumeText: string): string[] {
    const commonSkills = [
      'javascript', 'python', 'java', 'react', 'node.js', 'sql', 'aws', 'docker',
      'project management', 'leadership', 'communication', 'data analysis',
      'marketing', 'sales', 'finance', 'accounting', 'design', 'research'
    ];
    
    return commonSkills.filter(skill => 
      resumeText.toLowerCase().includes(skill.toLowerCase())
    );
  }
  
  // Calculate keyword density score
  private calculateKeywordDensity(resumeText: string): number {
    const words = resumeText.split(/\s+/).length;
    const uniqueWords = new Set(resumeText.toLowerCase().split(/\s+/)).size;
    
    return Math.min(Math.round((uniqueWords / words) * 100), 100);
  }
  
  // Calculate final ranking score
  private calculateRankScore(factors: {
    salaryNumeric: number;
    stage: string;
    qualityScore: number;
    positionLevel: string;
    keywordDensity: number;
  }): number {
    const { salaryNumeric, stage, qualityScore, positionLevel, keywordDensity } = factors;
    
    // Salary percentile (0-35 points)
    const salaryScore = Math.min((salaryNumeric / 200000) * 35, 35);
    
    // Stage score (0-25 points)
    const stageScores: { [key: string]: number } = {
      'hired': 25,
      'final': 20,
      'advanced': 15,
      'interview': 10,
      'phone': 8,
      'rejected': 0
    };
    const stageScore = stageScores[stage?.toLowerCase()] || 5;
    
    // Quality score (0-25 points)
    const adjustedQualityScore = (qualityScore / 100) * 25;
    
    // Position level (0-15 points)
    const levelScores: { [key: string]: number } = {
      'executive': 15,
      'senior': 12,
      'mid': 8,
      'entry': 5
    };
    const levelScore = levelScores[positionLevel] || 5;
    
    const totalScore = salaryScore + stageScore + adjustedQualityScore + levelScore;
    return Math.min(Math.round(totalScore), 100);
  }
  
  // Generate reference templates by position
  async generateReferenceTemplates(): Promise<void> {
    console.log('Generating reference templates...');
    
    // Get unique positions
    const positions = await db
      .select({ position: resumeDatabase.position })
      .from(resumeDatabase)
      .groupBy(resumeDatabase.position);
    
    for (const { position } of positions) {
      if (!position) continue;
      
      try {
        await this.createTemplateForPosition(position);
      } catch (error) {
        console.error(`Failed to create template for ${position}:`, error);
      }
    }
  }
  
  // Create reference template for specific position
  private async createTemplateForPosition(position: string): Promise<void> {
    // Get top 10 resumes for this position
    const topResumes = await db
      .select()
      .from(resumeDatabase)
      .where(eq(resumeDatabase.position, position))
      .orderBy(desc(resumeDatabase.rankScore))
      .limit(10);
    
    if (topResumes.length === 0) return;
    
    // Calculate average salary
    const validSalaries = topResumes
      .filter(r => r.salaryNumeric && r.salaryNumeric > 0)
      .map(r => r.salaryNumeric!);
    
    const averageSalary = validSalaries.length > 0
      ? Math.round(validSalaries.reduce((a, b) => a + b, 0) / validSalaries.length)
      : 0;
    
    // Extract common keywords
    const allSkills = topResumes.flatMap(r => r.keySkills || []);
    const skillCounts: { [key: string]: number } = {};
    allSkills.forEach(skill => {
      skillCounts[skill] = (skillCounts[skill] || 0) + 1;
    });
    
    const commonKeywords = Object.entries(skillCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 15)
      .map(([skill]) => skill);
    
    // Identify success patterns
    const successPatterns = this.identifySuccessPatterns(topResumes);
    
    // Determine position level
    const positionLevel = topResumes[0]?.positionLevel || 'mid';
    
    // Create salary range
    const minSalary = Math.min(...validSalaries);
    const maxSalary = Math.max(...validSalaries);
    const salaryRange = validSalaries.length > 0 
      ? `$${minSalary.toLocaleString()} - $${maxSalary.toLocaleString()}`
      : 'No data';
    
    // Insert or update template
    await db.insert(resumeReferenceTemplates).values({
      id: `template_${position.replace(/\s+/g, '_').toLowerCase()}`,
      position,
      positionLevel,
      averageSalary,
      topResumes: topResumes.slice(0, 5).map(r => r.id),
      commonKeywords,
      successPatterns,
      salaryRange
    }).onConflictDoUpdate({
      target: resumeReferenceTemplates.id,
      set: {
        averageSalary,
        topResumes: topResumes.slice(0, 5).map(r => r.id),
        commonKeywords,
        successPatterns,
        salaryRange,
        updatedAt: new Date()
      }
    });
    
    console.log(`Created template for ${position} (${topResumes.length} resumes)`);
  }
  
  // Identify success patterns from top resumes
  private identifySuccessPatterns(topResumes: any[]): string[] {
    const patterns: string[] = [];
    
    // Pattern 1: High achievement quantification
    const quantifiedCount = topResumes.filter(r => 
      /\d+%|\$\d+|\d+x|increased|improved|reduced/.test(r.resumeText)
    ).length;
    
    if (quantifiedCount > topResumes.length * 0.7) {
      patterns.push('Quantified achievements with specific metrics');
    }
    
    // Pattern 2: Leadership indicators
    const leadershipCount = topResumes.filter(r =>
      /led|managed|directed|supervised|coordinated/.test(r.resumeText.toLowerCase())
    ).length;
    
    if (leadershipCount > topResumes.length * 0.5) {
      patterns.push('Strong leadership and management experience');
    }
    
    // Pattern 3: Technical depth
    const techCount = topResumes.filter(r => 
      r.keySkills && r.keySkills.length > 5
    ).length;
    
    if (techCount > topResumes.length * 0.6) {
      patterns.push('Comprehensive technical skill sets');
    }
    
    return patterns;
  }
  
  // Get reference data for analysis enhancement
  async getReferenceData(targetPosition: string, targetSalary?: number) {
    // Find similar positions
    const template = await db
      .select()
      .from(resumeReferenceTemplates)
      .where(eq(resumeReferenceTemplates.position, targetPosition))
      .limit(1);
    
    if (template.length === 0) {
      return null;
    }
    
    const { topResumes, commonKeywords, successPatterns, averageSalary } = template[0];
    
    // Get actual resume examples
    const resumeExamples = await db
      .select()
      .from(resumeDatabase)
      .where(sql`${resumeDatabase.id} = ANY(${topResumes})`)
      .orderBy(desc(resumeDatabase.rankScore))
      .limit(3);
    
    return {
      averageSalary,
      topKeywords: commonKeywords || [],
      successfulPatterns: successPatterns || [],
      examples: resumeExamples.map(r => ({
        position: r.position,
        salary: r.salaryNumeric,
        stage: r.stage,
        keyStrengths: extractKeyStrengths(r.resumeText),
        successFactors: successPatterns || []
      }))
    };
  }
}

export const resumeProcessor = new ResumeProcessor();