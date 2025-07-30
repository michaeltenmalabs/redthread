import { s3Service } from './s3-service';
import OpenAI from 'openai';
import { ResumeLayoutCluster } from './resume-layout-analyzer';
import { MergeFieldMapping, TemplateCustomizations } from '@shared/schema';
import mammoth from 'mammoth';
import fs from 'fs/promises';
import path from 'path';

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});

export interface TemplateGenerationResult {
  htmlTemplate: string;
  docxTemplate: string;
  latexTemplate: string;
  mergeFields: MergeFieldMapping;
  previewUrl: string;
}

export class ResumeTemplateGenerator {
  /**
   * Generate templates from a layout cluster
   */
  async generateTemplatesFromCluster(cluster: ResumeLayoutCluster): Promise<TemplateGenerationResult> {
    // Download the representative resume
    const resumeBuffer = await s3Service.downloadResumeFile(cluster.representativeResume);
    
    // Extract text content and structure
    const { textContent, structure } = await this.extractResumeStructure(cluster.representativeResume, resumeBuffer);
    
    // Generate merge field mapping using AI
    const mergeFields = await this.generateMergeFields(textContent, structure);
    
    // Generate HTML template
    const htmlTemplate = await this.generateHtmlTemplate(cluster, textContent, mergeFields);
    
    // Generate DOCX template (placeholder for now)
    const docxTemplate = await this.generateDocxTemplate(cluster, textContent, mergeFields);
    
    // Generate LaTeX template
    const latexTemplate = await this.generateLatexTemplate(cluster, textContent, mergeFields);
    
    // Generate preview and upload to S3
    const previewUrl = await this.generateTemplatePreview(htmlTemplate, cluster.id);
    
    return {
      htmlTemplate,
      docxTemplate,
      latexTemplate,
      mergeFields,
      previewUrl,
    };
  }

  /**
   * Extract structured content from resume
   */
  private async extractResumeStructure(resumeKey: string, resumeBuffer: Buffer): Promise<{ textContent: string; structure: any }> {
    let textContent = '';
    
    if (resumeKey.toLowerCase().endsWith('.docx')) {
      const result = await mammoth.extractRawText({ buffer: resumeBuffer });
      textContent = result.value;
    } else if (resumeKey.toLowerCase().endsWith('.pdf')) {
      // For PDF, we'd use a library like pdf-parse
      // For now, using placeholder
      textContent = 'PDF content extraction would go here';
    }
    
    // Use AI to extract structure
    const structure = await this.analyzeResumeStructure(textContent);
    
    return { textContent, structure };
  }

