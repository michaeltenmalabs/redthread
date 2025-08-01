import { S3Client, GetObjectCommand, ListObjectsV2Command, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { Readable } from 'stream';
import fs from 'fs';

if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
  throw new Error('AWS credentials not configured');
}

if (!process.env.S3_BUCKET_NAME || !process.env.S3_REGION) {
  throw new Error('S3 configuration not provided');
}

const s3Client = new S3Client({
  region: process.env.S3_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

export interface S3ResumeFile {
  key: string;
  size: number;
  lastModified: Date;
  etag: string;
}

export class S3Service {
  private bucketName = process.env.S3_BUCKET_NAME!;

  /**
   * List all resume files in the S3 bucket
   */
  async listResumeFiles(prefix: string = '', maxKeys: number = 1000): Promise<S3ResumeFile[]> {
    try {
      const command = new ListObjectsV2Command({
        Bucket: this.bucketName,
        Prefix: prefix,
        MaxKeys: maxKeys,
      });

      const response = await s3Client.send(command);
      
      if (!response.Contents) {
        return [];
      }

      return response.Contents
        .filter(obj => obj.Key && obj.Size && obj.LastModified)
        .filter(obj => {
          // Filter for resume file types
          const key = obj.Key!.toLowerCase();
          return key.endsWith('.pdf') || key.endsWith('.docx') || key.endsWith('.doc');
        })
        .map(obj => ({
          key: obj.Key!,
          size: obj.Size!,
          lastModified: obj.LastModified!,
          etag: obj.ETag!.replace(/"/g, ''),
        }));
    } catch (error) {
      console.error('Error listing S3 files:', error);
      throw new Error(`Failed to list resume files: ${error}`);
    }
  }

  /**
   * Download a resume file from S3 to local temp file for processing
   */
  async downloadResumeForProcessing(key: string): Promise<string> {
    try {
      // Handle full S3 URLs by extracting the key
      let s3Key = key;
      if (key.startsWith('https://') || key.startsWith('http://')) {
        const url = new URL(key);
        s3Key = url.pathname.substring(1); // Remove leading slash
      }
      
      const buffer = await this.downloadResumeFile(s3Key);
      
      // Create temp file path
      const tempDir = '/tmp';
      const filename = s3Key.split('/').pop() || 'temp-resume';
      const tempPath = `${tempDir}/${Date.now()}_${filename}`;
      
      // Write buffer to temp file
      fs.writeFileSync(tempPath, buffer);
      
      return tempPath;
    } catch (error) {
      console.error(`Error downloading S3 file for processing: ${key}`, error);
      throw new Error(`Failed to download resume for processing: ${error}`);
    }
  }

  /**
   * Download a single resume file from S3
   */
  async downloadResumeFile(key: string): Promise<Buffer> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const response = await s3Client.send(command);
      
      if (!response.Body) {
        throw new Error(`No content found for key: ${key}`);
      }

      // Convert the ReadableStream to Buffer
      const chunks: Uint8Array[] = [];
      const readable = response.Body as Readable;

      return new Promise((resolve, reject) => {
        readable.on('data', (chunk) => chunks.push(chunk));
        readable.on('error', reject);
        readable.on('end', () => resolve(Buffer.concat(chunks)));
      });
    } catch (error) {
      console.error(`Error downloading file ${key}:`, error);
      throw new Error(`Failed to download resume file: ${error}`);
    }
  }

  /**
   * Upload processed data back to S3
   */
  async uploadFile(key: string, content: Buffer | string, contentType: string = 'application/octet-stream'): Promise<string> {
    try {
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: content,
        ContentType: contentType,
      });

      await s3Client.send(command);
      return `https://${this.bucketName}.s3.${process.env.S3_REGION}.amazonaws.com/${key}`;
    } catch (error) {
      console.error(`Error uploading file ${key}:`, error);
      throw new Error(`Failed to upload file: ${error}`);
    }
  }

  /**
   * Get all resume files with pagination support
   */
  async getAllResumeFiles(): Promise<S3ResumeFile[]> {
    const allFiles: S3ResumeFile[] = [];
    let continuationToken: string | undefined;
    let totalCount = 0;

    do {
      try {
        const command = new ListObjectsV2Command({
          Bucket: this.bucketName,
          MaxKeys: 1000,
          ContinuationToken: continuationToken,
        });

        const response = await s3Client.send(command);
        
        if (response.Contents) {
          const resumeFiles = response.Contents
            .filter(obj => obj.Key && obj.Size && obj.LastModified)
            .filter(obj => {
              const key = obj.Key!.toLowerCase();
              return key.endsWith('.pdf') || key.endsWith('.docx') || key.endsWith('.doc');
            })
            .map(obj => ({
              key: obj.Key!,
              size: obj.Size!,
              lastModified: obj.LastModified!,
              etag: obj.ETag!.replace(/"/g, ''),
            }));

          allFiles.push(...resumeFiles);
          totalCount += resumeFiles.length;
        }

        continuationToken = response.NextContinuationToken;
        
        // Safety limit to prevent infinite loops
        if (totalCount > 10000) {
          console.warn(`Hit safety limit of 10,000 files. Found ${totalCount} total files.`);
          break;
        }
        
      } catch (error) {
        console.error('Error in pagination:', error);
        throw error;
      }
    } while (continuationToken);

    console.log(`Found ${allFiles.length} resume files in S3`);
    return allFiles;
  }

  /**
   * Upload a resume file from local path to S3
   */
  async uploadResumeFromPath(localPath: string, s3Key: string): Promise<string> {
    try {
      const fileContent = fs.readFileSync(localPath);
      
      // Determine content type based on file extension
      const ext = s3Key.toLowerCase().split('.').pop();
      let contentType = 'application/octet-stream';
      if (ext === 'pdf') contentType = 'application/pdf';
      else if (ext === 'docx') contentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      else if (ext === 'doc') contentType = 'application/msword';

      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: s3Key,
        Body: fileContent,
        ContentType: contentType,
      });

      await s3Client.send(command);
      return `https://${this.bucketName}.s3.${process.env.S3_REGION}.amazonaws.com/${s3Key}`;
    } catch (error) {
      console.error(`Error uploading resume ${s3Key}:`, error);
      throw new Error(`Failed to upload resume to S3: ${error}`);
    }
  }

  /**
   * Delete a resume file from S3
   */
  async deleteResume(s3Key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: s3Key,
      });

      await s3Client.send(command);
    } catch (error) {
      console.error(`Error deleting resume ${s3Key}:`, error);
      throw new Error(`Failed to delete resume from S3: ${error}`);
    }
  }
}

export const s3Service = new S3Service();