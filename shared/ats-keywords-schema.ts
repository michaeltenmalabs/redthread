import { z } from "zod";
import { createInsertSchema } from "drizzle-zod";
import { pgTable, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

// ATS Keywords table for storing the keyword categories
export const atsKeywords = pgTable("ats_keywords", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  category: text("category").notNull(), // Technology Skills, Skills, Knowledge, Abilities
  keyword: text("keyword").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// ATS Keyword Analysis results table
export const atsKeywordAnalyses = pgTable("ats_keyword_analyses", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  resumeText: text("resume_text").notNull(),
  exactMatches: jsonb("exact_matches").notNull(), // { "Technology Skills": 5, "Skills": 12, ... }
  smartMatches: jsonb("smart_matches").notNull(), // { "Technology Skills": 8, "Skills": 15, ... }
  detailedMatches: jsonb("detailed_matches").notNull(), // Complete breakdown with matched keywords
  totalExactMatches: integer("total_exact_matches").notNull(),
  totalSmartMatches: integer("total_smart_matches").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Types
export type ATSKeyword = typeof atsKeywords.$inferSelect;
export type InsertATSKeyword = typeof atsKeywords.$inferInsert;

export type ATSKeywordAnalysis = typeof atsKeywordAnalyses.$inferSelect;
export type InsertATSKeywordAnalysis = typeof atsKeywordAnalyses.$inferInsert;

// Zod schemas
export const insertATSKeywordSchema = createInsertSchema(atsKeywords);
export const insertATSKeywordAnalysisSchema = createInsertSchema(atsKeywordAnalyses);

// Analysis request schema
export const atsKeywordAnalysisRequestSchema = z.object({
  resumeText: z.string().min(1, "Resume text is required"),
});

export type ATSKeywordAnalysisRequest = z.infer<typeof atsKeywordAnalysisRequestSchema>;

// Analysis response schema
export const atsKeywordAnalysisResponseSchema = z.object({
  id: z.number(),
  exactMatches: z.record(z.string(), z.number()),
  smartMatches: z.record(z.string(), z.number()),
  detailedMatches: z.object({
    exactMatches: z.record(z.string(), z.array(z.string())),
    smartMatches: z.record(z.string(), z.array(z.string())),
  }),
  totalExactMatches: z.number(),
  totalSmartMatches: z.number(),
  createdAt: z.date(),
});

export type ATSKeywordAnalysisResponse = z.infer<typeof atsKeywordAnalysisResponseSchema>;