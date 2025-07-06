import OpenAI from "openai";
import { resumeAnalysisSchema, type ResumeAnalysisResult } from "@shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

export async function analyzeResume(
  resumeText: string,
  targetJob?: string
): Promise<ResumeAnalysisResult> {
  try {
    const prompt = `
You are an expert resume analyst and career coach. Analyze the following resume and provide a comprehensive assessment.

Resume Content:
${resumeText}

${targetJob ? `Target Job/Industry: ${targetJob}` : ""}

Provide your analysis in JSON format with the following structure:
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
          content: "You are an expert resume analyst. Provide detailed, actionable feedback in the requested JSON format."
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
