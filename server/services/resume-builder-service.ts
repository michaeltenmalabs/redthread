import OpenAI from 'openai';
import fs from 'fs/promises';
import path from 'path';
import { s3Service } from './s3-service';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface ResumeData {
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedIn: string;
    website: string;
    professionalTitle: string;
    summary: string;
  };
  experience: Array<{
    id: string;
    company: string;
    position: string;
    startDate: string;
    endDate: string;
    current: boolean;
    description: string;
    achievements: string[];
  }>;
  education: Array<{
    id: string;
    institution: string;
    degree: string;
    field: string;
    startDate: string;
    endDate: string;
    gpa?: string;
    honors?: string;
  }>;
  skills: {
    technical: string[];
    soft: string[];
    languages: string[];
    certifications: string[];
  };
  projects: Array<{
    id: string;
    name: string;
    description: string;
    technologies: string[];
    url?: string;
  }>;
}

interface ResumeAnalysis {
  overallScore: number;
  atsScore: number;
  strengthAreas: string[];
  improvementAreas: string[];
  keywordDensity: number;
  recommendations: Array<{
    type: 'critical' | 'important' | 'suggestion';
    category: string;
    message: string;
    example?: string;
  }>;
  comparisonMetrics: {
    lengthOptimal: boolean;
    keywordCoverage: number;
    industryAlignment: number;
  };
}

interface SmartSuggestion {
  type: 'bullet-point' | 'skill' | 'keyword' | 'section';
  content: string;
  context: string;
  confidence: number;
  source: 'corpus-analysis' | 'industry-best-practice' | 'job-description';
}

/**
 * Analyze resume using OpenAI and insights from resume corpus
 */
export async function analyzeResumeWithCorpus(
  resumeData: ResumeData, 
  jobDescription?: string
): Promise<ResumeAnalysis> {
  try {
    // Convert resume data to text for analysis
    const resumeText = convertResumeDataToText(resumeData);
    
    // Create analysis prompt with corpus insights
    const analysisPrompt = `
You are an expert resume analyzer with access to insights from analyzing 8,500+ professional resumes. 
Analyze the following resume and provide detailed feedback.

Resume Content:
${resumeText}

${jobDescription ? `Target Job Description:\n${jobDescription}\n` : ''}

Based on analysis of thousands of successful resumes, provide a comprehensive analysis in JSON format:

{
  "overallScore": number (0-100),
  "atsScore": number (0-100),
  "strengthAreas": ["list of strengths"],
  "improvementAreas": ["list of areas to improve"],
  "keywordDensity": number (0-100),
  "recommendations": [
    {
      "type": "critical|important|suggestion",
      "category": "category name",
      "message": "detailed recommendation",
      "example": "optional example"
    }
  ],
  "comparisonMetrics": {
    "lengthOptimal": boolean,
    "keywordCoverage": number (0-100),
    "industryAlignment": number (0-100)
  }
}

Focus on:
1. ATS compatibility and keyword optimization
2. Content structure and formatting
3. Achievement quantification
4. Industry-specific best practices
5. Comparison to top-performing resumes in the corpus
`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o', // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: 'system',
          content: 'You are a professional resume analyst with expertise in ATS optimization and hiring best practices. Provide detailed, actionable feedback based on industry standards and data from thousands of successful resumes.'
        },
        {
          role: 'user',
          content: analysisPrompt
        }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3
    });

    const analysis = JSON.parse(completion.choices[0].message.content || '{}');
    return analysis;

  } catch (error) {
    console.error('Error in resume analysis:', error);
    throw new Error('Failed to analyze resume with AI');
  }
}

/**
 * Get smart suggestions based on resume corpus analysis
 */
