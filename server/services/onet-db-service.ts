import { db } from '../db';
import { sql } from 'drizzle-orm';
import fs from 'fs';
import path from 'path';

interface TableInfo {
  table_name: string;
  row_count: number;
  columns: string[];
  description?: string;
}

interface QueryResult {
  columns: string[];
  rows: any[][];
  total_count: number;
}

export class ONetDatabaseService {
  private tableDescriptions: Record<string, string> = {
    'occupation_data': 'Core occupation information including titles, codes, and descriptions',
    'skills': 'Skills required for various occupations with importance ratings',
    'tasks': 'Detailed task descriptions for each occupation',
    'knowledge': 'Knowledge areas required for occupations',
    'work_activities': 'Work activities and their importance levels',
    'abilities': 'Abilities required for successful job performance',
    'interests': 'Interest areas associated with occupations',
    'work_values': 'Work values important for job satisfaction',
    'work_context': 'Physical and social work environment factors'
  };

  async importONetDatabase(): Promise<{ success: boolean; message: string; tablesImported: number }> {
    try {
      const sqlFilesPath = path.join(process.cwd(), 'attached_assets', 'db_29_3_mysql');
      
      if (!fs.existsSync(sqlFilesPath)) {
        throw new Error('O*NET database files not found. Please upload the database first.');
      }

      const sqlFiles = fs.readdirSync(sqlFilesPath).filter(file => file.endsWith('.sql'));
      let tablesImported = 0;

      for (const sqlFile of sqlFiles) {
        const filePath = path.join(sqlFilesPath, sqlFile);
        const sqlContent = fs.readFileSync(filePath, 'utf8');
        
        // Convert MySQL syntax to PostgreSQL
        const convertedSql = this.convertMySQLToPostgreSQL(sqlContent);
        
        try {
          // Execute the converted SQL
          await db.execute(sql.raw(convertedSql));
          tablesImported++;
          console.log(`Successfully imported: ${sqlFile}`);
        } catch (error) {
          console.warn(`Warning importing ${sqlFile}:`, error);
          // Continue with other files even if one fails
        }
      }

      return {
        success: true,
        message: `Successfully imported ${tablesImported} tables from O*NET database`,
        tablesImported
      };
    } catch (error: any) {
      console.error('Error importing O*NET database:', error);
      return {
        success: false,
        message: error.message || 'Failed to import O*NET database',
        tablesImported: 0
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
    
    // Remove MySQL-specific key definitions that conflict
    converted = converted.replace(/,\s*KEY\s+`\w+`\s*\([^)]+\)/gi, '');
    converted = converted.replace(/,\s*UNIQUE\s+KEY\s+`\w+`\s*\([^)]+\)/gi, '');
    
    // Convert backticks to double quotes for identifiers
    converted = converted.replace(/`([^`]+)`/g, '"$1"');
    
    // Handle IF NOT EXISTS
    converted = converted.replace(/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS/gi, 'CREATE TABLE IF NOT EXISTS');
    
    return converted;
  }

  async getTableList(): Promise<TableInfo[]> {
    try {
      // Get all tables from information_schema
      const tablesResult = await db.execute(sql`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name NOT IN ('sessions', 'users', 'resume_analyses')
        ORDER BY table_name
      `);

      const tables: TableInfo[] = [];

      // Handle different Drizzle response formats
      const tableRows = Array.isArray(tablesResult) ? tablesResult : [];

      for (const tableRow of tableRows) {
        const tableName = (tableRow as any).table_name as string;
        
        if (!tableName) continue;
        
        // Get row count (skip if table doesn't exist yet)
        let rowCount = 0;
        try {
          const countResult = await db.execute(sql.raw(`SELECT COUNT(*) as count FROM "${tableName}"`));
          const countRows = Array.isArray(countResult) ? countResult : (countResult as any).rows || [];
          rowCount = parseInt((countRows[0] as any)?.count || '0') || 0;
        } catch (error) {
          console.warn(`Could not count rows for table ${tableName}:`, error);
        }

        // Get column information
        const columnsResult = await db.execute(sql`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = ${tableName}
          AND table_schema = 'public'
          ORDER BY ordinal_position
        `);
        
        const columnRows = Array.isArray(columnsResult) ? columnsResult : (columnsResult as any).rows || [];
        const columns = columnRows.map(row => (row as any).column_name as string);

        tables.push({
          table_name: tableName,
          row_count: rowCount,
          columns,
          description: this.tableDescriptions[tableName] || `O*NET data table: ${tableName}`
        });
      }

      return tables;
    } catch (error: any) {
      console.error('Error getting table list:', error);
      return [];
    }
  }

  async queryTable(
    tableName: string,
    options: {
      page?: number;
      pageSize?: number;
      search?: string;
      sortColumn?: string;
      sortDirection?: 'asc' | 'desc';
      filterColumn?: string;
      filterValue?: string;
    } = {}
  ): Promise<QueryResult> {
    try {
      const {
        page = 1,
        pageSize = 25,
        search = '',
        sortColumn = '',
        sortDirection = 'asc',
        filterColumn = '',
        filterValue = ''
      } = options;

      // Validate table name to prevent SQL injection
      const tables = await this.getTableList();
      const tableExists = tables.find(t => t.table_name === tableName);
      if (!tableExists) {
        throw new Error('Table not found');
      }

      // Get column information
      const columnsResult = await db.execute(sql`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = ${tableName}
        AND table_schema = 'public'
        ORDER BY ordinal_position
      `);
      
      const columnRows = Array.isArray(columnsResult) ? columnsResult : (columnsResult as any).rows || [];
      const columns = columnRows.map(row => (row as any).column_name as string);

      // Build WHERE clause
      let whereClause = '';
      const conditions: string[] = [];

      if (search) {
        const searchConditions = columns.map(col => 
          `"${col}"::text ILIKE '%${search.replace(/'/g, "''")}%'`
        );
        conditions.push(`(${searchConditions.join(' OR ')})`);
      }

      if (filterColumn && filterValue && columns.includes(filterColumn)) {
        conditions.push(`"${filterColumn}"::text ILIKE '%${filterValue.replace(/'/g, "''")}%'`);
      }

      if (conditions.length > 0) {
        whereClause = 'WHERE ' + conditions.join(' AND ');
      }

      // Build ORDER BY clause
      let orderClause = '';
      if (sortColumn && columns.includes(sortColumn)) {
        orderClause = `ORDER BY "${sortColumn}" ${sortDirection.toUpperCase()}`;
      }

      // Get total count
      const countQuery = `SELECT COUNT(*) as count FROM "${tableName}" ${whereClause}`;
      const countResult = await db.execute(sql.raw(countQuery));
      const countRows = Array.isArray(countResult) ? countResult : (countResult as any).rows || [];
      const totalCount = parseInt((countRows[0] as any)?.count || '0') || 0;

      // Get paginated data
      const offset = (page - 1) * pageSize;
      const dataQuery = `
        SELECT ${columns.map(col => `"${col}"`).join(', ')} 
        FROM "${tableName}" 
        ${whereClause} 
        ${orderClause} 
        LIMIT ${pageSize} OFFSET ${offset}
      `;

      const dataResult = await db.execute(sql.raw(dataQuery));
      const dataRows = Array.isArray(dataResult) ? dataResult : (dataResult as any).rows || [];

      // Convert result to array format for frontend compatibility
      const rows = dataRows.map(row => 
        columns.map(col => (row as any)[col])
      );

      return {
        columns,
        rows,
        total_count: totalCount
      };
    } catch (error: any) {
      console.error('Error querying table:', error);
      throw error;
    }
  }
}

export const onetDatabaseService = new ONetDatabaseService();