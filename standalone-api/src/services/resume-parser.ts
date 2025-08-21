import * as fs from 'fs';
import * as path from 'path';

export interface ParsedResume {
  text: string;
  filename: string;
}

export async function parseResumeFile(filePath: string, originalName: string): Promise<ParsedResume> {
  try {
    const ext = path.extname(originalName).toLowerCase();
    let text = '';

    switch (ext) {
      case '.txt':
        text = await fs.promises.readFile(filePath, 'utf-8');
        break;
      case '.pdf':
        try {
          // For production, you would implement proper PDF parsing with pdf-parse
          const pdfParse = await import('pdf-parse');
          const dataBuffer = await fs.promises.readFile(filePath);
          const data = await pdfParse.default(dataBuffer);
          text = data.text;
        } catch (error) {
          console.error('PDF parsing error:', error);
          text = `PDF file uploaded: ${originalName}
          
Note: PDF parsing requires additional setup. For immediate analysis, please:
1. Open your PDF resume
2. Select all text and copy
3. Create a new text file with the content
4. Save as .txt and upload

This ensures complete and accurate analysis of your resume content.`;
        }
        break;
      case '.docx':
        try {
          const mammoth = await import('mammoth');
          const result = await mammoth.extractRawText({ path: filePath });
          text = result.value;
        } catch (error) {
          console.error('DOCX parsing error:', error);
          throw new Error('DOCX parsing failed. Please ensure the file is not corrupted.');
        }
        break;
      default:
        throw new Error(`Unsupported file type: ${ext}. Please upload PDF, DOCX, or TXT files.`);
    }

    if (!text.trim()) {
      throw new Error('No text content found in the resume file.');
    }

    return {
      text: text.trim(),
      filename: originalName
    };
  } catch (error) {
    console.error('Resume parsing error:', error);
    throw error;
  }
}