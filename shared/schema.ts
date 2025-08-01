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

// Resume Template Generation Pipeline Tables
export const resumeTemplateTraining = pgTable("resume_template_training", {
  id: serial("id").primaryKey(),
  status: text("status").notNull().default("pending"), // pending, processing, completed, failed
  totalResumes: integer("total_resumes").default(0),
  processedResumes: integer("processed_resumes").default(0),
  clustersFound: integer("clusters_found").default(0),
  templatesGenerated: integer("templates_generated").default(0),
  errorLog: text("error_log"),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

export const resumeLayoutClusters = pgTable("resume_layout_clusters", {
  id: serial("id").primaryKey(),
  trainingId: integer("training_id").references(() => resumeTemplateTraining.id),
  clusterIndex: integer("cluster_index").notNull(),
  layoutSignature: text("layout_signature").notNull(), // perceptual hash or feature vector
  representativeResumeKey: text("representative_resume_key"), // S3 key of representative resume
  resumeCount: integer("resume_count").default(0),
  visualPreviewUrl: text("visual_preview_url"), // Generated preview image
  layoutFeatures: json("layout_features").$type<LayoutFeatures>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const resumeTemplates = pgTable("resume_templates", {
  id: serial("id").primaryKey(),
  clusterId: integer("cluster_id").references(() => resumeLayoutClusters.id),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").default("professional"), // modern, creative, traditional, etc.
  htmlTemplate: text("html_template"), // HTML/CSS template
  docxTemplate: text("docx_template"), // Base64 encoded DOCX template
  latexTemplate: text("latex_template"), // LaTeX template
  mergeFields: json("merge_fields").$type<MergeFieldMapping>(),
  visualPreviewUrl: text("visual_preview_url"),
  isActive: boolean("is_active").default(true),
  usageCount: integer("usage_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const resumeTemplateCustomizations = pgTable("resume_template_customizations", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => resumeTemplates.id),
  userId: integer("user_id").references(() => users.id),
  customizations: json("customizations").$type<TemplateCustomizations>(),
  generatedResumeUrl: text("generated_resume_url"), // S3 URL of generated resume
  format: text("format").notNull(), // pdf, docx, html
  createdAt: timestamp("created_at").defaultNow(),
});

// Schema types for ML pipeline
export const layoutFeaturesSchema = z.object({
  headerType: z.string(),
  sectionCount: z.number(),
  columnLayout: z.enum(["single", "two-column", "three-column"]),
  fontStyles: z.array(z.string()),
  colorScheme: z.string(),
  hasPhoto: z.boolean(),
  hasIcons: z.boolean(),
  hasGraphics: z.boolean(),
  spaceDistribution: z.object({
    header: z.number(),
    experience: z.number(),
    education: z.number(),
    skills: z.number(),
    other: z.number(),
  }),
});

export const mergeFieldMappingSchema = z.object({
  personalInfo: z.object({
    fullName: z.string(),
    title: z.string(),
    email: z.string(),
    phone: z.string(),
    location: z.string(),
    linkedin: z.string().optional(),
    website: z.string().optional(),
    photo: z.string().optional(),
  }),
  sections: z.object({
    summary: z.string().optional(),
    experience: z.array(z.object({
      company: z.string(),
      position: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      description: z.string(),
      achievements: z.array(z.string()).optional(),
    })),
    education: z.array(z.object({
      institution: z.string(),
      degree: z.string(),
      graduationDate: z.string(),
      gpa: z.string().optional(),
    })),
    skills: z.array(z.object({
      category: z.string(),
      skills: z.array(z.string()),
    })),
    certifications: z.array(z.object({
      name: z.string(),
      issuer: z.string(),
      date: z.string(),
    })).optional(),
    projects: z.array(z.object({
      name: z.string(),
      description: z.string(),
      technologies: z.array(z.string()),
      url: z.string().optional(),
    })).optional(),
  }),
});

export const templateCustomizationsSchema = z.object({
  fontFamily: z.string().default("Inter"),
  fontSize: z.number().min(10).max(16).default(11),
  primaryColor: z.string().default("#2563eb"),
  accentColor: z.string().default("#64748b"),
  sectionOrder: z.array(z.string()).default(["summary", "experience", "education", "skills"]),
  showIcons: z.boolean().default(true),
  spacing: z.enum(["compact", "normal", "spacious"]).default("normal"),
  theme: z.enum(["minimal", "modern", "classic", "creative"]).default("modern"),
});

// Insert schemas
export const insertResumeTemplateTrainingSchema = createInsertSchema(resumeTemplateTraining).omit({
  id: true,
  startedAt: true,
});

export const insertResumeLayoutClusterSchema = createInsertSchema(resumeLayoutClusters).omit({
  id: true,
  createdAt: true,
});

export const insertResumeTemplateSchema = createInsertSchema(resumeTemplates).omit({
  id: true,
  createdAt: true,
});

export const insertResumeTemplateCustomizationSchema = createInsertSchema(resumeTemplateCustomizations).omit({
  id: true,
  createdAt: true,
});

// Export types
export type ResumeTemplateTraining = typeof resumeTemplateTraining.$inferSelect;
export type ResumeLayoutCluster = typeof resumeLayoutClusters.$inferSelect;
export type ResumeTemplate = typeof resumeTemplates.$inferSelect;
export type ResumeTemplateCustomization = typeof resumeTemplateCustomizations.$inferSelect;
export type LayoutFeatures = z.infer<typeof layoutFeaturesSchema>;
export type MergeFieldMapping = z.infer<typeof mergeFieldMappingSchema>;
export type TemplateCustomizations = z.infer<typeof templateCustomizationsSchema>;
export type InsertResumeTemplateTraining = z.infer<typeof insertResumeTemplateTrainingSchema>;
export type InsertResumeLayoutCluster = z.infer<typeof insertResumeLayoutClusterSchema>;
export type InsertResumeTemplate = z.infer<typeof insertResumeTemplateSchema>;
export type InsertResumeTemplateCustomization = z.infer<typeof insertResumeTemplateCustomizationSchema>;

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

// ATS Keywords tables for searchable keyword database
export const atsKeywords = pgTable("ats_keywords", {
  id: serial("id").primaryKey(),
  keyword: varchar("keyword", { length: 255 }).notNull(),
  category: varchar("category", { length: 100 }),
  source_table: varchar("source_table", { length: 100 }),
  source_column: varchar("source_column", { length: 100 }),
  context: text("context"),
  frequency: varchar("frequency", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const atsKeywordSources = pgTable("ats_keyword_sources", {
  id: serial("id").primaryKey(),
  source_name: varchar("source_name", { length: 255 }).notNull(),
  file_name: varchar("file_name", { length: 255 }),
  target_column: varchar("target_column", { length: 100 }).notNull(),
  description: text("description"),
  records_imported: varchar("records_imported", { length: 50 }),
  import_status: varchar("import_status", { length: 50 }).default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
});

// ATS Keywords types
export type ATSKeyword = typeof atsKeywords.$inferSelect;
export type ATSKeywordSource = typeof atsKeywordSources.$inferSelect;

// Export ATS Keywords Analysis schema
export * from "./ats-keywords-schema";
