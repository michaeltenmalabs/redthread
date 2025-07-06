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
        // For PDF parsing, we'll use a simple approach
        // In a production app, you'd want to use pdf-parse or similar
        try {
          const pdfParse = await import('pdf-parse');
          const dataBuffer = await fs.promises.readFile(filePath);
          const data = await pdfParse.default(dataBuffer);
          text = data.text;
        } catch (error) {
          throw new Error('PDF parsing failed. Please ensure the file is not corrupted.');
        }
        break;
      case '.docx':
        // For DOCX parsing, we'll use mammoth
        try {
          const mammoth = await import('mammoth');
          const result = await mammoth.extractRawText({ path: filePath });
          text = result.value;
        } catch (error) {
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
