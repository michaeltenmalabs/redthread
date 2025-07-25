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
  documentSnippet: z.string().optional(),
  page: z.number().optional(),
  x: z.number().optional(),
  y: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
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

// Resume Database Schema for 8,600 resumes
export const resumeDatabase = pgTable("resume_database", {
  id: varchar("id").primaryKey().notNull(),
  name: varchar("name"),
  email: varchar("email"),
  phone: varchar("phone"),
  address: varchar("address"),
  salary: varchar("salary"), // Keep as varchar since format unknown
  resumeText: text("resume_text").notNull(),
  position: varchar("position"),
  stage: varchar("stage"), // hired, rejected, interview, etc.
  source: varchar("source"),
  date: varchar("date"), // Keep as varchar since format unknown
  
  // Calculated fields for ranking
  salaryNumeric: integer("salary_numeric"), // Parsed salary for calculations
  qualityScore: integer("quality_score"), // AI-calculated quality (0-100)
  rankScore: integer("rank_score"), // Final calculated rank (0-100)
  positionLevel: varchar("position_level"), // entry, mid, senior, executive
  keySkills: text("key_skills").array(), // Extracted key skills
  keywordDensity: integer("keyword_density"), // Keyword richness score
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const resumeReferenceTemplates = pgTable("resume_reference_templates", {
  id: varchar("id").primaryKey().notNull(),
  position: varchar("position").notNull(),
  positionLevel: varchar("position_level").notNull(),
  averageSalary: integer("average_salary"),
  topResumes: text("top_resumes").array(), // IDs of top ranked resumes
  commonKeywords: text("common_keywords").array(),
  successPatterns: text("success_patterns").array(),
  salaryRange: varchar("salary_range"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type ResumeDatabase = typeof resumeDatabase.$inferSelect;
export type InsertResumeDatabase = typeof resumeDatabase.$inferInsert;
export type ResumeReferenceTemplate = typeof resumeReferenceTemplates.$inferSelect;
export type InsertResumeReferenceTemplate = typeof resumeReferenceTemplates.$inferInsert;

// Job listings table (LinkedIn format)
export const jobListings = pgTable("job_listings", {
  id: varchar("id").primaryKey(),
  title: varchar("title").notNull(),
  companyName: varchar("company_name").notNull(),
  companyLogo: varchar("company_logo"),
  location: varchar("location").notNull(),
  salary: varchar("salary"),
  salaryInfo: text("salary_info").array(),
  descriptionText: text("description_text").notNull(),
  descriptionHtml: text("description_html"),
  seniorityLevel: varchar("seniority_level"),
  employmentType: varchar("employment_type"),
  jobFunction: varchar("job_function"),
  industries: varchar("industries"),
  benefits: text("benefits").array(),
  applicantsCount: varchar("applicants_count"),
  applyUrl: varchar("apply_url"),
  link: varchar("link"),
  postedAt: varchar("posted_at"),
  companyWebsite: varchar("company_website"),
  companyEmployeesCount: integer("company_employees_count"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Resume-Job matching results table
export const resumeJobMatches = pgTable("resume_job_matches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  resumeAnalysisId: integer("resume_analysis_id").references(() => resumeAnalyses.id),
  jobListingId: varchar("job_listing_id").references(() => jobListings.id),
  matchScore: integer("match_score").notNull(), // 0-100
  strengthsMatch: text("strengths_match"),
  skillsMatch: text("skills_match"),
  experienceMatch: text("experience_match"),
  improvementSuggestions: text("improvement_suggestions"),
  missingSkills: text("missing_skills"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type JobListing = typeof jobListings.$inferSelect;
export type InsertJobListing = typeof jobListings.$inferInsert;
export type ResumeJobMatch = typeof resumeJobMatches.$inferSelect;
export type InsertResumeJobMatch = typeof resumeJobMatches.$inferInsert;
