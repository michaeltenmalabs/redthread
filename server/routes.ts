import type { Express } from "express";
import { createServer, type Server } from "http";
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

  const httpServer = createServer(app);
  return httpServer;
}