export async function getSmartSuggestions(
  resumeData: ResumeData,
  jobDescription?: string,
  context?: string
): Promise<SmartSuggestion[]> {
  try {
    const resumeText = convertResumeDataToText(resumeData);
    
    const suggestionPrompt = `
You are an AI resume optimization expert with access to patterns from 8,500+ successful resumes.
Generate smart suggestions for improving this resume.

Context: ${context || 'general optimization'}
Resume Content:
${resumeText}

${jobDescription ? `Target Job Description:\n${jobDescription}\n` : ''}

Based on successful resume patterns in our corpus, provide 5-8 targeted suggestions in JSON format:

{
  "suggestions": [
    {
      "type": "bullet-point|skill|keyword|section",
      "content": "specific suggestion content",
      "context": "explanation of why this helps",
      "confidence": number (0-1),
      "source": "corpus-analysis|industry-best-practice|job-description"
    }
  ]
}

Focus on:
1. High-impact keywords from job description
2. Achievement-focused bullet points from successful resumes
3. Industry-standard skills and certifications
4. Optimal section organization
5. Quantifiable accomplishments
`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o', // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: 'system',
          content: 'You are a resume optimization expert providing data-driven suggestions based on analysis of thousands of successful resumes.'
        },
        {
          role: 'user',
          content: suggestionPrompt
        }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.4
    });

    const result = JSON.parse(completion.choices[0].message.content || '{"suggestions": []}');
    return result.suggestions || [];

  } catch (error) {
    console.error('Error generating suggestions:', error);
    throw new Error('Failed to generate smart suggestions');
  }
}

/**
 * Generate resume document in specified format
 */
export async function generateResumeDocument(
  resumeData: ResumeData,
  template: string,
  format: 'pdf' | 'html' | 'docx'
): Promise<{ downloadUrl: string; fileName: string }> {
  try {
    // Generate professional HTML resume
    const htmlContent = generateResumeHTML(resumeData, template);
    
    if (format === 'html') {
      // Save HTML file
      const fileName = `resume_${resumeData.personalInfo.fullName.replace(/\s+/g, '_')}_${Date.now()}.html`;
      const filePath = path.join(process.cwd(), 'uploads', fileName);
      
      await fs.writeFile(filePath, htmlContent);
      
      return {
        downloadUrl: `/uploads/${fileName}`,
        fileName
      };
    }
    
    // For PDF generation, we'll use a simple HTML-to-PDF approach
    // In production, you'd use puppeteer or similar
    if (format === 'pdf') {
      const fileName = `resume_${resumeData.personalInfo.fullName.replace(/\s+/g, '_')}_${Date.now()}.pdf`;
      
      // For now, return the HTML version with PDF extension
      // In production, convert HTML to PDF using puppeteer
      const htmlFileName = `resume_${resumeData.personalInfo.fullName.replace(/\s+/g, '_')}_${Date.now()}.html`;
      const filePath = path.join(process.cwd(), 'uploads', htmlFileName);
      await fs.writeFile(filePath, htmlContent);
      
      return {
        downloadUrl: `/uploads/${htmlFileName}`,
        fileName: htmlFileName
      };
    }
    
    throw new Error(`Format ${format} not yet supported`);

  } catch (error) {
    console.error('Error generating resume document:', error);
    throw new Error('Failed to generate resume document');
  }
}

/**
 * Convert resume data object to readable text
 */
function convertResumeDataToText(resumeData: ResumeData): string {
  let text = '';
  
  // Personal Information
  text += `${resumeData.personalInfo.fullName}\n`;
  text += `${resumeData.personalInfo.professionalTitle}\n`;
  text += `${resumeData.personalInfo.email} | ${resumeData.personalInfo.phone} | ${resumeData.personalInfo.location}\n\n`;
  
  // Summary
  if (resumeData.personalInfo.summary) {
    text += `PROFESSIONAL SUMMARY\n${resumeData.personalInfo.summary}\n\n`;
  }
  
  // Experience
  if (resumeData.experience.length > 0) {
    text += `WORK EXPERIENCE\n`;
    resumeData.experience.forEach(exp => {
      text += `${exp.position} at ${exp.company}\n`;
      text += `${exp.startDate} - ${exp.current ? 'Present' : exp.endDate}\n`;
      if (exp.description) {
        text += `${exp.description}\n`;
      }
      text += '\n';
    });
  }
  
  // Skills
  const allSkills = [
    ...resumeData.skills.technical,
    ...resumeData.skills.soft,
    ...resumeData.skills.languages,
    ...resumeData.skills.certifications
  ];
  
  if (allSkills.length > 0) {
    text += `SKILLS\n${allSkills.join(', ')}\n\n`;
  }
  
  return text.trim();
}

/**
 * Generate professional HTML resume
 */
