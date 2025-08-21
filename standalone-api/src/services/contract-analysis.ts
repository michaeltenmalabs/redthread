import OpenAI from "openai";
import { contractAnalysisSchema, type ContractAnalysisResult } from "../shared/schema";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

// Contract Analysis Expert Knowledge Base
const CONTRACT_ANALYSIS_EXPERTISE = `
You are an expert contract attorney and employment law specialist with deep knowledge of:

CONCERNING CLAUSE TYPES:
1. INTELLECTUAL PROPERTY CLAUSES:
   - Broad IP assignment (beyond work scope)
   - Pre-invention assignment clauses
   - Side project restrictions
   - Patent assignment overreach

2. NON-COMPETE & NON-SOLICITATION:
   - Geographic scope (reasonable vs overreach)
   - Time limitations (industry standard vs excessive)
   - Customer/employee non-solicitation
   - Definition breadth ("competing business")

3. ARBITRATION & DISPUTE RESOLUTION:
   - Mandatory arbitration clauses
   - Class action waivers
   - Fee-shifting provisions
   - Choice of law/venue

4. TERMINATION & AT-WILL PROVISIONS:
   - At-will employment disclaimers
   - Termination for cause definitions
   - Notice requirements
   - Severance conditions

5. COMPENSATION & BENEFITS:
   - Clawback provisions
   - Commission/bonus calculations
   - Expense reimbursement limitations
   - Benefits eligibility gaps

6. CONFIDENTIALITY OVERREACH:
   - Overly broad NDA definitions
   - Trade secret scope expansion
   - Disclosure restrictions beyond legitimate business interests

JURISDICTIONAL EXPERTISE:
- California: Strong employee protections, AB 1076, DLSE enforcement
- New York: Recent salary transparency laws, non-compete restrictions
- Quebec: Civil law system, strong labor protections
- Texas: Business-friendly, broad non-compete enforcement
- Washington: Non-compete restrictions, salary transparency
- European Union: GDPR implications, worker protections

RISK SCORING (0-10):
- 8-10: High risk, likely problematic clauses requiring legal review
- 5-7: Medium risk, concerning terms that should be negotiated
- 2-4: Low risk, standard terms with minor concerns
- 0-1: Very low risk, employee-friendly or standard terms
`;

export async function analyzeContract(
  contractText: string,
  jurisdiction?: string
): Promise<ContractAnalysisResult> {
  try {
    const prompt = `
Analyze this employment contract/offer letter as an expert employment attorney. Focus on identifying concerning clauses, jurisdictional implications, and providing plain-language explanations.

Contract Text:
${contractText}

${jurisdiction ? `Jurisdiction: ${jurisdiction}` : ""}

Provide analysis in JSON format:
{
  "riskScore": number (0-10, where 10 is highest risk),
  "concerningClauses": [
    {
      "clause": "Brief title of the concerning clause",
      "risk": "High" | "Medium" | "Low",
      "explanation": "Detailed explanation of why this clause is concerning and what it means for the employee"
    }
  ],
  "jurisdiction": "Analysis of jurisdictional implications",
  "keyTerms": [
    {
      "term": "Complex legal term or clause",
      "explanation": "Plain-language explanation of what this means"
    }
  ],
  "negotiationQuestions": [
    "Specific questions to ask during contract negotiation"
  ],
  "overallAssessment": "Summary assessment and key recommendations in 2-3 sentences"
}

ANALYSIS CRITERIA:
- Identify problematic IP assignment, non-compete, arbitration, and termination clauses
- Assess reasonableness of restrictions (time, geography, scope)
- Note missing protections or unfavorable terms
- Consider jurisdictional enforceability if specified
- Translate complex legal language into plain English
- Generate 5-8 strategic questions for negotiation
- Provide practical risk assessment for employee

Focus on practical implications and actionable advice for contract negotiation.
`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: CONTRACT_ANALYSIS_EXPERTISE
        },
        {
          role: "system", 
          content: "You are an expert employment attorney. Provide detailed contract analysis in the requested JSON format to help employees understand and negotiate their agreements."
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
      const validatedAnalysis = contractAnalysisSchema.parse(analysis);
      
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
    throw new Error("Contract analysis service temporarily unavailable");
  }
}