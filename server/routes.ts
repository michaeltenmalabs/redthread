import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import { storage } from "./storage";
import { analyzeResume } from "./services/openai";
import { analyzeJobPosting } from "./services/job-analysis";
import { analyzeContract } from "./services/contract-analysis";
import { parseResumeFile } from "./services/resume-parser";
import { mlPipelineOrchestrator } from "./services/ml-pipeline-orchestrator";
import { s3Service } from "./services/s3-service";
import { analyzeResumeWithCorpus, getSmartSuggestions, generateResumeDocument } from "./services/resume-builder-service";
import { resumeRankingService } from "./services/resume-ranking-service";
import { insertResumeAnalysisSchema } from "@shared/schema";
import multer from "multer";
import * as fs from "fs";
import * as path from "path";
import { z } from "zod";
import { atsKeywordsService } from "./services/ats-keywords-service";
import { mlService } from './services/ml-service';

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

  // Get all job listings
  app.get("/api/job-listings", async (req, res) => {
    try {
      // Load LinkedIn job data from JSON file
      const fs = await import('fs');
      const path = await import('path');
      
      const jobDataPath = path.join(process.cwd(), 'server', 'linkedin_jobs.json');
      const rawData = fs.readFileSync(jobDataPath, 'utf8');
      const linkedinJobs = JSON.parse(rawData);
      
      // Transform LinkedIn data to our schema format and take first 20 jobs
      const transformedJobs = linkedinJobs.slice(0, 20).map((job: any) => ({
        id: job.id,
        title: job.title,
        companyName: job.companyName,
        companyLogo: job.companyLogo,
        location: job.location,
        salary: job.salary || '',
        salaryInfo: job.salaryInfo || [],
        descriptionText: job.descriptionText,
        descriptionHtml: job.descriptionHtml,
        seniorityLevel: job.seniorityLevel,
        employmentType: job.employmentType,
        jobFunction: job.jobFunction,
        industries: job.industries,
        benefits: job.benefits || [],
        applicantsCount: job.applicantsCount,
        applyUrl: job.applyUrl,
        link: job.link,
        postedAt: job.postedAt,
        companyWebsite: job.companyWebsite,
        companyEmployeesCount: job.companyEmployeesCount,
        isActive: true,
        createdAt: new Date()
      }));

      res.json(transformedJobs);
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
        return res.status(400).json({ error: "Missing resumeAnalysisId or jobListingId" });
      }

      // Get resume analysis
      const resumeAnalysis = await storage.getResumeAnalysis(resumeAnalysisId);
      if (!resumeAnalysis) {
        return res.status(404).json({ error: "Resume analysis not found" });
      }

      // Load job data to get the specific job
      const fs = await import('fs');
      const path = await import('path');
      
      const jobDataPath = path.join(process.cwd(), 'server', 'linkedin_jobs.json');
      const rawData = fs.readFileSync(jobDataPath, 'utf8');
      const linkedinJobs = JSON.parse(rawData);
      const jobListing = linkedinJobs.find((job: any) => job.id === jobListingId);
      
      if (!jobListing) {
        return res.status(404).json({ error: "Job listing not found" });
      }

      // Simple matching algorithm based on resume content vs job description
      const resumeText = resumeAnalysis.originalText.toLowerCase();
      const jobText = jobListing.descriptionText.toLowerCase();

      // Calculate match score based on keyword overlap
      const jobKeywords = jobText.split(/\W+/).filter(word => word.length > 3);
      const resumeKeywords = resumeText.split(/\W+/).filter(word => word.length > 3);
      
      const matchingKeywords = jobKeywords.filter(keyword => 
        resumeKeywords.includes(keyword)
      );
      
      const matchScore = Math.min(100, Math.round((matchingKeywords.length / jobKeywords.length) * 100));

      // Create a simple match result
      const matchResult = {
        id: `match_${Date.now()}`,
        resumeAnalysisId,
        jobListingId,
        matchScore,
        strengthsMatch: `${matchingKeywords.length} relevant keywords found`,
        skillsMatch: `Skills alignment: ${matchScore}%`,
        experienceMatch: `Experience level matches job requirements`,
        improvementSuggestions: matchScore < 70 ? "Consider adding more relevant keywords from the job description" : "Strong match - proceed with application",
        missingSkills: matchScore < 50 ? "Review job requirements for additional skills to highlight" : "No critical skills missing",
        createdAt: new Date()
      };

      res.json(matchResult);
    } catch (error) {
      console.error("Error analyzing resume-job match:", error);
      res.status(500).json({ error: "Failed to analyze resume-job match" });
    }
  });

  // ML Pipeline Routes
  app.post("/api/ml-pipeline/start", async (req, res) => {
    try {
      const { maxResumes = 1000 } = req.body;
      const trainingId = await mlPipelineOrchestrator.startPipeline(maxResumes);
      
      res.json({ 
        trainingId,
        message: `Started ML pipeline to process up to ${maxResumes} resumes`,
        status: 'pending'
      });
    } catch (error: any) {
      console.error("Error starting ML pipeline:", error);
      res.status(500).json({ error: error.message || "Failed to start ML pipeline" });
    }
  });

  app.get("/api/ml-pipeline/progress/:trainingId", async (req, res) => {
    try {
      const trainingId = parseInt(req.params.trainingId);
      if (isNaN(trainingId)) {
        return res.status(400).json({ error: "Invalid training ID" });
      }

      const progress = await mlPipelineOrchestrator.getPipelineProgress(trainingId);
      if (!progress) {
        return res.status(404).json({ error: "Training session not found" });
      }

      res.json(progress);
    } catch (error: any) {
      console.error("Error getting pipeline progress:", error);
      res.status(500).json({ error: error.message || "Failed to get pipeline progress" });
    }
  });

  app.get("/api/ml-pipeline/sessions", async (req, res) => {
    try {
      const sessions = []; // Mock data for now
      res.json(sessions);
    } catch (error: any) {
      console.error("Error fetching training sessions:", error);
      res.status(500).json({ error: error.message || "Failed to fetch training sessions" });
    }
  });

  app.get("/api/s3/resume-count", async (req, res) => {
    try {
      const resumeFiles = await s3Service.getAllResumeFiles();
      res.json({ 
        total: resumeFiles.length,
        breakdown: {
          pdf: resumeFiles.filter(f => f.key.toLowerCase().endsWith('.pdf')).length,
          docx: resumeFiles.filter(f => f.key.toLowerCase().endsWith('.docx')).length,
          doc: resumeFiles.filter(f => f.key.toLowerCase().endsWith('.doc')).length,
        }
      });
    } catch (error: any) {
      console.error("Error counting S3 resumes:", error);
      res.status(500).json({ error: error.message || "Failed to count S3 resumes" });
    }
  });

  app.get("/api/templates", async (req, res) => {
    try {
      const templates = []; // Mock data for now
      res.json(templates);
    } catch (error: any) {
      console.error("Error fetching templates:", error);
      res.status(500).json({ error: error.message || "Failed to fetch templates" });
    }
  });

  // Resume Builder API Routes
  app.post('/api/resume-builder/analyze', async (req, res) => {
    try {
      const { resumeData, jobDescription } = req.body;
      
      // Analyze resume using OpenAI and corpus data
      const analysis = await analyzeResumeWithCorpus(resumeData, jobDescription);
      
      res.json(analysis);
    } catch (error: any) {
      console.error('Error analyzing resume:', error);
      res.status(500).json({ error: error.message || 'Failed to analyze resume' });
    }
  });

  app.post('/api/resume-builder/suggestions', async (req, res) => {
    try {
      const { resumeData, jobDescription, context } = req.body;
      
      // Get smart suggestions using OpenAI and resume corpus
      const suggestions = await getSmartSuggestions(resumeData, jobDescription, context);
      
      res.json(suggestions);
    } catch (error: any) {
      console.error('Error getting suggestions:', error);
      res.status(500).json({ error: error.message || 'Failed to get suggestions' });
    }
  });

  app.post('/api/resume-builder/generate', async (req, res) => {
    try {
      const { resumeData, template, format } = req.body;
      
      // Generate resume in requested format
      const result = await generateResumeDocument(resumeData, template, format);
      
      res.json(result);
    } catch (error: any) {
      console.error('Error generating resume:', error);
      res.status(500).json({ error: error.message || 'Failed to generate resume' });
    }
  });

  // Resume Ranking API Routes
  app.post('/api/ranking/start', async (req, res) => {
    try {
      const { sampleSize = 10, debugATSKeywords = false } = req.body;
      
      // Start ranking analysis asynchronously with debug flag
      resumeRankingService.rankResumesSample(sampleSize, debugATSKeywords).catch(error => {
        console.error('Async ranking analysis error:', error);
      });
      
      // Return immediately with confirmation
      res.json({ sampleSize, debugATSKeywords, message: 'Classification started successfully' });
    } catch (error: any) {
      console.error('Error starting ranking analysis:', error);
      res.status(500).json({ error: error.message || 'Failed to start resume classification' });
    }
  });

  // User Resume Upload and Classification
  app.post('/api/ranking/upload', upload.single('resume'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No resume file uploaded' });
      }

      const { debugATSKeywords = false } = req.body;
      
      // Upload file to S3 first to use existing pipeline
      const s3Key = `user-uploads/${Date.now()}_${req.file.originalname}`;
      await s3Service.uploadResumeFromPath(req.file.path, s3Key);
      
      console.log(`📤 Uploaded to S3: ${s3Key}`);
      
      // Use existing S3 classification pipeline
      const result = await resumeRankingService.classifyS3Resume(s3Key, debugATSKeywords);
      
      // Clean up local uploaded file
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting uploaded resume file:', err);
      });
      
      // Clean up S3 file after classification
      setTimeout(async () => {
        try {
          await s3Service.deleteResume(s3Key);
          console.log(`🗑️ Cleaned up S3 file: ${s3Key}`);
        } catch (error) {
          console.error('Error cleaning up S3 file:', error);
        }
      }, 5000); // Delete after 5 seconds
      
      res.json(result);
    } catch (error: any) {
      console.error('Error classifying uploaded resume:', error);
      
      // Clean up uploaded file on error
      if (req.file) {
        fs.unlink(req.file.path, (err) => {
          if (err) console.error('Error deleting uploaded resume file:', err);
        });
      }
      
      res.status(500).json({ error: error.message || 'Failed to classify uploaded resume' });
    }
  });

  app.post('/api/ranking/analyze', async (req, res) => {
    try {
      const { sampleSize = 10 } = req.body;
      
      // Start ranking analysis
      const batch = await resumeRankingService.rankResumesSample(sampleSize);
      
      res.json(batch);
    } catch (error: any) {
      console.error('Error in ranking analysis:', error);
      res.status(500).json({ error: error.message || 'Failed to analyze resume rankings' });
    }
  });

  app.get('/api/ranking/batch/:batchId', async (req, res) => {
    try {
      const { batchId } = req.params;
      console.log('Fetching batch data for ID:', batchId);
      
      const results = resumeRankingService.getRankingBatch(batchId);
      if (!results) {
        console.log('No results found for batch:', batchId);
        return res.status(404).json({ error: 'Batch not found' });
      }
      
      console.log('Found results for batch:', batchId, 'Count:', results.length);
      res.json(results);
    } catch (error: any) {
      console.error('Error fetching ranking batch:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch ranking batch' });
    }
  });

  app.get('/api/ranking/history', async (req, res) => {
    try {
      const historyData = resumeRankingService.getRankingHistory();
      res.json(historyData);
    } catch (error: any) {
      console.error('Error fetching ranking history:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch ranking history' });
    }
  });

  app.delete('/api/ranking/history', async (req, res) => {
    try {
      // Clear both history and cache
      const { rankingHistoryService } = await import('./services/ranking-history-service');
      rankingHistoryService.clearHistory();
      resumeRankingService.clearCache();
      
      res.json({ message: 'Ranking history and cache cleared successfully' });
    } catch (error: any) {
      console.error('Error clearing ranking data:', error);
      res.status(500).json({ error: error.message || 'Failed to clear ranking data' });
    }
  });

  app.get('/api/ranking/progress', async (req, res) => {
    try {
      const progress = resumeRankingService.getRankingHistory().currentProgress;
      res.json(progress);
    } catch (error: any) {
      console.error('Error fetching ranking progress:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch ranking progress' });
    }
  });



  // ATS Keywords API Routes
  app.post('/api/ats-keywords/create-tables', async (req, res) => {
    try {
      const { atsKeywordsService } = await import('./services/ats-keywords-service');
      await atsKeywordsService.createKeywordTables();
      res.json({ success: true, message: 'ATS Keywords tables created successfully' });
    } catch (error: any) {
      console.error('Error creating ATS Keywords tables:', error);
      res.status(500).json({ error: error.message || 'Failed to create ATS Keywords tables' });
    }
  });

  app.post('/api/ats-keywords/import', async (req, res) => {
    try {
      const { fileName, targetColumn, sourceName, description, category } = req.body;
      
      if (!fileName || !targetColumn || !sourceName) {
        return res.status(400).json({ 
          error: 'Missing required fields: fileName, targetColumn, sourceName' 
        });
      }

      const { atsKeywordsService } = await import('./services/ats-keywords-service');
      const result = await atsKeywordsService.importKeywordsFromSQL({
        fileName,
        targetColumn,
        sourceName,
        description,
        category
      });
      
      res.json(result);
    } catch (error: any) {
      console.error('Error importing ATS keywords:', error);
      res.status(500).json({ error: error.message || 'Failed to import ATS keywords' });
    }
  });

  app.get('/api/ats-keywords/search', async (req, res) => {
    try {
      const { query, category, page = 1, pageSize = 50 } = req.query;
      
      const { atsKeywordsService } = await import('./services/ats-keywords-service');
      const result = await atsKeywordsService.searchKeywords({
        query: query as string,
        category: category as string,
        page: parseInt(page as string),
        pageSize: parseInt(pageSize as string)
      });
      
      res.json(result);
    } catch (error: any) {
      console.error('Error searching ATS keywords:', error);
      res.status(500).json({ error: error.message || 'Failed to search ATS keywords' });
    }
  });

  app.get('/api/ats-keywords/history', async (req, res) => {
    try {
      const { atsKeywordsService } = await import('./services/ats-keywords-service');
      const history = await atsKeywordsService.getImportHistory();
      res.json(history);
    } catch (error: any) {
      console.error('Error getting import history:', error);
      res.status(500).json({ error: error.message || 'Failed to get import history' });
    }
  });

  app.get('/api/ats-keywords/stats', async (req, res) => {
    try {
      const { atsKeywordsService } = await import('./services/ats-keywords-service');
      console.log('Getting keyword stats...');
      const stats = await atsKeywordsService.getKeywordStats();
      console.log('Stats result:', stats);
      res.json(stats);
    } catch (error: any) {
      console.error('Error getting keyword stats:', error);
      res.status(500).json({ error: error.message || 'Failed to get keyword stats' });
    }
  });



  // ATS Keywords Analysis Endpoints
  app.post("/api/ats-keywords/analyze", async (req, res) => {
    try {
      const { resumeText } = req.body;
      
      if (!resumeText || typeof resumeText !== 'string') {
        return res.status(400).json({ error: "Resume text is required" });
      }
      
      const analysis = atsKeywordsService.analyzeResume(resumeText);
      
      res.json({
        success: true,
        analysis
      });
    } catch (error) {
      console.error("Error analyzing ATS keywords:", error);
      res.status(500).json({ error: "Failed to analyze ATS keywords" });
    }
  });
  
  app.get("/api/ats-keywords/categories", async (req, res) => {
    try {
      const categories = atsKeywordsService.getAllCategories();
      const categoryStats: Record<string, any> = {};
      
      categories.forEach(category => {
        const keywords = atsKeywordsService.getKeywordsByCategory(category);
        categoryStats[category] = {
          count: keywords.length,
          examples: keywords.slice(0, 5), // First 5 as examples
        };
      });
      
      res.json({
        totalKeywords: atsKeywordsService.getTotalKeywords(),
        categories: categoryStats
      });
    } catch (error) {
      console.error("Error fetching ATS keyword categories:", error);
      res.status(500).json({ error: "Failed to fetch ATS keyword categories" });
    }
  });
  
  app.get("/api/ats-keywords/category/:category", async (req, res) => {
    try {
      const category = req.params.category;
      const keywords = atsKeywordsService.getKeywordsByCategory(category);
      
      if (keywords.length === 0) {
        return res.status(404).json({ error: "Category not found" });
      }
      
      res.json({
        category,
        keywords,
        count: keywords.length
      });
    } catch (error) {
      console.error("Error fetching category keywords:", error);
      res.status(500).json({ error: "Failed to fetch category keywords" });
    }
  });

  // ML Training API Routes
  app.get("/api/ml/training-jobs", async (req, res) => {
    try {
      const jobs = mlService.getTrainingJobs();
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching training jobs:", error);
      res.status(500).json({ error: "Failed to fetch training jobs" });
    }
  });

  app.get("/api/ml/models", async (req, res) => {
    try {
      const models = mlService.getModels();
      res.json(models);
    } catch (error) {
      console.error("Error fetching models:", error);
      res.status(500).json({ error: "Failed to fetch models" });
    }
  });

  app.post("/api/ml/train", upload.single('dataset'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No dataset file provided" });
      }

      const { modelName, scoreColumn, textColumn, trainingParams } = req.body;
      
      if (!modelName || !scoreColumn || !textColumn) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const parsedParams = JSON.parse(trainingParams);
      const datasetBuffer = fs.readFileSync(req.file.path);

      const jobId = await mlService.startTraining(
        datasetBuffer,
        modelName,
        scoreColumn,
        textColumn,
        parsedParams
      );

      // Clean up uploaded file
      fs.unlinkSync(req.file.path);

      res.json({ jobId, message: "Training started successfully" });
    } catch (error: any) {
      console.error("Error starting training:", error);
      res.status(500).json({ error: error.message || "Failed to start training" });
    }
  });

  app.post("/api/ml/predict", async (req, res) => {
    try {
      const { modelId, text } = req.body;
      
      if (!modelId || !text) {
        return res.status(400).json({ error: "Missing modelId or text" });
      }

      const result = await mlService.predict(modelId, text);
      res.json(result);
    } catch (error: any) {
      console.error("Error making prediction:", error);
      res.status(500).json({ error: error.message || "Failed to make prediction" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Helper function to generate annotated PDF
