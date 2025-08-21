import { pgTable, text, varchar, serial, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const resumeAnalyses = pgTable("resume_analyses", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  originalText: text("original_text").notNull(),
  targetJob: text("target_job"),
  overallScore: integer("overall_score").notNull(),
  atsScore: integer("ats_score").notNull(),
  matchScore: integer("match_score").notNull(),
  strengths: json("strengths").$type<AnalysisItem[]>().notNull(),
  weaknesses: json("weaknesses").$type<AnalysisItem[]>().notNull(),
  improvements: json("improvements").$type<ImprovementItem[]>().notNull(),
  atsRisks: json("ats_risks").$type<string[]>().notNull(),
  atsMitigation: json("ats_mitigation").$type<string[]>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const analysisItemSchema = z.object({
  title: z.string(),
  description: z.string(),
});

export const improvementItemSchema = z.object({
  title: z.string(),
  description: z.string(),
  impact: z.enum(["High Impact", "Medium Impact", "Low Impact"]),
});

export const atsBreakdownSchema = z.object({
  keywordScore: z.number().min(0).max(40),
  formatScore: z.number().min(0).max(25),
  structureScore: z.number().min(0).max(20),
  contactScore: z.number().min(0).max(10),
  contentScore: z.number().min(0).max(5),
});

export const resumeAnalysisSchema = z.object({
  overallScore: z.number().min(0).max(100),
  atsScore: z.number().min(0).max(100),
  matchScore: z.number().min(0).max(100),
  atsBreakdown: atsBreakdownSchema.optional(),
  strengths: z.array(analysisItemSchema),
  weaknesses: z.array(analysisItemSchema),
  improvements: z.array(improvementItemSchema),
  atsRisks: z.array(z.string()),
  atsMitigation: z.array(z.string()),
});

export const insertResumeAnalysisSchema = createInsertSchema(resumeAnalyses).omit({
  id: true,
  createdAt: true,
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type ResumeAnalysis = typeof resumeAnalyses.$inferSelect;
export type InsertResumeAnalysis = z.infer<typeof insertResumeAnalysisSchema>;
export type AnalysisItem = z.infer<typeof analysisItemSchema>;
export type ImprovementItem = z.infer<typeof improvementItemSchema>;
export type ResumeAnalysisResult = z.infer<typeof resumeAnalysisSchema>;

// Additional schemas for job and contract analysis
export const jobAnalysisSchema = z.object({
  qualityScore: z.number().min(0).max(10),
  compensationAnalysis: z.object({
    salaryMentioned: z.boolean(),
    salaryRange: z.string().optional(),
    benefitsMentioned: z.boolean(),
    marketRate: z.string().optional()
  }),
  redFlags: z.array(z.string()),
  positiveSignals: z.array(z.string()),
  concerns: z.array(z.string()),
  interviewQuestions: z.array(z.string()),
  overallAssessment: z.string()
});

export const contractAnalysisSchema = z.object({
  riskScore: z.number().min(0).max(10),
  concerningClauses: z.array(z.object({
    clause: z.string(),
    risk: z.enum(['Low', 'Medium', 'High']),
    explanation: z.string()
  })),
  jurisdiction: z.string(),
  keyTerms: z.array(z.object({
    term: z.string(),
    explanation: z.string()
  })),
  negotiationQuestions: z.array(z.string()),
  overallAssessment: z.string()
});

export type JobAnalysisResult = z.infer<typeof jobAnalysisSchema>;
export type ContractAnalysisResult = z.infer<typeof contractAnalysisSchema>;