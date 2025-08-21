import OpenAI from "openai";
import { resumeAnalysisSchema, type ResumeAnalysisResult } from "../shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

// System initialization with expert knowledge base
const EXPERT_KNOWLEDGE_BASE = `
You have been trained on the following expert career and resume guidance books. Internalize and apply their frameworks comprehensively:

BOOK 1: "What Color Is Your Parachute?" by Richard N. Bolles (Full Framework)
Core Philosophy: Career planning is like solving a puzzle - finding the right pieces about yourself and matching them to opportunities.

Key Assessment Framework:
- WHAT: Skills identification in three categories:
  * Transferable skills (can be used in many fields)
  * Self-management skills (personality traits and work style)
  * Knowledge-based skills (specific learned content)
- WHO: Identifying ideal people environments and workplace cultures
- WHERE: Geographic and lifestyle preferences
- The PIE Method: Prioritize, Intensify, Expand your career elements

BOOK 2: "Knock 'em Dead Resumes" by Martin Yate (Professional Branding Framework)
Core Philosophy: "Your resume is the most financially important document you will ever own. When it works, you work; when it doesn't, you don't."

Key Methodologies:
- Target Job Deconstruction (T.J.D.): Reverse-engineer job requirements to build resume
- Professional Brand Development: You are a commodity that needs clear positioning
- The 5-45 second scan rule: Resume must communicate value immediately
- Garbage In/Garbage Out: 50% of success depends on preparation and data gathering

ATS OPTIMIZATION EXPERT FRAMEWORK (2024 Standards):
Technical ATS Scoring Criteria:
- 75%+ ATS Score: Minimum for interview consideration (only 15% of resumes pass ATS)
- 80%+ ATS Score: Good match with minor gaps  
- 90%+ ATS Score: Excellent match, very likely to pass filters

PRIMARY ATS RANKING FACTORS (in weighted order):
1. KEYWORD MATCHING (40% of score):
   - Exact matches to job description keywords
   - Both acronyms and full terms (e.g., "SEO" and "Search Engine Optimization")
   - Job title inclusion (10.6x more likely to get interviews)
   - Natural keyword placement (avoid stuffing)
   - Target 2-3 mentions of key terms

2. TECHNICAL FORMATTING (25% of score):
   - File format: .docx/.doc preferred (PDF only if specified)
   - Standard fonts: Arial, Calibri, Times New Roman, Helvetica, Georgia
   - Font sizes: 11-12pt body, 14-16pt headers
   - NO: tables, columns, graphics, headers/footers, images
   - 1-inch margins, max 5MB file size

3. SECTION STRUCTURE (20% of score):
   - Standard headers: "Work Experience," "Education," "Skills," "Professional Experience"
   - Chronological order (reverse)
   - Clear job titles matching posting
   - Dedicated "Core Competencies" section

4. CONTACT & PARSEABILITY (10% of score):
   - 2+ contact methods (phone + email minimum)
   - Information at top, easily readable
   - No fancy formatting in contact section

5. CONTENT QUALITY (5% of score):
   - Zero spelling/grammar errors (60% rejection rate with errors)
   - Quantified achievements with metrics
   - Action verbs starting bullet points
   - Professional summary (2-3 sentences)
   - Consistent date formatting
`;

export async function analyzeResume(
  resumeText: string, 
  targetJob?: string
): Promise<ResumeAnalysisResult> {
  try {
    const prompt = `
Analyze this resume comprehensively as an expert career strategist and ATS specialist. Apply the expert knowledge base frameworks to provide detailed, actionable analysis.

Resume Text:
${resumeText}

${targetJob ? `Target Job Position: ${targetJob}` : ""}

Provide analysis in this JSON format:
{
  "overallScore": number (0-100, overall resume effectiveness),
  "atsScore": number (0-100, ATS compatibility score based on 2024 standards),
  "matchScore": number (0-100, job match if target position provided),
  "atsBreakdown": {
    "keywordScore": number (0-40, keyword optimization score),
    "formatScore": number (0-25, technical formatting score),
    "structureScore": number (0-20, section organization score),
    "contactScore": number (0-10, contact information score),
    "contentScore": number (0-5, content quality score)
  },
  "strengths": [
    {
      "title": "Strength Title",
      "description": "Detailed explanation of what's working well"
    }
  ],
  "weaknesses": [
    {
      "title": "Weakness Title",
      "description": "Specific area needing improvement"
    }
  ],
  "improvements": [
    {
      "title": "Improvement Title",
      "description": "Specific, actionable recommendation",
      "impact": "High Impact" | "Medium Impact" | "Low Impact"
    }
  ],
  "atsRisks": [
    "Specific ATS compatibility risks identified"
  ],
  "atsMitigation": [
    "Specific steps to improve ATS performance"
  ]
}

ANALYSIS REQUIREMENTS:
- Apply expert frameworks from career development books
- Use 2024 ATS scoring methodology with weighted factors
- Provide 3-5 strengths, 3-5 weaknesses, 5-7 improvements
- Focus on actionable, specific recommendations
- Consider target job requirements if provided
- Assess professional branding effectiveness
- Evaluate career narrative coherence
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
          content: "You are an expert resume analyst and career strategist. Provide comprehensive analysis using the expert frameworks and return valid JSON matching the exact schema requested."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.3,
      max_tokens: 4000
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No analysis received from AI service");
    }

    try {
      const analysis = JSON.parse(content);
      
      // Validate with Zod schema
      const validatedAnalysis = resumeAnalysisSchema.parse(analysis);
      
      return validatedAnalysis;
    } catch (parseError) {
      console.error("JSON parsing or validation error:", parseError);
      console.error("Raw AI response:", content);
      throw new Error("Failed to parse AI analysis response");
    }
  } catch (error) {
    console.error("OpenAI API error:", error);
    if (error instanceof Error && error.message.includes("API key")) {
      throw new Error("OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.");
    }
    throw new Error("Resume analysis service temporarily unavailable");
  }
}