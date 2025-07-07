import OpenAI from "openai";
import { resumeAnalysisSchema, type ResumeAnalysisResult } from "@shared/schema";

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

The Parachute Method:
1. Self-Assessment leads to Self-Awareness
2. Research yourself first, then research the world of work
3. Create a detailed plan bridging where you are to where you want to be
4. Focus on what you LOVE to do, not just what you CAN do

Critical Principles:
- "Just 2% of adults are working the job their 18-year-old selves thought would be their career"
- Interests lead to fields, fields lead to jobs
- Good career planning creates MORE choices, not fewer
- Experience-based discovery over standardized assessments
- Dynamic careers require regular Parachute updates every couple years

Skills Discovery Process:
- Examine previous work and life experiences for likes, dislikes, strengths
- Look for patterns in what captures attention and imagination
- Identify what's "fun" vs. what's just competency
- Focus on skills you most ENJOY using

BOOK 2: "Knock 'em Dead Resumes" by Martin Yate (Professional Branding Framework)
Core Philosophy: "Your resume is the most financially important document you will ever own. When it works, you work; when it doesn't, you don't."

Key Methodologies:
- Target Job Deconstruction (T.J.D.): Reverse-engineer job requirements to build resume
- Professional Brand Development: You are a commodity that needs clear positioning
- The 5-45 second scan rule: Resume must communicate value immediately
- Garbage In/Garbage Out: 50% of success depends on preparation and data gathering

Resume Strategy Framework:
- Resume is primary branding tool for professional introduction
- Must resonate with recruiters on first scan AND deeper readings
- Focus on being seen as "competent professional who gets the job done"
- Managers hate interviewing - they want to find and hire quickly
- Resume must answer the big job issues and prepare for tough questions

Content Prioritization:
- Achievement-focused rather than duty-focused
- Quantifiable results and specific outcomes
- Industry-relevant keywords for ATS optimization
- Professional brand consistency throughout
- Problem-solving and value-delivery emphasis

BOOK 3: "The Resume Writing Guide" by Lisa McGrimmon
Core Methodologies:
- CAR method (Context, Action, Results) for experience descriptions
- Quantification strategies for all industries and roles
- Industry-specific optimization techniques
- Modern formatting and design principles
- ATS-friendly structure and keyword integration

BOOK 4: "Executive Resume Writing" by Laura Smith-Proulx
Advanced Techniques:
- C-level positioning and executive presence
- Leadership narrative development
- Strategic accomplishment selection
- Board-ready presentation standards
- Senior-level professional branding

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

SPECIFIC ATS OPTIMIZATION CHECKLIST:
□ Uses exact job title from posting
□ Includes 8-12 job-relevant keywords naturally
□ Skills section matches technical requirements
□ Simple, single-column layout
□ Standard section headers
□ Quantified achievements (numbers, percentages, metrics)
□ Error-free grammar and spelling
□ 1-2 pages maximum, ~1,100 characters optimal
□ .docx format with standard fonts
□ No creative formatting or graphics

INTEGRATED ANALYSIS APPROACH:
When analyzing resumes, apply this comprehensive framework:
1. Use Parachute method to assess skills categorization and career clarity
2. Apply T.J.D. to evaluate target job alignment  
3. Check for CAR method implementation in experience descriptions
4. Assess professional brand strength and consistency
5. DETAILED ATS OPTIMIZATION with specific technical scoring (new focus)
6. Score based on "5-45 second scan" effectiveness
7. Provide specific, actionable improvements using all frameworks
8. Consider the person's career stage and apply appropriate strategies

ATS SCORING METHODOLOGY:
Provide detailed breakdown:
- Keyword Match Score (out of 40 points)
- Technical Format Score (out of 25 points)  
- Structure Score (out of 20 points)
- Contact/Parse Score (out of 10 points)
- Content Quality Score (out of 5 points)
- Total ATS Score: sum/100

Draw from the specific examples, case studies, and detailed methodologies from these expert sources in every analysis.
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
  "atsBreakdown": {
    "keywordScore": number (0-40, weighted 40% of ATS score),
    "formatScore": number (0-25, weighted 25% of ATS score),
    "structureScore": number (0-20, weighted 20% of ATS score),
    "contactScore": number (0-10, weighted 10% of ATS score),
    "contentScore": number (0-5, weighted 5% of ATS score)
  },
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
      "description": "Specific actionable improvement suggestion with reference to ATS optimization framework",
      "impact": "High Impact" | "Medium Impact" | "Low Impact"
    }
  ],
  "atsRisks": ["Specific technical ATS risk with reference to 2024 standards"],
  "atsMitigation": ["Detailed technical mitigation step with specific implementation guidance"]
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
