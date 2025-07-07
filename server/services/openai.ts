import OpenAI from "openai";
import { resumeAnalysisSchema, type ResumeAnalysisResult } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

// System initialization with expert knowledge base
const EXPERT_KNOWLEDGE_BASE = `
You have been trained on the following expert career and resume guidance books. Internalize and apply their frameworks:

BOOK 1: "What Color Is Your Parachute?" by Richard N. Bolles
Key Principles:
- Skills identification (transferable, self-management, knowledge-based skills)
- The importance of storytelling in career documents
- Matching skills to employer needs
- The PIE method (Prioritize, Intensify, Expand)

BOOK 2: "Knock 'em Dead Resumes" by Martin Yate
Key Frameworks:
- The T.J.D. (Target Job Deconstruction) method
- Keywords and ATS optimization strategies
- Achievement-focused formatting
- The SMART goal framework for accomplishments

BOOK 3: "The Resume Writing Guide" by Lisa McGrimmon
Core Methodologies:
- CAR method (Context, Action, Results)
- Quantification strategies for all industries
- Industry-specific optimization
- Modern formatting and design principles

BOOK 4: "Executive Resume Writing" by Laura Smith-Proulx
Advanced Techniques:
- C-level positioning and executive presence
- Leadership narrative development
- Strategic accomplishment selection
- Board-ready presentation standards

Apply these methodologies comprehensively in your analysis. Draw from their specific frameworks, examples, and best practices.
`;

export async function analyzeResume(
  resumeText: string,
  targetJob?: string
): Promise<ResumeAnalysisResult> {
  try {
    const prompt = `
Based on your comprehensive knowledge of career development best practices from leading experts, analyze the following resume:

Resume Content:
${resumeText}

${targetJob ? `Target Job/Industry: ${targetJob}` : ""}

Apply the expert frameworks you've internalized to provide analysis in JSON format with the following structure:
{
  "overallScore": number (0-100),
  "atsScore": number (0-100),
  "matchScore": number (0-100),
  "strengths": [
    {
      "title": "Strength Title",
      "description": "Detailed description of the strength"
    }
  ],
  "weaknesses": [
    {
      "title": "Weakness Title", 
      "description": "Detailed description of the weakness"
    }
  ],
  "improvements": [
    {
      "title": "Improvement Title",
      "description": "Specific actionable improvement suggestion",
      "impact": "High Impact" | "Medium Impact" | "Low Impact"
    }
  ],
  "atsRisks": ["Risk description 1", "Risk description 2"],
  "atsMitigation": ["Mitigation step 1", "Mitigation step 2"]
}

Guidelines:
- overallScore: Overall quality and effectiveness (0-100)
- atsScore: ATS compatibility score (0-100)
- matchScore: How well it matches the target job if provided (0-100)
- Identify 3-5 key strengths
- Identify 2-4 main weaknesses or areas for improvement
- Provide 3-5 specific, actionable improvements
- List 2-4 ATS risks and corresponding mitigation steps
- Be specific and actionable in all recommendations
- Consider industry standards and best practices
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: EXPERT_KNOWLEDGE_BASE
        },
        {
          role: "system", 
          content: "You are an expert resume analyst who has internalized the above career development books. Apply their frameworks comprehensively. Provide detailed, actionable feedback in the requested JSON format."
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
    const validatedResult = resumeAnalysisSchema.parse(rawResult);
    
    return validatedResult;
  } catch (error: any) {
    console.error("OpenAI analysis error:", error);
    
    // Handle specific OpenAI billing error
    if (error?.status === 429 && error?.code === 'billing_not_active') {
      throw new Error('OpenAI account billing is not active. Please check your OpenAI billing details at https://platform.openai.com/account/billing');
    }
    
    throw new Error(`Failed to analyze resume: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
