import OpenAI from "openai";
import { jobAnalysisSchema, type JobAnalysisResult } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

// Job Analysis Expert Knowledge Base
const JOB_ANALYSIS_EXPERTISE = `
You are an expert career strategist and job market analyst with deep knowledge of:

COMPENSATION BENCHMARKING:
- Tech industry salary ranges by role and location (2024 data)
- Regional cost of living adjustments
- Equity and benefits valuation
- Market rate analysis by experience level

JOB POSTING RED FLAGS:
- Unrealistic qualification requirements ("unicorn" roles)
- Missing salary transparency (red flag in many states)
- Vague job responsibilities
- Excessive "nice to have" vs "must have" requirements
- Poor work-life balance indicators
- Unrealistic timeline expectations
- Lack of growth path clarity

POSITIVE SIGNALS:
- Clear role scope and expectations
- Realistic qualification requirements
- Transparent compensation discussions
- Specific team and project details
- Professional development opportunities
- Company culture indicators
- Work-life balance considerations

SCORING METHODOLOGY (0-10 scale):
- 9-10: Exceptional posting with full transparency and candidate respect
- 7-8: Good posting with minor gaps or unclear areas
- 5-6: Average posting with some concerning elements
- 3-4: Poor posting with multiple red flags
- 1-2: Problematic posting likely indicating dysfunction

WEIGHTED FACTORS:
- Compensation Transparency (25%)
- Role Clarity and Scope (20%)
- Qualification Realism (20%)
- Company Culture Signals (15%)
- Growth and Development (10%)
- Work-Life Balance Indicators (10%)

COMPENSATION ESTIMATION:
For major markets, provide realistic salary ranges based on:
- Role seniority and requirements
- Geographic location and COL
- Industry standards and recent market data
- Total compensation including equity/benefits when relevant
`;

export async function analyzeJobPosting(
  jobPostText: string,
  location?: string
): Promise<JobAnalysisResult> {
  try {
    const prompt = `
Analyze this job posting as an expert career strategist. Evaluate for transparency, candidate-friendliness, and potential red flags.

Job Posting:
${jobPostText}

${location ? `Location Context: ${location}` : ""}

Provide analysis in JSON format:
{
  "overallScore": number (0-10, where 10 is exceptional and transparent),
  "strengths": [
    {
      "title": "Strength Title",
      "description": "What makes this positive for candidates"
    }
  ],
  "concerns": [
    {
      "title": "Concern Title", 
      "description": "Specific issue and why it matters to candidates"
    }
  ],
  "questionsToAsk": [
    "Smart, specific questions to clarify ambiguities during interviews"
  ],
  "compBenchmark": {
    "range": "Estimated salary range (e.g., $120k-160k)",
    "source": "Market data source or reasoning",
    "notes": "Additional compensation context if relevant"
  }
}

ANALYSIS CRITERIA:
- Score transparency and completeness
- Identify unrealistic requirements or red flags  
- Note missing critical information (salary, benefits, team size, etc.)
- Assess tone and respect for candidates
- Evaluate role clarity and growth potential
- Provide realistic compensation benchmark for role/location
- Generate 5-8 strategic questions to ask in interviews

Focus on actionable insights that help candidates make informed decisions.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: JOB_ANALYSIS_EXPERTISE
        },
        {
          role: "system", 
          content: "You are an expert job market analyst. Provide detailed, actionable analysis in the requested JSON format to help candidates evaluate opportunities."
        },
        {
          role: "user",
          content: prompt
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
    const validatedResult = jobAnalysisSchema.parse(rawResult);
    
    return validatedResult;
  } catch (error: any) {
    console.error("OpenAI job analysis error:", error);
    
    // Handle specific OpenAI billing error
    if (error?.status === 429 && error?.code === 'billing_not_active') {
      throw new Error('OpenAI account billing is not active. Please check your OpenAI billing details at https://platform.openai.com/account/billing');
    }
    
    throw new Error(`Failed to analyze job posting: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}