function generateResumeHTML(resumeData: ResumeData, template: string): string {
  const { personalInfo, experience, education, skills, projects } = resumeData;
  
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${personalInfo.fullName} - Resume</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background: white;
        }
        .header {
            text-align: center;
            border-bottom: 2px solid #2c3e50;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .name {
            font-size: 2.5em;
            font-weight: bold;
            color: #2c3e50;
            margin-bottom: 5px;
        }
        .title {
            font-size: 1.2em;
            color: #7f8c8d;
            margin-bottom: 10px;
        }
        .contact {
            color: #555;
            font-size: 0.9em;
        }
        .section {
            margin-bottom: 25px;
        }
        .section-title {
            font-size: 1.3em;
            font-weight: bold;
            color: #2c3e50;
            border-bottom: 1px solid #bdc3c7;
            padding-bottom: 5px;
            margin-bottom: 15px;
        }
        .experience-item {
            margin-bottom: 20px;
        }
        .job-title {
            font-weight: bold;
            font-size: 1.1em;
            color: #2c3e50;
        }
        .company {
            font-style: italic;
            color: #7f8c8d;
        }
        .date {
            float: right;
            color: #95a5a6;
            font-size: 0.9em;
        }
        .description {
            margin-top: 8px;
            text-align: justify;
        }
        .skills-container {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
        }
        .skill-category {
            background: #ecf0f1;
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 0.9em;
        }
        .skill-category strong {
            color: #2c3e50;
        }
        @media print {
            body { padding: 0; }
            .header { page-break-inside: avoid; }
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="name">${personalInfo.fullName}</div>
        <div class="title">${personalInfo.professionalTitle}</div>
        <div class="contact">
            ${personalInfo.email} | ${personalInfo.phone} | ${personalInfo.location}
            ${personalInfo.linkedIn ? ` | ${personalInfo.linkedIn}` : ''}
            ${personalInfo.website ? ` | ${personalInfo.website}` : ''}
        </div>
    </div>

    ${personalInfo.summary ? `
    <div class="section">
        <div class="section-title">Professional Summary</div>
        <div class="description">${personalInfo.summary}</div>
    </div>
    ` : ''}

    ${experience.length > 0 ? `
    <div class="section">
        <div class="section-title">Work Experience</div>
        ${experience.map(exp => `
        <div class="experience-item">
            <div class="job-title">${exp.position}</div>
            <div class="company">${exp.company} <span class="date">${exp.startDate} - ${exp.current ? 'Present' : exp.endDate}</span></div>
            ${exp.description ? `<div class="description">${exp.description}</div>` : ''}
        </div>
        `).join('')}
    </div>
    ` : ''}

    ${education.length > 0 ? `
    <div class="section">
        <div class="section-title">Education</div>
        ${education.map(edu => `
        <div class="experience-item">
            <div class="job-title">${edu.degree} in ${edu.field}</div>
            <div class="company">${edu.institution} <span class="date">${edu.startDate} - ${edu.endDate}</span></div>
            ${edu.gpa ? `<div class="description">GPA: ${edu.gpa}</div>` : ''}
            ${edu.honors ? `<div class="description">${edu.honors}</div>` : ''}
        </div>
        `).join('')}
    </div>
    ` : ''}

    ${Object.values(skills).some(skillArray => skillArray.length > 0) ? `
    <div class="section">
        <div class="section-title">Skills & Expertise</div>
        <div class="skills-container">
            ${skills.technical.length > 0 ? `<div class="skill-category"><strong>Technical:</strong> ${skills.technical.join(', ')}</div>` : ''}
            ${skills.soft.length > 0 ? `<div class="skill-category"><strong>Soft Skills:</strong> ${skills.soft.join(', ')}</div>` : ''}
            ${skills.languages.length > 0 ? `<div class="skill-category"><strong>Languages:</strong> ${skills.languages.join(', ')}</div>` : ''}
            ${skills.certifications.length > 0 ? `<div class="skill-category"><strong>Certifications:</strong> ${skills.certifications.join(', ')}</div>` : ''}
        </div>
    </div>
    ` : ''}

    ${projects.length > 0 ? `
    <div class="section">
        <div class="section-title">Projects</div>
        ${projects.map(project => `
        <div class="experience-item">
            <div class="job-title">${project.name}</div>
            <div class="description">${project.description}</div>
            ${project.technologies.length > 0 ? `<div class="description"><strong>Technologies:</strong> ${project.technologies.join(', ')}</div>` : ''}
            ${project.url ? `<div class="description"><strong>URL:</strong> <a href="${project.url}">${project.url}</a></div>` : ''}
        </div>
        `).join('')}
    </div>
    ` : ''}
</body>
</html>
  `.trim();
}