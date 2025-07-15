import OpenAI from "openai";
import { contractAnalysisSchema, type ContractAnalysisResult } from "@shared/schema";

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

PLAIN LANGUAGE TRANSLATION PRINCIPLES:
- Convert legal jargon to everyday language
- Explain practical implications for employee
- Highlight potential financial/career impacts
- Provide context for enforceability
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
  "overallRiskScore": number (0-10, where 10 is highest risk),
  "concerningClauses": [
    {
      "title": "Clause Type (e.g., 'Broad IP Assignment')",
      "description": "Detailed explanation of the concern and its implications",
      "riskLevel": "High" | "Medium" | "Low",
      "plainLanguage": "Simple explanation of what this means for the employee",
      "documentSnippet": "The exact text from the contract that contains this concerning clause (50-200 characters)"
    }
  ],
  "jurisdictionalNotes": [
    {
      "jurisdiction": "Jurisdiction name",
      "implications": "How local laws affect this contract",
      "enforceability": "Likely Enforceable" | "Questionable" | "Likely Unenforceable"
    }
  ],
  "questionsToAsk": [
    "Specific questions to clarify or negotiate concerning terms"
  ],
  "summary": "Overall assessment and key recommendations in 2-3 sentences"
}

ANALYSIS CRITERIA:
- Identify problematic IP assignment, non-compete, arbitration, and termination clauses
- Assess reasonableness of restrictions (time, geography, scope)
- Note missing protections or unfavorable terms
- Consider jurisdictional enforceability if specified
- Translate complex legal language into plain English
- Generate 5-8 strategic questions for negotiation
- Provide practical risk assessment for employee
- **IMPORTANT**: Extract exact text snippets from the contract for each concerning clause
- Include 50-200 character quotes that show the problematic language
- Focus on the most concerning phrases or sentences for each issue


IMPORTANT: For jurisdictionalNotes.enforceability, use ONLY ONE of these exact values:
- "Likely Enforceable"
- "Questionable" 
- "Likely Unenforceable"

Focus on protecting employee interests while being realistic about standard business practices.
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
          content: "You are an expert employment attorney focused on protecting employee interests. Provide detailed, actionable analysis in the requested JSON format."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.2,
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No analysis content received from OpenAI");
    }

    const rawResult = JSON.parse(content);
    const validatedResult = contractAnalysisSchema.parse(rawResult);
    
    return validatedResult;
  } catch (error: any) {
    console.error("OpenAI contract analysis error:", error);
    
    // Handle specific OpenAI billing error
    if (error?.status === 429 && error?.code === 'billing_not_active') {
      throw new Error('OpenAI account billing is not active. Please check your OpenAI billing details at https://platform.openai.com/account/billing');
    }
    
    throw new Error(`Failed to analyze contract: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}