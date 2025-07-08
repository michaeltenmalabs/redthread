import { pgTable, text, serial, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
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

// Job Analysis Schema
export const jobAnalysisItemSchema = z.object({
  title: z.string(),
  description: z.string(),
});

export const compBenchmarkSchema = z.object({
  range: z.string(),
  source: z.string(),
  notes: z.string().optional(),
});

export const jobAnalysisSchema = z.object({
  overallScore: z.number().min(0).max(10),
  strengths: z.array(jobAnalysisItemSchema),
  concerns: z.array(jobAnalysisItemSchema),
  questionsToAsk: z.array(z.string()),
  compBenchmark: compBenchmarkSchema.optional(),
});

export type JobAnalysisResult = z.infer<typeof jobAnalysisSchema>;
export type JobAnalysisItem = z.infer<typeof jobAnalysisItemSchema>;
export type CompBenchmark = z.infer<typeof compBenchmarkSchema>;

// Contract Analysis Schema
export const concerningClauseSchema = z.object({
  title: z.string(),
  description: z.string(),
  riskLevel: z.enum(["High", "Medium", "Low"]),
  plainLanguage: z.string(),
});

export const jurisdictionalNoteSchema = z.object({
  jurisdiction: z.string(),
  implications: z.string(),
  enforceability: z.enum(["Likely Enforceable", "Questionable", "Likely Unenforceable"]),
});

export const contractAnalysisSchema = z.object({
  overallRiskScore: z.number().min(0).max(10),
  concerningClauses: z.array(concerningClauseSchema),
  jurisdictionalNotes: z.array(jurisdictionalNoteSchema),
  questionsToAsk: z.array(z.string()),
  summary: z.string(),
});

export type ContractAnalysisResult = z.infer<typeof contractAnalysisSchema>;
export type ConcerningClause = z.infer<typeof concerningClauseSchema>;
export type JurisdictionalNote = z.infer<typeof jurisdictionalNoteSchema>;
