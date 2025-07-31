import { sql } from 'drizzle-orm';
import {
  index,
  pgTable,
  text,
  integer,
  decimal,
  varchar,
  timestamp,
} from "drizzle-orm/pg-core";

// O*NET Occupations table
export const onetOccupations = pgTable("onet_occupations", {
  code: varchar("code", { length: 20 }).primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  typicalEducation: text("typical_education"),
  workExperience: text("work_experience"),
  jobTraining: text("job_training"),
  medianWages: integer("median_wages"),
  employmentOutlook: text("employment_outlook"),
  jobOpenings: integer("job_openings"),
  majorGroup: varchar("major_group", { length: 50 }),
  minorGroup: varchar("minor_group", { length: 100 }),
  broadOccupation: varchar("broad_occupation", { length: 100 }),
  detailedOccupation: varchar("detailed_occupation", { length: 150 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_onet_occupations_title").on(table.title),
  index("idx_onet_occupations_major_group").on(table.majorGroup),
]);

// O*NET Skills table
export const onetSkills = pgTable("onet_skills", {
  skillId: varchar("skill_id", { length: 20 }).primaryKey(),
  skillName: text("skill_name").notNull(),
  skillDescription: text("skill_description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_onet_skills_name").on(table.skillName),
]);

// O*NET Occupation Skills (junction table)
export const onetOccupationSkills = pgTable("onet_occupation_skills", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  occupationCode: varchar("occupation_code", { length: 20 }).notNull(),
  skillId: varchar("skill_id", { length: 20 }).notNull(),
  levelRequired: decimal("level_required", { precision: 3, scale: 2 }),
  importance: decimal("importance", { precision: 3, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_onet_occupation_skills_occupation").on(table.occupationCode),
  index("idx_onet_occupation_skills_skill").on(table.skillId),
]);

// O*NET Tasks table
export const onetTasks = pgTable("onet_tasks", {
  taskId: varchar("task_id", { length: 20 }).primaryKey(),
  occupationCode: varchar("occupation_code", { length: 20 }).notNull(),
  taskDescription: text("task_description").notNull(),
  importance: decimal("importance", { precision: 3, scale: 2 }),
  frequency: decimal("frequency", { precision: 3, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_onet_tasks_occupation").on(table.occupationCode),
]);

// O*NET Knowledge Areas table
export const onetKnowledge = pgTable("onet_knowledge", {
  knowledgeId: varchar("knowledge_id", { length: 20 }).primaryKey(),
  knowledgeName: text("knowledge_name").notNull(),
  knowledgeDescription: text("knowledge_description"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_onet_knowledge_name").on(table.knowledgeName),
]);

// O*NET Occupation Knowledge (junction table)
export const onetOccupationKnowledge = pgTable("onet_occupation_knowledge", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  occupationCode: varchar("occupation_code", { length: 20 }).notNull(),
  knowledgeId: varchar("knowledge_id", { length: 20 }).notNull(),
  levelRequired: decimal("level_required", { precision: 3, scale: 2 }),
  importance: decimal("importance", { precision: 3, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_onet_occupation_knowledge_occupation").on(table.occupationCode),
  index("idx_onet_occupation_knowledge_knowledge").on(table.knowledgeId),
]);

// O*NET Work Activities table
export const onetWorkActivities = pgTable("onet_work_activities", {
  activityId: varchar("activity_id", { length: 20 }).primaryKey(),
  activityName: text("activity_name").notNull(),
  activityDescription: text("activity_description"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_onet_work_activities_name").on(table.activityName),
]);

// O*NET Occupation Work Activities (junction table)
export const onetOccupationWorkActivities = pgTable("onet_occupation_work_activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  occupationCode: varchar("occupation_code", { length: 20 }).notNull(),
  activityId: varchar("activity_id", { length: 20 }).notNull(),
  levelRequired: decimal("level_required", { precision: 3, scale: 2 }),
  importance: decimal("importance", { precision: 3, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_onet_occupation_work_activities_occupation").on(table.occupationCode),
  index("idx_onet_occupation_work_activities_activity").on(table.activityId),
]);

// Type exports
export type ONetOccupation = typeof onetOccupations.$inferSelect;
export type InsertONetOccupation = typeof onetOccupations.$inferInsert;

export type ONetSkill = typeof onetSkills.$inferSelect;
export type InsertONetSkill = typeof onetSkills.$inferInsert;

export type ONetOccupationSkill = typeof onetOccupationSkills.$inferSelect;
export type InsertONetOccupationSkill = typeof onetOccupationSkills.$inferInsert;

export type ONetTask = typeof onetTasks.$inferSelect;
export type InsertONetTask = typeof onetTasks.$inferInsert;

export type ONetKnowledge = typeof onetKnowledge.$inferSelect;
export type InsertONetKnowledge = typeof onetKnowledge.$inferInsert;

export type ONetWorkActivity = typeof onetWorkActivities.$inferSelect;
export type InsertONetWorkActivity = typeof onetWorkActivities.$inferInsert;