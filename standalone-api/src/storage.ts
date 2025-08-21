import { users, resumeAnalyses, type User, type InsertUser, type ResumeAnalysis, type InsertResumeAnalysis } from "./shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createResumeAnalysis(analysis: InsertResumeAnalysis): Promise<ResumeAnalysis>;
  getResumeAnalysis(id: number): Promise<ResumeAnalysis | undefined>;
  getRecentAnalyses(limit?: number): Promise<ResumeAnalysis[]>;
}

// Database storage implementation
export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createResumeAnalysis(insertAnalysis: InsertResumeAnalysis): Promise<ResumeAnalysis> {
    const [analysis] = await db
      .insert(resumeAnalyses)
      .values(insertAnalysis)
      .returning();
    return analysis;
  }

  async getResumeAnalysis(id: number): Promise<ResumeAnalysis | undefined> {
    const [analysis] = await db.select().from(resumeAnalyses).where(eq(resumeAnalyses.id, id));
    return analysis || undefined;
  }

  async getRecentAnalyses(limit: number = 10): Promise<ResumeAnalysis[]> {
    const analyses = await db
      .select()
      .from(resumeAnalyses)
      .orderBy(resumeAnalyses.createdAt)
      .limit(limit);
    return analyses;
  }
}

// Memory storage implementation (fallback)
export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private resumeAnalyses: Map<number, ResumeAnalysis>;
  private currentUserId: number;
  private currentAnalysisId: number;

  constructor() {
    this.users = new Map();
    this.resumeAnalyses = new Map();
    this.currentUserId = 1;
    this.currentAnalysisId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createResumeAnalysis(insertAnalysis: InsertResumeAnalysis): Promise<ResumeAnalysis> {
    const id = this.currentAnalysisId++;
    const analysis = { 
      ...insertAnalysis,
      targetJob: insertAnalysis.targetJob ?? null,
      id,
      createdAt: new Date() 
    } as ResumeAnalysis;
    this.resumeAnalyses.set(id, analysis);
    return analysis;
  }

  async getResumeAnalysis(id: number): Promise<ResumeAnalysis | undefined> {
    return this.resumeAnalyses.get(id);
  }

  async getRecentAnalyses(limit: number = 10): Promise<ResumeAnalysis[]> {
    return Array.from(this.resumeAnalyses.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }
}

// Choose storage based on environment
export const storage = process.env.DATABASE_URL ? new DatabaseStorage() : new MemStorage();