import { readFileSync } from 'fs';
import { join } from 'path';
import { parse } from 'csv-parse/sync';
import { db } from '../db';
import { atsKeywords } from '../../shared/schema';

/**
 * One-time migration script to load ATS keywords from CSV into database
 */
export async function migrateATSKeywordsToDatabase(): Promise<void> {
  try {
    console.log('Starting ATS keywords migration from CSV to database...');

    // Check if data already exists
    const existingCount = await db.select().from(atsKeywords).then(rows => rows.length);
    if (existingCount > 0) {
      console.log(`ATS keywords already in database (${existingCount} rows). Skipping migration.`);
      return;
    }

    // Load CSV from attached assets
    const csvPath = join(process.cwd(), 'attached_assets', 'ATS Keywords - Values Only_1754014364258.csv');
    const csvContent = readFileSync(csvPath, 'utf8');
    
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    console.log(`Found ${records.length} rows in CSV file`);

    // Transform CSV records to database format - insert one row per keyword with category
    const keywordRecords: any[] = [];
    
    records.forEach((record: any) => {
      // Technology Skills
      if (record['Technology Skills'] && record['Technology Skills'].trim()) {
        keywordRecords.push({
          keyword: record['Technology Skills'].trim(),
          category: 'Technology Skills'
        });
      }
      // Skills
      if (record['Skills'] && record['Skills'].trim()) {
        keywordRecords.push({
          keyword: record['Skills'].trim(),
          category: 'Skills'
        });
      }
      // Knowledge
      if (record['Knowledge'] && record['Knowledge'].trim()) {
        keywordRecords.push({
          keyword: record['Knowledge'].trim(),
          category: 'Knowledge'
        });
      }
      // Abilities
      if (record['Abilities'] && record['Abilities'].trim()) {
        keywordRecords.push({
          keyword: record['Abilities'].trim(),
          category: 'Abilities'
        });
      }
    });

    // Insert in batches for better performance
    const batchSize = 1000;
    let insertedCount = 0;

    for (let i = 0; i < keywordRecords.length; i += batchSize) {
      const batch = keywordRecords.slice(i, i + batchSize);
      await db.insert(atsKeywords).values(batch);
      insertedCount += batch.length;
      console.log(`Inserted batch: ${insertedCount}/${keywordRecords.length} records`);
    }

    console.log(`✅ ATS keywords migration completed successfully!`);
    console.log(`📊 Total records inserted: ${insertedCount}`);

  } catch (error) {
    console.error('❌ Failed to migrate ATS keywords:', error);
    throw error;
  }
}