  /**
   * Use GPT to analyze resume structure and identify sections
   */
  private async analyzeResumeStructure(textContent: string): Promise<any> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: `You are a resume parsing expert. Analyze the resume text and identify the structure and sections. 
            Return a JSON object with the following structure:
            {
              "sections": {
                "header": { "content": "...", "fields": ["name", "title", "contact"] },
                "summary": { "content": "...", "fields": ["summary_text"] },
                "experience": { "content": "...", "fields": ["companies", "positions", "dates", "descriptions"] },
                "education": { "content": "...", "fields": ["institutions", "degrees", "dates"] },
                "skills": { "content": "...", "fields": ["skill_categories", "skill_items"] },
                "other": { "content": "...", "fields": ["certifications", "projects", "awards"] }
              },
              "layout_hints": {
                "has_photo": false,
                "column_count": 1,
                "section_order": ["header", "summary", "experience", "education", "skills"]
              }
            }`
          },
          {
            role: "user",
            content: `Analyze this resume text and extract its structure:\n\n${textContent.substring(0, 4000)}`
          }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return result;
    } catch (error) {
      console.error('Error analyzing resume structure:', error);
      return this.getDefaultStructure();
    }
  }

  /**
   * Generate merge field mapping using AI analysis
   */
  private async generateMergeFields(textContent: string, structure: any): Promise<MergeFieldMapping> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [
          {
            role: "system",
            content: `Extract the actual data from this resume and format it into the exact MergeFieldMapping structure.
            Return a JSON object that matches this TypeScript interface:
            {
              "personalInfo": {
                "fullName": string,
                "title": string,
                "email": string,
                "phone": string,
                "location": string,
                "linkedin"?: string,
                "website"?: string,
                "photo"?: string
              },
              "sections": {
                "summary"?: string,
                "experience": Array<{
                  "company": string,
                  "position": string,
                  "startDate": string,
                  "endDate": string,
                  "description": string,
                  "achievements"?: string[]
                }>,
                "education": Array<{
                  "institution": string,
                  "degree": string,
                  "graduationDate": string,
                  "gpa"?: string
                }>,
                "skills": Array<{
                  "category": string,
                  "skills": string[]
                }>,
                "certifications"?: Array<{
                  "name": string,
                  "issuer": string,
                  "date": string
                }>,
                "projects"?: Array<{
                  "name": string,
                  "description": string,
                  "technologies": string[],
                  "url"?: string
                }>
              }
            }`
          },
          {
            role: "user",
            content: `Extract the data from this resume:\n\n${textContent.substring(0, 3000)}`
          }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return result as MergeFieldMapping;
    } catch (error) {
      console.error('Error generating merge fields:', error);
      return this.getDefaultMergeFields();
    }
  }

  /**
   * Generate HTML template with Tailwind CSS
   */
  private async generateHtmlTemplate(cluster: ResumeLayoutCluster, textContent: string, mergeFields: MergeFieldMapping): Promise<string> {
    const features = cluster.features;
    
    // Base template structure
    let template = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Resume Template</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
        body { font-family: 'Inter', sans-serif; }
        .resume-container { max-width: 8.5in; margin: 0 auto; background: white; }
        @media print { .resume-container { margin: 0; } }
    </style>
</head>
<body class="bg-gray-100 py-8">
    <div class="resume-container shadow-lg">`;

    // Generate header based on layout features
    template += this.generateHtmlHeader(features, mergeFields);
    
    // Generate main content based on column layout
    if (features.columnLayout === 'two-column') {
      template += `<div class="flex">
        <div class="w-1/3 bg-gray-50 p-6">
          ${this.generateHtmlSidebar(mergeFields)}
        </div>
        <div class="w-2/3 p-6">
          ${this.generateHtmlMainContent(mergeFields)}
        </div>
      </div>`;
    } else {
      template += `<div class="p-8">
        ${this.generateHtmlSingleColumnContent(mergeFields)}
      </div>`;
    }

    template += `    </div>
</body>
</html>`;

    return template;
  }

  private generateHtmlHeader(features: any, mergeFields: MergeFieldMapping): string {
    const hasPhoto = features.hasPhoto;
    
    return `
    <header class="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-8">
      <div class="flex items-center ${hasPhoto ? 'justify-between' : 'justify-center'}">
        ${hasPhoto ? '<div class="w-24 h-24 bg-white rounded-full flex-shrink-0"></div>' : ''}
        <div class="${hasPhoto ? 'ml-6' : 'text-center'}">
          <h1 class="text-4xl font-bold">{{personalInfo.fullName}}</h1>
          <h2 class="text-xl text-blue-200 mt-2">{{personalInfo.title}}</h2>
          <div class="flex ${hasPhoto ? 'justify-start' : 'justify-center'} mt-4 space-x-6 text-sm">
            <span>{{personalInfo.email}}</span>
            <span>{{personalInfo.phone}}</span>
            <span>{{personalInfo.location}}</span>
          </div>
        </div>
      </div>
    </header>`;
  }

  private generateHtmlSidebar(mergeFields: MergeFieldMapping): string {
    return `
    <div class="space-y-6">
      <section>
        <h3 class="text-lg font-semibold text-gray-800 border-b-2 border-blue-500 pb-2 mb-4">Skills</h3>
        {{#each sections.skills}}
        <div class="mb-4">
          <h4 class="font-medium text-gray-700">{{category}}</h4>
          <div class="flex flex-wrap gap-2 mt-2">
            {{#each skills}}
            <span class="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">{{this}}</span>
            {{/each}}
          </div>
        </div>
        {{/each}}
      </section>

      <section>
        <h3 class="text-lg font-semibold text-gray-800 border-b-2 border-blue-500 pb-2 mb-4">Education</h3>
        {{#each sections.education}}
        <div class="mb-4">
          <h4 class="font-medium text-gray-800">{{degree}}</h4>
          <p class="text-gray-600 text-sm">{{institution}}</p>
          <p class="text-gray-500 text-xs">{{graduationDate}}</p>
        </div>
        {{/each}}
      </section>
    </div>`;
  }

  private generateHtmlMainContent(mergeFields: MergeFieldMapping): string {
    return `
    <div class="space-y-8">
      {{#if sections.summary}}
      <section>
        <h3 class="text-xl font-bold text-gray-800 border-b-2 border-blue-500 pb-2 mb-4">Professional Summary</h3>
        <p class="text-gray-700 leading-relaxed">{{sections.summary}}</p>
      </section>
      {{/if}}

      <section>
        <h3 class="text-xl font-bold text-gray-800 border-b-2 border-blue-500 pb-2 mb-6">Experience</h3>
        {{#each sections.experience}}
        <div class="mb-8">
          <div class="flex justify-between items-start mb-2">
            <div>
              <h4 class="text-lg font-semibold text-gray-800">{{position}}</h4>
              <p class="text-blue-600 font-medium">{{company}}</p>
            </div>
            <span class="text-gray-500 text-sm">{{startDate}} - {{endDate}}</span>
          </div>
          <p class="text-gray-700 mb-3">{{description}}</p>
          {{#if achievements}}
          <ul class="list-disc list-inside text-gray-600 space-y-1">
            {{#each achievements}}
            <li>{{this}}</li>
            {{/each}}
          </ul>
          {{/if}}
        </div>
        {{/each}}
      </section>
    </div>`;
  }

  private generateHtmlSingleColumnContent(mergeFields: MergeFieldMapping): string {
    return `
    <div class="space-y-8">
      ${this.generateHtmlMainContent(mergeFields)}
      ${this.generateHtmlSidebar(mergeFields)}
    </div>`;
  }

  /**
   * Generate DOCX template (placeholder implementation)
   */
  private async generateDocxTemplate(cluster: ResumeLayoutCluster, textContent: string, mergeFields: MergeFieldMapping): Promise<string> {
    // For now, return a base64 encoded placeholder
    // In production, you'd use libraries like docxtemplater to create actual DOCX templates
    const placeholderDocx = Buffer.from('Placeholder DOCX template').toString('base64');
    return placeholderDocx;
  }

  /**
   * Generate LaTeX template
   */
  private async generateLatexTemplate(cluster: ResumeLayoutCluster, textContent: string, mergeFields: MergeFieldMapping): Promise<string> {
    const features = cluster.features;
    
    let template = `\\documentclass[11pt,a4paper]{article}
\\usepackage[utf8]{inputenc}
\\usepackage[margin=0.75in]{geometry}
\\usepackage{xcolor}
\\usepackage{enumitem}
\\usepackage{titlesec}
\\usepackage{hyperref}

\\definecolor{headercolor}{RGB}{37, 99, 235}
\\definecolor{accentcolor}{RGB}{100, 116, 139}

\\setlength{\\parindent}{0pt}
\\pagestyle{empty}

\\titleformat{\\section}{\\color{headercolor}\\Large\\bfseries}{}{0em}{}[\\titlerule]
\\titleformat{\\subsection}{\\color{accentcolor}\\large\\bfseries}{}{0em}{}

\\begin{document}

% Header
\\begin{center}
{\\Huge\\bfseries {{personalInfo.fullName}}} \\\\[0.5em]
{\\Large\\color{accentcolor} {{personalInfo.title}}} \\\\[1em]
{{personalInfo.email}} $\\cdot$ {{personalInfo.phone}} $\\cdot$ {{personalInfo.location}}
\\end{center}

\\vspace{1em}

% Summary
{{#if sections.summary}}
\\section{Professional Summary}
{{sections.summary}}
\\vspace{0.5em}
{{/if}}

% Experience
\\section{Experience}
{{#each sections.experience}}
\\subsection{{{position}} at {{company}}}
\\textbf{{{startDate}} -- {{endDate}}}

{{description}}

{{#if achievements}}
\\begin{itemize}[leftmargin=1em]
{{#each achievements}}
\\item {{this}}
{{/each}}
\\end{itemize}
{{/if}}
\\vspace{0.5em}
{{/each}}

% Education
\\section{Education}
{{#each sections.education}}
\\subsection{{{degree}}}
\\textbf{{{institution}}} \\hfill {{graduationDate}}
\\vspace{0.3em}
{{/each}}

% Skills
\\section{Skills}
{{#each sections.skills}}
\\subsection{{{category}}}
{{#each skills}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}
\\vspace{0.3em}
{{/each}}

\\end{document}`;

    return template;
  }

  /**
   * Generate template preview and upload to S3
   */
  private async generateTemplatePreview(htmlTemplate: string, clusterId: number): Promise<string> {
    // For now, return a placeholder URL
    // In production, you'd render the HTML to an image/PDF and upload to S3
    const previewKey = `template-previews/cluster-${clusterId}-preview.png`;
    
    // Create a simple placeholder image
    const placeholderImage = Buffer.from('Placeholder preview image');
    
    const previewUrl = await s3Service.uploadFile(previewKey, placeholderImage, 'image/png');
    return previewUrl;
  }

  /**
   * Default structure for fallback
   */
  private getDefaultStructure(): any {
    return {
      sections: {
        header: { content: "", fields: ["name", "title", "contact"] },
        summary: { content: "", fields: ["summary_text"] },
        experience: { content: "", fields: ["companies", "positions", "dates", "descriptions"] },
        education: { content: "", fields: ["institutions", "degrees", "dates"] },
        skills: { content: "", fields: ["skill_categories", "skill_items"] },
        other: { content: "", fields: ["certifications", "projects", "awards"] }
      },
      layout_hints: {
        has_photo: false,
        column_count: 1,
        section_order: ["header", "summary", "experience", "education", "skills"]
      }
    };
  }

  /**
   * Default merge fields for fallback
   */
  private getDefaultMergeFields(): MergeFieldMapping {
    return {
      personalInfo: {
        fullName: "John Doe",
        title: "Software Engineer",
        email: "john.doe@email.com",
        phone: "(555) 123-4567",
        location: "San Francisco, CA",
      },
      sections: {
        experience: [],
        education: [],
        skills: [],
      },
    };
  }
}

export const resumeTemplateGenerator = new ResumeTemplateGenerator();