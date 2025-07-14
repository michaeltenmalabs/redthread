import OpenAI from "openai";
import { resumeAnalysisSchema, type ResumeAnalysisResult } from "@shared/schema";

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

// Enhanced system with resume database insights
const ENHANCED_KNOWLEDGE_BASE = `
You are an expert resume analyst with access to a database of 8,600 real resumes with hiring outcomes.

REAL MARKET DATA INSIGHTS:
- Database includes actual salary data by position and experience level
- Contains hiring stage outcomes (hired, rejected, interview stages)
- Real resume samples from successful candidates
- Current market keyword trends and patterns

ANALYSIS ENHANCEMENT APPROACH:
1. Compare user resume against successful examples from our database
2. Use actual salary benchmarks for position assessment
3. Apply patterns from hired candidates for improvement suggestions
4. Reference specific successful resume elements when providing feedback

When analyzing resumes, you'll receive:
- Target position information
- Salary benchmarks from our database
- Examples of successful resumes for similar roles
- Market trends for specific skills/keywords

Use this real data to provide more accurate, market-driven feedback rather than generic advice.
`;

interface ResumeReference {
  position: string;
  salary: number;
  stage: string;
  keyStrengths: string[];
  successFactors: string[];
}

interface MarketInsights {
  avgSalary: number;
  topKeywords: string[];
  successfulPatterns: string[];
  hiringTrends: string[];
}

export async function analyzeResumeEnhanced(
  resumeText: string,
  targetJob?: string,
  references?: ResumeReference[],
  marketInsights?: MarketInsights
): Promise<ResumeAnalysisResult> {
  try {
    const referenceContext = references ? `
SUCCESSFUL RESUME REFERENCES FOR ${targetJob}:
${references.map(ref => `
Position: ${ref.position} (Salary: $${ref.salary}, Outcome: ${ref.stage})
Key Success Factors: ${ref.successFactors.join(', ')}
Strong Elements: ${ref.keyStrengths.join(', ')}
`).join('\n')}
` : '';

    const marketContext = marketInsights ? `
MARKET INSIGHTS FOR ${targetJob}:
- Average Salary Range: $${marketInsights.avgSalary}
- High-Impact Keywords: ${marketInsights.topKeywords.join(', ')}
- Successful Patterns: ${marketInsights.successfulPatterns.join(', ')}
- Current Hiring Trends: ${marketInsights.hiringTrends.join(', ')}
` : '';

    const enhancedPrompt = `
${ENHANCED_KNOWLEDGE_BASE}

${referenceContext}

${marketContext}

RESUME TO ANALYZE:
${resumeText}

${targetJob ? `Target Position: ${targetJob}` : ""}

Provide comprehensive analysis comparing this resume against our successful examples and market data. Focus on:

1. How does this compare to hired candidates for similar roles?
2. What salary range should this candidate target based on our data?
3. Which successful patterns should they adopt?
4. What market trends should they leverage?

Return analysis in JSON format matching the established schema.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: enhancedPrompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No analysis content received from OpenAI");
    }

    const rawResult = JSON.parse(content);
    const validatedResult = resumeAnalysisSchema.parse(rawResult);
    
    return validatedResult;
  } catch (error: any) {
    console.error("Enhanced OpenAI analysis error:", error);
    throw new Error(`Failed to analyze resume: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// Helper function to extract key strengths from resume text
export function extractKeyStrengths(resumeText: string): string[] {
  // Simple extraction - could be enhanced with NLP
  const commonStrengths = [
    'quantified achievements', 'leadership experience', 'technical skills',
    'industry keywords', 'education credentials', 'certifications',
    'project management', 'team collaboration', 'problem solving'
  ];
  
  return commonStrengths.filter(strength => {
    const variations = strength.split(' ');
    return variations.some(word => 
      resumeText.toLowerCase().includes(word.toLowerCase())
    );
  });
}