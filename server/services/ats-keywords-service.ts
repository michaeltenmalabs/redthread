import { db } from '../db';
import { sql } from 'drizzle-orm';
import { atsKeywords, atsKeywordSources } from '../../shared/ats-keywords-schema';
import fs from 'fs';
import path from 'path';

interface ATSKeywordImportOptions {
  fileName: string;
  targetColumn: string;
  sourceName: string;
  description?: string;
  category?: string;
}

interface ATSKeywordSearchResult {
  keywords: Array<{
    id: number;
    keyword: string;
    category?: string;
    source_table?: string;
    context?: string;
    frequency?: string;
  }>;
  total_count: number;
}

export class ATSKeywordsService {
  
  async createKeywordTables(): Promise<void> {
    try {
      // Create ATS keywords table
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS ats_keywords (
          id SERIAL PRIMARY KEY,
          keyword VARCHAR(255) NOT NULL,
          category VARCHAR(100),
          source_table VARCHAR(100),
          source_column VARCHAR(100),
          context TEXT,
          frequency VARCHAR(50),
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `);

      // Create ATS keyword sources tracking table
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS ats_keyword_sources (
          id SERIAL PRIMARY KEY,
          source_name VARCHAR(255) NOT NULL,
          file_name VARCHAR(255),
          target_column VARCHAR(100) NOT NULL,
          description TEXT,
          records_imported VARCHAR(50),
          import_status VARCHAR(50) DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT NOW()
        )
      `);

      // Create indexes for better search performance
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS idx_ats_keywords_keyword ON ats_keywords(keyword);
      `);
      
      await db.execute(sql`
        CREATE INDEX IF NOT EXISTS idx_ats_keywords_category ON ats_keywords(category);
      `);

      console.log('ATS Keywords tables created successfully');
    } catch (error) {
      console.error('Error creating ATS Keywords tables:', error);
      throw error;
    }
  }

  async importKeywordsFromSQL(options: ATSKeywordImportOptions): Promise<{
    success: boolean;
    message: string;
    recordsImported: number;
  }> {
    try {
      const { fileName, targetColumn, sourceName, description, category } = options;
      
      // Check if file exists
      const sqlFilesPath = path.join(process.cwd(), 'attached_assets', 'db_29_3_mysql');
      const filePath = path.join(sqlFilesPath, fileName);
      
      if (!fs.existsSync(filePath)) {
        throw new Error(`SQL file not found: ${fileName}`);
      }

      // Record the import attempt
      const [sourceRecord] = await db.insert(atsKeywordSources).values({
        source_name: sourceName,
        file_name: fileName,
        target_column: targetColumn,
        description: description || `Importing ATS keywords from ${fileName}`,
        import_status: 'processing'
      }).returning();

      // Read and execute the SQL file to temporary table first
      const sqlContent = fs.readFileSync(filePath, 'utf8');
      const convertedSql = this.convertMySQLToPostgreSQL(sqlContent);
      
      try {
        // Execute the SQL to create/populate the source table
        await db.execute(sql.raw(convertedSql));
        
        // Extract the table name from the SQL content
        const tableNameMatch = convertedSql.match(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["`]?(\w+)["`]?/i);
        const tableName = tableNameMatch ? tableNameMatch[1] : null;
        
        if (!tableName) {
          throw new Error('Could not determine table name from SQL file');
        }

        // Extract keywords from the specified column
        const extractQuery = `
          SELECT DISTINCT "${targetColumn}" as keyword_value
          FROM "${tableName}" 
          WHERE "${targetColumn}" IS NOT NULL 
          AND TRIM("${targetColumn}") != ''
        `;
        
        const extractResult = await db.execute(sql.raw(extractQuery));
        const extractRows = Array.isArray(extractResult) ? extractResult : [];

        // Insert keywords into ATS keywords table
        let recordsImported = 0;
        for (const row of extractRows) {
          const keywordValue = (row as any).keyword_value;
          if (keywordValue && typeof keywordValue === 'string') {
            try {
              await db.insert(atsKeywords).values({
                keyword: keywordValue.trim(),
                category: category || 'General',
                source_table: tableName,
                source_column: targetColumn,
                context: `Imported from ${sourceName}`,
              }).onConflictDoNothing();
              recordsImported++;
            } catch (insertError) {
              console.warn(`Failed to insert keyword: ${keywordValue}`, insertError);
            }
          }
        }

        // Update source record with success
        await db.update(atsKeywordSources)
          .set({
            records_imported: recordsImported.toString(),
            import_status: 'completed'
          })
          .where(sql`id = ${sourceRecord.id}`);

        return {
          success: true,
          message: `Successfully imported ${recordsImported} keywords from ${fileName}`,
          recordsImported
        };

      } catch (sqlError) {
        // Update source record with failure
        await db.update(atsKeywordSources)
          .set({
            import_status: 'failed'
          })
          .where(sql`id = ${sourceRecord.id}`);
        
        throw sqlError;
      }

    } catch (error: any) {
      console.error('Error importing ATS keywords:', error);
      return {
        success: false,
        message: error.message || 'Failed to import ATS keywords',
        recordsImported: 0
      };
    }
  }

  private convertMySQLToPostgreSQL(mysqlSql: string): string {
    let converted = mysqlSql;

    // Remove MySQL-specific syntax
    converted = converted.replace(/ENGINE=\w+/gi, '');
    converted = converted.replace(/DEFAULT CHARSET=\w+/gi, '');
    converted = converted.replace(/AUTO_INCREMENT=\d+/gi, '');
    converted = converted.replace(/COLLATE=\w+/gi, '');
    
    // Convert data types
    converted = converted.replace(/\bINT\b(?!\s*\()/gi, 'INTEGER');
    converted = converted.replace(/\bINT\(\d+\)/gi, 'INTEGER');
    converted = converted.replace(/\bTEXT\b/gi, 'TEXT');
    converted = converted.replace(/\bVARCHAR\(/gi, 'VARCHAR(');
    converted = converted.replace(/\bDECIMAL\(/gi, 'DECIMAL(');
    converted = converted.replace(/\bFLOAT\b/gi, 'REAL');
    converted = converted.replace(/\bDOUBLE\b/gi, 'DOUBLE PRECISION');
    
    // Convert AUTO_INCREMENT to SERIAL
    converted = converted.replace(/(\w+)\s+INT\s+AUTO_INCREMENT/gi, '$1 SERIAL');
    
    // Remove MySQL-specific key definitions
    converted = converted.replace(/,\s*KEY\s+`\w+`\s*\([^)]+\)/gi, '');
    converted = converted.replace(/,\s*UNIQUE\s+KEY\s+`\w+`\s*\([^)]+\)/gi, '');
    
    // Convert backticks to double quotes
    converted = converted.replace(/`([^`]+)`/g, '"$1"');
    
    // Handle IF NOT EXISTS
    converted = converted.replace(/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS/gi, 'CREATE TABLE IF NOT EXISTS');
    
    return converted;
  }

  async searchKeywords(options: {
    query?: string;
    category?: string;
    page?: number;
    pageSize?: number;
  }): Promise<ATSKeywordSearchResult> {
    try {
      const { query = '', category = '', page = 1, pageSize = 50 } = options;
      
      let whereConditions: string[] = [];
      
      if (query) {
        whereConditions.push(`keyword ILIKE '%${query.replace(/'/g, "''")}%'`);
      }
      
      if (category) {
        whereConditions.push(`category = '${category.replace(/'/g, "''")}'`);
      }
      
      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
      
      // Get total count
      const countQuery = `SELECT COUNT(*) as count FROM ats_keywords ${whereClause}`;
      const countResult = await db.execute(sql.raw(countQuery));
      const countRows = Array.isArray(countResult) ? countResult : [];
      const totalCount = parseInt((countRows[0] as any)?.count || '0') || 0;
      
      // Get paginated results
      const offset = (page - 1) * pageSize;
      const dataQuery = `
        SELECT id, keyword, category, source_table, context, frequency
        FROM ats_keywords 
        ${whereClause}
        ORDER BY keyword ASC
        LIMIT ${pageSize} OFFSET ${offset}
      `;
      
      const dataResult = await db.execute(sql.raw(dataQuery));
      const dataRows = Array.isArray(dataResult) ? dataResult : [];
      
      return {
        keywords: dataRows.map(row => ({
          id: (row as any).id,
          keyword: (row as any).keyword,
          category: (row as any).category,
          source_table: (row as any).source_table,
          context: (row as any).context,
          frequency: (row as any).frequency,
        })),
        total_count: totalCount
      };
      
    } catch (error: any) {
      console.error('Error searching ATS keywords:', error);
      return {
        keywords: [],
        total_count: 0
      };
    }
  }

  async getImportHistory(): Promise<Array<{
    id: number;
    source_name: string;
    file_name: string;
    target_column: string;
    records_imported: string;
    import_status: string;
    created_at: Date;
  }>> {
    try {
      const result = await db.execute(sql`
        SELECT id, source_name, file_name, target_column, records_imported, import_status, created_at
        FROM ats_keyword_sources 
        ORDER BY created_at DESC
      `);
      
      const rows = Array.isArray(result) ? result : [];
      return rows.map(row => ({
        id: (row as any).id,
        source_name: (row as any).source_name,
        file_name: (row as any).file_name,
        target_column: (row as any).target_column,
        records_imported: (row as any).records_imported || '0',
        import_status: (row as any).import_status,
        created_at: (row as any).created_at,
      }));
      
    } catch (error) {
      console.error('Error getting import history:', error);
      return [];
    }
  }

  async getKeywordStats(): Promise<{
    total_keywords: number;
    categories: Array<{ category: string; count: number }>;
    recent_imports: number;
  }> {
    try {
      // Get total keywords
      const totalResult = await db.execute(sql`SELECT COUNT(*) as count FROM ats_keywords`);
      const totalRows = Array.isArray(totalResult) ? totalResult : [];
      const totalKeywords = parseInt((totalRows[0] as any)?.count || '0') || 0;
      
      // Get categories with counts
      const categoriesResult = await db.execute(sql`
        SELECT category, COUNT(*) as count 
        FROM ats_keywords 
        WHERE category IS NOT NULL 
        GROUP BY category 
        ORDER BY count DESC
      `);
      const categoryRows = Array.isArray(categoriesResult) ? categoriesResult : [];
      
      // Get recent imports (last 24 hours)
      const recentResult = await db.execute(sql`
        SELECT COUNT(*) as count 
        FROM ats_keyword_sources 
        WHERE created_at > NOW() - INTERVAL '24 hours'
      `);
      const recentRows = Array.isArray(recentResult) ? recentResult : [];
      const recentImports = parseInt((recentRows[0] as any)?.count || '0') || 0;
      
      return {
        total_keywords: totalKeywords,
        categories: categoryRows.map(row => ({
          category: (row as any).category,
          count: parseInt((row as any).count) || 0
        })),
        recent_imports: recentImports
      };
      
    } catch (error) {
      console.error('Error getting keyword stats:', error);
      return {
        total_keywords: 0,
        categories: [],
        recent_imports: 0
      };
    }
  }
}

export const atsKeywordsService = new ATSKeywordsService();