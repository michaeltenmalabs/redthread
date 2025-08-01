import { pgTable, varchar, text, timestamp, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ATS Keywords table for searchable keyword database
export const atsKeywords = pgTable("ats_keywords", {
  id: serial("id").primaryKey(),
  keyword: varchar("keyword", { length: 255 }).notNull(),
  category: varchar("category", { length: 100 }),
  source_table: varchar("source_table", { length: 100 }),
  source_column: varchar("source_column", { length: 100 }),
  context: text("context"), // Additional context about the keyword
  frequency: varchar("frequency", { length: 50 }), // How common this keyword is
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ATS Keyword sources tracking table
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

// Zod schemas
export const insertATSKeywordSchema = createInsertSchema(atsKeywords).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertATSKeywordSourceSchema = createInsertSchema(atsKeywordSources).omit({
  id: true,
  createdAt: true,
});

// Types
export type ATSKeyword = typeof atsKeywords.$inferSelect;
export type InsertATSKeyword = z.infer<typeof insertATSKeywordSchema>;
export type ATSKeywordSource = typeof atsKeywordSources.$inferSelect;
export type InsertATSKeywordSource = z.infer<typeof insertATSKeywordSourceSchema>;