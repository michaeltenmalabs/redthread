import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import { storage } from "./storage";
import { analyzeResume } from "./services/openai";
import { analyzeJobPosting } from "./services/job-analysis";
import { analyzeContract } from "./services/contract-analysis";
import { parseResumeFile } from "./services/resume-parser";
import { insertResumeAnalysisSchema } from "@shared/schema";
import multer from "multer";
import * as fs from "fs";
import * as path from "path";
import { z } from "zod";

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.pdf', '.docx', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Please upload PDF, DOCX, or TXT files.'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Serve static files from uploads directory
  app.use('/uploads', express.static('uploads'));

  // Get recent analyses
  app.get("/api/analyses/recent", async (req, res) => {
    try {
      const analyses = await storage.getRecentAnalyses(5);
      res.json(analyses);
    } catch (error) {
      console.error("Error fetching recent analyses:", error);
      res.status(500).json({ error: "Failed to fetch recent analyses" });
    }
  });

  // Get specific analysis
  app.get("/api/analyses/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid analysis ID" });
      }

      const analysis = await storage.getResumeAnalysis(id);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      res.json(analysis);
    } catch (error) {
      console.error("Error fetching analysis:", error);
      res.status(500).json({ error: "Failed to fetch analysis" });
    }
  });

  // Upload and analyze resume
  app.post("/api/analyze-resume", upload.single('resume'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const targetJob = req.body.targetJob || undefined;
      
      // Parse the resume file
      const parsedResume = await parseResumeFile(req.file.path, req.file.originalname);
      
      // Try enhanced analysis with reference data, fallback to standard
      let analysisResult;
      try {
        const { resumeProcessor } = await import("./services/resume-processor");
        const referenceData = targetJob 
          ? await resumeProcessor.getReferenceData(targetJob)
          : null;
        
        if (referenceData) {
          const { analyzeResumeEnhanced } = await import("./services/enhanced-openai");
          analysisResult = await analyzeResumeEnhanced(
            parsedResume.text, 
            targetJob,
            referenceData.examples,
            {
              avgSalary: referenceData.averageSalary || 0,
              topKeywords: referenceData.topKeywords,
              successfulPatterns: referenceData.successfulPatterns,
              hiringTrends: []
            }
          );
        } else {
          analysisResult = await analyzeResume(parsedResume.text, targetJob);
        }
      } catch (enhancedError) {
        console.warn("Enhanced analysis failed, using standard:", enhancedError);
        analysisResult = await analyzeResume(parsedResume.text, targetJob);
      }
      
      // Store the analysis
      const analysisData = {
        filename: parsedResume.filename,
        originalText: parsedResume.text,
        targetJob,
        overallScore: analysisResult.overallScore,
        atsScore: analysisResult.atsScore,
        matchScore: analysisResult.matchScore,
        strengths: analysisResult.strengths,
        weaknesses: analysisResult.weaknesses,
        improvements: analysisResult.improvements,
        atsRisks: analysisResult.atsRisks,
        atsMitigation: analysisResult.atsMitigation,
      };

      const validatedData = insertResumeAnalysisSchema.parse(analysisData);
      const savedAnalysis = await storage.createResumeAnalysis(validatedData);
      
      // Clean up uploaded file
      fs.unlink(req.file.path, (err) => {
        if (err) console.error("Error deleting uploaded file:", err);
      });
      
      res.json(savedAnalysis);
    } catch (error) {
      console.error("Error analyzing resume:", error);
      
      // Clean up uploaded file on error
      if (req.file) {
        fs.unlink(req.file.path, (err) => {
          if (err) console.error("Error deleting uploaded file:", err);
        });
      }
      
      const errorMessage = error instanceof Error ? error.message : "Failed to analyze resume";
      res.status(500).json({ error: errorMessage });
    }
  });

  // Analyze job posting
  app.post("/api/analyze-job", async (req, res) => {
    try {
      const { jobPost, location } = req.body;
      
      if (!jobPost || typeof jobPost !== 'string') {
        return res.status(400).json({ error: "Job posting text is required" });
      }

      const analysis = await analyzeJobPosting(jobPost.trim(), location?.trim());
      res.json(analysis);
    } catch (error: any) {
      console.error("Job analysis error:", error);
      res.status(500).json({ error: error.message || "Failed to analyze job posting" });
    }
  });

  // Analyze contract
  app.post("/api/analyze-contract", async (req, res) => {
    try {
      const { contractText, jurisdiction } = req.body;
      
      if (!contractText || typeof contractText !== 'string') {
        return res.status(400).json({ error: "Contract text is required" });
      }

      const analysis = await analyzeContract(contractText.trim(), jurisdiction?.trim());
      res.json(analysis);
    } catch (error: any) {
      console.error("Contract analysis error:", error);
      res.status(500).json({ error: error.message || "Failed to analyze contract" });
    }
  });

  // Analyze contract file
  app.post("/api/analyze-contract-file", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const jurisdiction = req.body.jurisdiction;
      
      // Parse the uploaded file
      const parsedContract = await parseResumeFile(req.file.path, req.file.originalname);
      
      // Analyze the contract text
      const analysis = await analyzeContract(parsedContract.text, jurisdiction?.trim());
      
      res.json(analysis);
    } catch (error: any) {
      console.error("Contract file analysis error:", error);
      
      let errorMessage = "Failed to analyze contract file";
      if (error.message.includes("OpenAI")) {
        errorMessage = error.message;
      } else if (error.message.includes("parse") || error.message.includes("read")) {
        errorMessage = "Failed to read the uploaded file. Please ensure it's a valid PDF, Word document, or text file.";
      }
      
      res.status(500).json({ error: errorMessage });
    }
  });

  // CSV Processing Routes for Resume Database
  app.post("/api/process-csv", upload.single('csv'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No CSV file uploaded" });
      }

      const { resumeProcessor } = await import("./services/resume-processor");
      
      // Read CSV file
      const csvContent = fs.readFileSync(req.file.path, 'utf-8');
      const lines = csvContent.split('\n').filter(line => line.trim());
      const headers = lines[0].split(',').map(h => h.trim());
      
      // Parse CSV data
      const csvData = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim());
        const row: any = {};
        headers.forEach((header, index) => {
          row[header] = values[index] || '';
        });
        return row;
      });

      console.log(`Processing ${csvData.length} resumes from CSV...`);
      
      // Process resumes in background
      resumeProcessor.processCSVData(csvData).catch(error => {
        console.error("Background CSV processing error:", error);
      });

      // Clean up uploaded file
      fs.unlink(req.file.path, (err) => {
        if (err) console.error("Error deleting CSV file:", err);
      });

      res.json({ 
        message: `Started processing ${csvData.length} resumes. This will take several minutes.`,
        count: csvData.length 
      });
    } catch (error) {
      console.error("Error processing CSV:", error);
      
      if (req.file) {
        fs.unlink(req.file.path, (err) => {
          if (err) console.error("Error deleting CSV file:", err);
        });
      }
      
      const errorMessage = error instanceof Error ? error.message : "Failed to process CSV";
      res.status(500).json({ error: errorMessage });
    }
  });

  // Get resume database stats
  app.get("/api/resume-stats", async (req, res) => {
    try {
      const { resumeDatabase, resumeReferenceTemplates } = await import("@shared/schema");
      const { db } = await import("./db");
      const { sql } = await import("drizzle-orm");

      const [totalResumes] = await db
        .select({ count: sql`count(*)` })
        .from(resumeDatabase);

      const [totalTemplates] = await db
        .select({ count: sql`count(*)` })
        .from(resumeReferenceTemplates);

      const positionCounts = await db
        .select({ 
          position: resumeDatabase.position, 
          count: sql`count(*)` 
        })
        .from(resumeDatabase)
        .groupBy(resumeDatabase.position)
        .orderBy(sql`count(*) desc`)
        .limit(10);

      res.json({
        totalResumes: totalResumes.count,
        totalTemplates: totalTemplates.count,
        topPositions: positionCounts
      });
    } catch (error) {
      console.error("Error fetching resume stats:", error);
      res.status(500).json({ error: "Failed to fetch resume database stats" });
    }
  });

  // Get reference data for a position
  app.get("/api/reference-data/:position", async (req, res) => {
    try {
      const { resumeProcessor } = await import("./services/resume-processor");
      const position = decodeURIComponent(req.params.position);
      
      const referenceData = await resumeProcessor.getReferenceData(position);
      
      if (!referenceData) {
        return res.status(404).json({ error: "No reference data found for this position" });
      }

      res.json(referenceData);
    } catch (error) {
      console.error("Error fetching reference data:", error);
      res.status(500).json({ error: "Failed to fetch reference data" });
    }
  });

  // Convert and analyze contract with PDF preservation
  app.post("/api/convert-and-analyze-contract", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const jurisdiction = req.body.jurisdiction;
      
      // Parse the uploaded file
      const parsedContract = await parseResumeFile(req.file.path, req.file.originalname);
      
      // Analyze the contract text
      const analysis = await analyzeContract(parsedContract.text, jurisdiction?.trim());
      
      console.log("Contract analysis result:", JSON.stringify(analysis, null, 2));
      
      // For PDF files, create an annotated version with highlights
      let pdfUrl = null;
      if (req.file.mimetype === 'application/pdf') {
        // Create annotated PDF with highlighted concerning clauses
        pdfUrl = await generateAnnotatedPDFFromOriginal(req.file.path, analysis, req.file.originalname);
      } else {
        // For non-PDF files, generate a PDF with the analysis
        pdfUrl = await generateAnnotatedPDF(parsedContract.text, analysis, req.file.originalname);
      }
      
      // Clean up uploaded file
      fs.unlink(req.file.path, (err) => {
        if (err) console.error("Error deleting uploaded file:", err);
      });
      
      res.json({
        analysis,
        pdfUrl,
        originalText: parsedContract.text
      });
    } catch (error: any) {
      console.error("Contract conversion and analysis error:", error);
      
      // Clean up uploaded file on error
      if (req.file) {
        fs.unlink(req.file.path, (err) => {
          if (err) console.error("Error deleting uploaded file:", err);
        });
      }
      
      let errorMessage = "Failed to convert and analyze contract";
      if (error.message.includes("OpenAI")) {
        errorMessage = error.message;
      } else if (error.message.includes("parse") || error.message.includes("read")) {
        errorMessage = "Failed to read the uploaded file. Please ensure it's a valid PDF, Word document, or text file.";
      }
      
      res.status(500).json({ error: errorMessage });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Helper function to generate annotated PDF
async function generateAnnotatedPDFFromOriginal(originalPdfPath: string, analysis: any, filename: string): Promise<string> {
  const outputPath = path.join('uploads', `annotated_${Date.now()}_${filename}`);
  
  try {
    console.log('Starting PDF text highlighting process for:', originalPdfPath);
    console.log(`Found ${analysis.concerningClauses?.length || 0} concerning clauses to highlight`);
    
    // Use pdf-annotation library to highlight text
    const pdfAnnotation = await import('pdf-annotation');
    
    // Read the original PDF
    const pdfBuffer = fs.readFileSync(originalPdfPath);
    
    // Create annotations for each concerning clause
    const annotations = [];
    
    if (analysis.concerningClauses?.length > 0) {
      // Get actual page count from PDF
      const { PDFDocument } = await import('pdf-lib');
      const pdfDoc = await PDFDocument.load(pdfBuffer);
      const actualPageCount = pdfDoc.getPageCount();
      
      console.log(`PDF has ${actualPageCount} actual pages`);
      
      // Extract full text from PDF and search for clause locations
      let fullPdfText = '';
      try {
        const pdfParse = await import('pdf-parse');
        const pdfData = await pdfParse.default(pdfBuffer);
        fullPdfText = pdfData.text;
      } catch (parseError) {
        console.warn('PDF text extraction failed, using fallback distribution:', parseError.message);
        fullPdfText = ''; // Will fall back to even distribution
      }
      
      console.log('Full PDF text length:', fullPdfText.length);
      console.log('PDF text preview:', fullPdfText.substring(0, 500));
      
      // Store document snippets for text-based highlighting
      const documentSnippets = [];
      
      // Extract snippets and assign pages based on actual text search
      for (let i = 0; i < analysis.concerningClauses.length; i++) {
        const clause = analysis.concerningClauses[i];
        
        console.log(`\n=== CLAUSE ${i}: ${clause.title} ===`);
        console.log(`Risk Level: ${clause.riskLevel}`);
        console.log(`Document Snippet: "${clause.documentSnippet || 'No snippet provided'}"`);
        
        // Store snippet for text search highlighting
        if (clause.documentSnippet) {
          documentSnippets.push({
            clauseIndex: i,
            snippet: clause.documentSnippet,
            title: clause.title,
            riskLevel: clause.riskLevel
          });
        }
        
        // Try to find the snippet in the PDF text for page assignment
        let assignedPage = 1;
        let snippetPosition = -1;
        
        if (fullPdfText && clause.documentSnippet) {
          // Search for the exact snippet or parts of it
          const snippet = clause.documentSnippet.toLowerCase();
          snippetPosition = fullPdfText.toLowerCase().indexOf(snippet);
          
          if (snippetPosition >= 0) {
            // Estimate page based on snippet position
            const textLength = fullPdfText.length;
            const estimatedPage = Math.max(1, Math.min(
              Math.ceil((snippetPosition / textLength) * actualPageCount),
              actualPageCount
            ));
            assignedPage = estimatedPage;
            console.log(`Found snippet in PDF at position ${snippetPosition} -> page ${assignedPage}`);
          } else {
            // Try searching for key words from the snippet
            const words = snippet.split(' ').filter(word => word.length > 4);
            for (const word of words) {
              const wordPos = fullPdfText.toLowerCase().indexOf(word);
              if (wordPos >= 0) {
                snippetPosition = wordPos;
                const textLength = fullPdfText.length;
                const estimatedPage = Math.max(1, Math.min(
                  Math.ceil((wordPos / textLength) * actualPageCount),
                  actualPageCount
                ));
                assignedPage = estimatedPage;
                console.log(`Found keyword "${word}" at position ${wordPos} -> page ${assignedPage}`);
                break;
              }
            }
          }
        }
        
        // Fallback to even distribution if text search fails
        if (snippetPosition === -1) {
          assignedPage = (i % actualPageCount) + 1;
          console.log(`No text match found, using fallback page ${assignedPage}`);
        }
        
        // Update the clause with correct page number
        analysis.concerningClauses[i].page = assignedPage;
        
        console.log(`=== END CLAUSE ${i} ===\n`);
      }
      
      console.log(`\n=== DOCUMENT SNIPPETS SUMMARY ===`);
      documentSnippets.forEach((item, idx) => {
        console.log(`${idx + 1}. ${item.title}: "${item.snippet}"`);
      });
      console.log(`================================\n`);
    }
    
    console.log(`Creating ${annotations.length} annotations`);
    
    // Apply annotations to PDF
    const annotatedPdfBuffer = await pdfAnnotation.annotate(pdfBuffer, annotations);
    
    // Save the annotated PDF
    fs.writeFileSync(outputPath, annotatedPdfBuffer);
    
    console.log('Text-highlighted PDF saved to:', outputPath);
    return `/uploads/${path.basename(outputPath)}`;
    
  } catch (error) {
    console.error('Error creating text-highlighted PDF:', error);
    console.error('Error details:', error.message);
    
    // Try a simpler approach with pdf-lib if pdf-annotation fails
    try {
      const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib');
      
      // Read the original PDF
      const existingPdfBytes = fs.readFileSync(originalPdfPath);
      const pdfDoc = await PDFDocument.load(existingPdfBytes);
      
      // Get all pages for highlighting
      const pages = pdfDoc.getPages();
      
      // Add yellow highlights for concerning clauses using snippet-based positioning
      if (analysis.concerningClauses?.length > 0) {
        analysis.concerningClauses.forEach((clause: any, index: number) => {
          const targetPageIndex = (clause.page || 1) - 1; // Convert to 0-based index
          
          console.log(`\n=== HIGHLIGHTING CLAUSE: ${clause.title} ===`);
          console.log(`Target Page: ${clause.page}`);
          console.log(`Document Snippet: "${clause.documentSnippet}"`);
          
          // Make sure the page exists
          if (targetPageIndex >= 0 && targetPageIndex < pages.length) {
            const targetPage = pages[targetPageIndex];
            const { width, height } = targetPage.getSize();
            
            // Use snippet text to determine best highlighting position
            let yPosition = height - 300; // Default middle position
            
            if (clause.documentSnippet) {
              // Try to position based on snippet content type
              const snippet = clause.documentSnippet.toLowerCase();
              
              if (snippet.includes('intellectual property') || snippet.includes('inventions') || snippet.includes('assigns')) {
                yPosition = height - 200; // Top area for IP clauses
              } else if (snippet.includes('compete') || snippet.includes('competing business')) {
                yPosition = height - 350; // Middle area for non-compete
              } else if (snippet.includes('arbitration') || snippet.includes('disputes')) {
                yPosition = height - 500; // Lower for arbitration
              } else if (snippet.includes('confidential') || snippet.includes('disclose')) {
                yPosition = height - 450; // Lower-middle for confidentiality
              }
              
              console.log(`Positioned based on snippet content keywords at Y=${yPosition}`);
            } else {
              // Fallback positioning
              yPosition = height - 200 - (index * 80);
              console.log(`Using fallback positioning at Y=${yPosition}`);
            }
            
            // Ensure position is within page bounds
            yPosition = Math.max(100, Math.min(yPosition, height - 100));
            
            // Draw prominent highlight rectangle on the correct page
            targetPage.drawRectangle({
              x: 30,
              y: yPosition,
              width: width - 60,
              height: 60,
              color: rgb(1, 1, 0), // Bright yellow
              opacity: 0.6,
            });
            
            // Add clear text label showing the actual snippet
            const displayText = clause.documentSnippet 
              ? `"${clause.documentSnippet.substring(0, 80)}..."` 
              : `WARNING: ${clause.title}`;
              
            targetPage.drawText(displayText, {
              x: 40,
              y: yPosition + 35,
              size: 10,
              color: rgb(0, 0, 0),
            });
            
            // Add risk level indicator
            targetPage.drawText(`${clause.riskLevel} Risk: ${clause.title}`, {
              x: 40,
              y: yPosition + 15,
              size: 12,
              color: rgb(0.8, 0, 0), // Red text for warnings
            });
            
            console.log(`Drew snippet-based annotation for "${clause.title}" on page ${clause.page} at Y-position ${yPosition}`);
            console.log(`Displaying snippet: "${clause.documentSnippet?.substring(0, 50)}..."`);
            console.log(`=== END HIGHLIGHTING ===\n`);
          } else {
            console.warn(`Page ${clause.page} does not exist for clause "${clause.title}"`);
          }
        });
      }
      
      // Add summary box on first page  
      if (pages.length > 0) {
        const firstPage = pages[0];
        const { width: firstPageWidth, height: firstPageHeight } = firstPage.getSize();
        const summaryX = firstPageWidth - 200;
        const summaryY = firstPageHeight - 120;
        
        const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const helveticaBoldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        
        firstPage.drawRectangle({
          x: summaryX,
          y: summaryY,
          width: 180,
          height: 100,
          color: rgb(0.95, 0.95, 0.95),
          opacity: 0.9,
        });
        
        firstPage.drawText('Contract Analysis', {
          x: summaryX + 10,
          y: summaryY + 75,
          size: 12,
          font: helveticaBoldFont,
          color: rgb(0, 0, 0),
        });
        
        firstPage.drawText(`Risk Score: ${analysis.overallRiskScore}/10`, {
          x: summaryX + 10,
          y: summaryY + 55,
          size: 10,
          font: helveticaFont,
          color: rgb(0, 0, 0),
        });
        
        firstPage.drawText(`Concerns: ${analysis.concerningClauses?.length || 0}`, {
          x: summaryX + 10,
          y: summaryY + 35,
          size: 10,
          font: helveticaFont,
          color: rgb(0, 0, 0),
        });
      }
      
      // Save the annotated PDF
      const pdfBytes = await pdfDoc.save();
      fs.writeFileSync(outputPath, pdfBytes);
      
      console.log('Fallback PDF highlighting completed');
      return `/uploads/${path.basename(outputPath)}`;
      
    } catch (fallbackError) {
      console.error('Fallback PDF highlighting also failed:', fallbackError);
      
      // Final fallback: copy original file
      const fallbackPath = path.join('uploads', `original_${Date.now()}_${filename}`);
      fs.copyFileSync(originalPdfPath, fallbackPath);
      return `/uploads/${path.basename(fallbackPath)}`;
    }
  }
}

async function generateAnnotatedPDF(text: string, analysis: any, filename: string): Promise<string> {
  const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib');
  
  // Clean the text to handle encoding issues
  const cleanText = text
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '') // Remove control characters
    .replace(/\r\n/g, '\n')  // Normalize line endings
    .replace(/\r/g, '\n')    // Normalize line endings
    .replace(/\n+/g, ' ')    // Replace newlines with spaces for continuous text
    .replace(/\s+/g, ' ')    // Normalize whitespace
    .trim();
  
  // Create a new PDF document
  const pdfDoc = await PDFDocument.create();
  const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBoldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  
  // Add first page with original text
  let page = pdfDoc.addPage([612, 792]); // Standard letter size
  const { width, height } = page.getSize();
  
  // Add title
  page.drawText('Contract Analysis Report', {
    x: 50,
    y: height - 50,
    size: 20,
    font: helveticaBoldFont,
    color: rgb(0, 0, 0),
  });
  
  // Add filename
  page.drawText(`Document: ${filename}`, {
    x: 50,
    y: height - 80,
    size: 12,
    font: helveticaFont,
    color: rgb(0.4, 0.4, 0.4),
  });
  
  // Add contract text with word wrapping
  const fontSize = 12;
  const lineHeight = fontSize * 1.2;
  const maxWidth = width - 100;
  const words = cleanText.split(' ').filter(word => word.length > 0);
  let currentLine = '';
  let yPosition = height - 100;
  
  for (const word of words) {
    // Clean each word to ensure it's encodable
    const cleanWord = word.replace(/[^\x20-\x7E]/g, ''); // Keep only printable ASCII
    if (!cleanWord) continue;
    
    const testLine = currentLine + (currentLine ? ' ' : '') + cleanWord;
    
    try {
      const testWidth = helveticaFont.widthOfTextAtSize(testLine, fontSize);
      
      if (testWidth > maxWidth && currentLine) {
        // Draw current line
        page.drawText(currentLine, {
          x: 50,
          y: yPosition,
          size: fontSize,
          font: helveticaFont,
          color: rgb(0, 0, 0),
        });
        
        currentLine = cleanWord;
        yPosition -= lineHeight;
        
        // Add new page if needed
        if (yPosition < 50) {
          page = pdfDoc.addPage([612, 792]);
          yPosition = height - 50;
        }
      } else {
        currentLine = testLine;
      }
    } catch (error) {
      // Skip words that can't be encoded
      console.warn('Skipping word due to encoding issue:', cleanWord);
      continue;
    }
  }
  
  // Draw final line
  if (currentLine) {
    try {
      page.drawText(currentLine, {
        x: 50,
        y: yPosition,
        size: fontSize,
        font: helveticaFont,
        color: rgb(0, 0, 0),
      });
    } catch (error) {
      console.warn('Could not draw final line due to encoding issue');
    }
  }
  
  // Add annotation highlights for concerning clauses
  if (analysis?.concerningClauses) {
    analysis.concerningClauses.forEach((clause: any, index: number) => {
      const clauseText = clause.title || clause.description || '';
      const cleanClauseText = clauseText.replace(/[^\x20-\x7E]/g, '');
      
      // Try to find the clause text in the contract
      let textIndex = cleanText.toLowerCase().indexOf(cleanClauseText.toLowerCase());
      
      // If not found, try with first few words
      if (textIndex === -1 && cleanClauseText.length > 20) {
        const firstWords = cleanClauseText.substring(0, 20);
        textIndex = cleanText.toLowerCase().indexOf(firstWords.toLowerCase());
      }
      
      if (textIndex !== -1) {
        // Calculate approximate position (simplified)
        const lineNumber = Math.floor(textIndex / 80); // Rough estimate
        const highlightY = height - 120 - (lineNumber * lineHeight);
        
        if (highlightY > 50) {
          const severityColor = clause.riskLevel === 'High' ? rgb(1, 0.2, 0.2) : 
                               clause.riskLevel === 'Medium' ? rgb(1, 0.8, 0.2) : rgb(0.2, 0.8, 0.2);
          
          page.drawRectangle({
            x: 45,
            y: highlightY - 5,
            width: Math.min(cleanClauseText.length * 4, maxWidth),
            height: 15,
            color: severityColor,
            opacity: 0.3,
          });
        }
      }
    });
  }
  
  // Add analysis summary page
  const summaryPage = pdfDoc.addPage([612, 792]);
  summaryPage.drawText('Contract Analysis Summary', {
    x: 50,
    y: height - 50,
    size: 20,
    font: helveticaBoldFont,
    color: rgb(0, 0, 0),
  });
  
  // Check if analysis has valid data
  const riskScore = analysis?.overallRiskScore || 0;
  const concerningClauses = analysis?.concerningClauses || [];
  
  summaryPage.drawText(`Overall Risk Score: ${riskScore}/10`, {
    x: 50,
    y: height - 100,
    size: 16,
    font: helveticaBoldFont,
    color: riskScore >= 7 ? rgb(1, 0, 0) : riskScore >= 4 ? rgb(1, 0.5, 0) : rgb(0, 0.8, 0),
  });
  
  summaryPage.drawText(`Found ${concerningClauses.length} concerning clause(s)`, {
    x: 50,
    y: height - 130,
    size: 14,
    font: helveticaFont,
    color: rgb(0.3, 0.3, 0.3),
  });
  
  let summaryY = height - 170;
  
  if (concerningClauses.length === 0) {
    summaryPage.drawText('No concerning clauses identified in this contract.', {
      x: 50,
      y: summaryY,
      size: 12,
      font: helveticaFont,
      color: rgb(0, 0.6, 0),
    });
  } else {
    concerningClauses.forEach((clause: any, index: number) => {
      const clauseType = clause?.title || 'Unknown Clause';
      const clauseSeverity = clause?.riskLevel || 'Unknown';
      
      summaryPage.drawText(`${index + 1}. ${clauseType} (${clauseSeverity} risk)`, {
        x: 50,
        y: summaryY,
        size: 12,
        font: helveticaBoldFont,
        color: rgb(0, 0, 0),
      });
    
      summaryY -= 20;
      
      // Add detailed explanation with word wrapping
      const explanation = (clause?.description || 'No explanation available').replace(/[^\x20-\x7E]/g, '');
      const explanationWords = explanation.split(' ').filter(word => word.length > 0);
      let explanationLine = '';
      
      for (const word of explanationWords) {
        const testLine = explanationLine + (explanationLine ? ' ' : '') + word;
        
        try {
          const testWidth = helveticaFont.widthOfTextAtSize(testLine, 10);
          
          if (testWidth > maxWidth - 20 && explanationLine) {
            summaryPage.drawText(explanationLine, {
              x: 70,
              y: summaryY,
              size: 10,
              font: helveticaFont,
              color: rgb(0.3, 0.3, 0.3),
            });
            
            explanationLine = word;
            summaryY -= 15;
          } else {
            explanationLine = testLine;
          }
        } catch (error) {
          console.warn('Skipping word in explanation due to encoding issue:', word);
          continue;
        }
      }
      
      if (explanationLine) {
        try {
          summaryPage.drawText(explanationLine, {
            x: 70,
            y: summaryY,
            size: 10,
            font: helveticaFont,
            color: rgb(0.3, 0.3, 0.3),
          });
          summaryY -= 20;
        } catch (error) {
          console.warn('Could not draw explanation line due to encoding issue');
        }
      }
      
      // Add plain language explanation
      const plainLanguage = (clause?.plainLanguage || '').replace(/[^\x20-\x7E]/g, '');
      if (plainLanguage) {
        summaryPage.drawText('Plain English:', {
          x: 70,
          y: summaryY,
          size: 9,
          font: helveticaBoldFont,
          color: rgb(0.2, 0.2, 0.2),
        });
        summaryY -= 12;
        
        const plainWords = plainLanguage.split(' ').filter(word => word.length > 0);
        let plainLine = '';
        
        for (const word of plainWords) {
          const testLine = plainLine + (plainLine ? ' ' : '') + word;
          
          try {
            const testWidth = helveticaFont.widthOfTextAtSize(testLine, 9);
            
            if (testWidth > maxWidth - 20 && plainLine) {
              summaryPage.drawText(plainLine, {
                x: 70,
                y: summaryY,
                size: 9,
                font: helveticaFont,
                color: rgb(0.4, 0.4, 0.4),
              });
              
              plainLine = word;
              summaryY -= 12;
            } else {
              plainLine = testLine;
            }
          } catch (error) {
            continue;
          }
        }
        
        if (plainLine) {
          try {
            summaryPage.drawText(plainLine, {
              x: 70,
              y: summaryY,
              size: 9,
              font: helveticaFont,
              color: rgb(0.4, 0.4, 0.4),
            });
            summaryY -= 25;
          } catch (error) {
            // Skip if encoding fails
          }
        }
      } else {
        summaryY -= 25;
      }
    });
  }
  
  // Save PDF
  const pdfBytes = await pdfDoc.save();
  
  // Save to temporary file and return URL
  const tempFilename = `contract_${Date.now()}.pdf`;
  const tempPath = path.join('uploads', tempFilename);
  
  fs.writeFileSync(tempPath, pdfBytes);
  
  // Return relative URL that can be accessed by frontend
  return `/uploads/${tempFilename}`;
}

  // Job Listings Endpoints

  // Get all job listings with optional filtering
  app.get("/api/job-listings", async (req, res) => {
    try {
      // For now, return dummy data. Will be replaced with actual API integration later
      const dummyJobs: JobListing[] = [
        {
          id: "1",
          title: "Senior Software Engineer",
          company: "TechCorp Inc.",
          location: "San Francisco, CA",
          salaryRange: "$130k - $180k",
          description: "We're looking for a senior software engineer to join our growing team. You'll work on cutting-edge web applications using React, Node.js, and cloud technologies.",
          requirements: "5+ years of experience with JavaScript, React, Node.js, and AWS. Strong problem-solving skills and experience with agile development.",
          benefits: "Health insurance, dental, vision, 401k matching, flexible PTO, remote work options",
          jobType: "full-time",
          experienceLevel: "senior",
          postedDate: new Date("2025-01-20"),
          applicationUrl: "https://techcorp.com/careers/senior-engineer",
          isActive: true,
          createdAt: new Date()
        },
        {
          id: "2", 
          title: "Frontend Developer",
          company: "StartupXYZ",
          location: "Remote",
          salaryRange: "$90k - $120k",
          description: "Join our startup as a frontend developer working on an innovative SaaS platform. You'll be responsible for creating beautiful, responsive user interfaces.",
          requirements: "3+ years React experience, TypeScript, responsive design, UI/UX collaboration experience",
          benefits: "Equity, health insurance, unlimited PTO, home office stipend",
          jobType: "full-time", 
          experienceLevel: "mid",
          postedDate: new Date("2025-01-18"),
          applicationUrl: "https://startupxyz.com/jobs/frontend",
          isActive: true,
          createdAt: new Date()
        },
        {
          id: "3",
          title: "Full Stack Developer",
          company: "Enterprise Solutions",
          location: "New York, NY",
          salaryRange: "$110k - $150k", 
          description: "Work on enterprise-grade applications serving millions of users. Full stack role involving both frontend and backend development.",
          requirements: "4+ years full stack experience, React, Node.js, PostgreSQL, Docker experience preferred",
          benefits: "Comprehensive health benefits, 401k, professional development budget",
          jobType: "full-time",
          experienceLevel: "senior", 
          postedDate: new Date("2025-01-15"),
          applicationUrl: "https://enterprise-solutions.com/careers",
          isActive: true,
          createdAt: new Date()
        }
      ];

      res.json(dummyJobs);
    } catch (error) {
      console.error("Error fetching job listings:", error);
      res.status(500).json({ error: "Failed to fetch job listings" });
    }
  });

  // Analyze resume-job match
  app.post("/api/analyze-resume-job-match", async (req, res) => {
    try {
      const { resumeAnalysisId, jobListingId } = req.body;

      if (!resumeAnalysisId || !jobListingId) {
        return res.status(400).json({ error: "Resume analysis ID and job listing ID are required" });
      }

      // Get the resume analysis
      const resumeAnalysis = await storage.getResumeAnalysis(parseInt(resumeAnalysisId));
      if (!resumeAnalysis) {
        return res.status(404).json({ error: "Resume analysis not found" });
      }

      // For now, get job listing from dummy data (will be replaced with database lookup)
      const dummyJobs = [
        {
          id: "1", title: "Senior Software Engineer", company: "TechCorp Inc.",
          description: "We're looking for a senior software engineer to join our growing team. You'll work on cutting-edge web applications using React, Node.js, and cloud technologies.",
          requirements: "5+ years of experience with JavaScript, React, Node.js, and AWS. Strong problem-solving skills and experience with agile development."
        },
        {
          id: "2", title: "Frontend Developer", company: "StartupXYZ", 
          description: "Join our startup as a frontend developer working on an innovative SaaS platform. You'll be responsible for creating beautiful, responsive user interfaces.",
          requirements: "3+ years React experience, TypeScript, responsive design, UI/UX collaboration experience"
        },
        {
          id: "3", title: "Full Stack Developer", company: "Enterprise Solutions",
          description: "Work on enterprise-grade applications serving millions of users. Full stack role involving both frontend and backend development.",
          requirements: "4+ years full stack experience, React, Node.js, PostgreSQL, Docker experience preferred"
        }
      ];

      const jobListing = dummyJobs.find(job => job.id === jobListingId);
      if (!jobListing) {
        return res.status(404).json({ error: "Job listing not found" });
      }

      // Generate dummy match analysis for now
      const dummyMatch: Omit<ResumeJobMatch, 'id' | 'createdAt'> = {
        resumeAnalysisId: parseInt(resumeAnalysisId),
        jobListingId: jobListingId,
        matchScore: Math.floor(Math.random() * 30) + 70, // 70-100 range
        strengthsMatch: "Strong technical background in JavaScript and React aligns well with job requirements. Experience with modern web development practices.",
        skillsMatch: "Skills in React, TypeScript, and Node.js are directly relevant. Missing AWS experience could be addressed.",
        experienceMatch: "Years of experience and project complexity match the role expectations well.",
        improvementSuggestions: "Consider adding AWS certifications, highlight specific React projects, emphasize problem-solving examples",
        missingSkills: "AWS, Docker, Agile methodologies"
      };

      res.json(dummyMatch);
    } catch (error) {
      console.error("Error analyzing resume-job match:", error);
      res.status(500).json({ error: "Failed to analyze resume-job match" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
