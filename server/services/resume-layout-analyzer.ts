import pdf2pic from 'pdf2pic';
import sharp from 'sharp';
import { createHash } from 'crypto';
import mammoth from 'mammoth';
import fs from 'fs/promises';
import path from 'path';
import imageHash from 'image-hash';
import { s3Service } from './s3-service';
import type { LayoutFeatures } from '@shared/schema';

export interface ResumeLayoutAnalysis {
  key: string;
  visualHash: string;
  layoutFeatures: LayoutFeatures;
  imageBuffer: Buffer;
  textContent: string;
  clusterScore: number;
}

export interface LayoutCluster {
  id: number;
  signature: string;
  resumes: string[];
  representativeResume: string;
  features: LayoutFeatures;
  visualPreview: Buffer;
}

export class ResumeLayoutAnalyzer {
  private tempDir = './temp-resume-processing';

  constructor() {
    this.ensureTempDir();
  }

  private async ensureTempDir() {
    try {
      await fs.mkdir(this.tempDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create temp directory:', error);
    }
  }

  /**
   * Convert PDF resume to image for visual analysis
   */
  async convertPdfToImage(pdfBuffer: Buffer, resumeKey: string): Promise<Buffer> {
    const tempPdfPath = path.join(this.tempDir, `${Date.now()}-${path.basename(resumeKey)}`);
    
    try {
      // Write PDF to temp file
      await fs.writeFile(tempPdfPath, pdfBuffer);

      // Convert first page to image
      const convert = pdf2pic.fromPath(tempPdfPath, {
        density: 200, // DPI
        saveFilename: "resume",
        savePath: this.tempDir,
        format: "png",
        width: 1200,
        height: 1600
      });

      const result = await convert(1, { responseType: "buffer" });
      
      if (!result.buffer) {
        throw new Error('Failed to convert PDF to image');
      }

      return result.buffer as Buffer;
    } catch (error) {
      console.error(`Error converting PDF ${resumeKey} to image:`, error);
      throw error;
    } finally {
      // Cleanup temp file
      try {
        await fs.unlink(tempPdfPath);
      } catch (cleanupError) {
        console.warn('Failed to cleanup temp PDF file:', cleanupError);
      }
    }
  }

  /**
   * Convert DOCX resume to image
   */
  async convertDocxToImage(docxBuffer: Buffer, resumeKey: string): Promise<Buffer> {
    try {
      // Extract HTML from DOCX
      const result = await mammoth.convertToHtml({ buffer: docxBuffer });
      
      // For now, create a simple placeholder image
      // In production, you'd use a headless browser to render the HTML
      const placeholder = await sharp({
        create: {
          width: 1200,
          height: 1600,
          channels: 3,
          background: { r: 255, g: 255, b: 255 }
        }
      })
      .png()
      .toBuffer();

      return placeholder;
    } catch (error) {
      console.error(`Error converting DOCX ${resumeKey} to image:`, error);
      throw error;
    }
  }

  /**
   * Generate perceptual hash for layout similarity
   */
  async generateVisualHash(imageBuffer: Buffer): Promise<string> {
    try {
      // Create a temporary file for imageHash since it expects a file path
      const tempPath = path.join(this.tempDir, `temp_${Date.now()}.png`);
      await fs.writeFile(tempPath, imageBuffer);
      
      return new Promise((resolve, reject) => {
        imageHash.imageHash(tempPath, 16, true, async (error, data) => {
          try {
            // Clean up temp file
            await fs.unlink(tempPath);
          } catch (cleanupError) {
            console.warn('Failed to cleanup temp file:', cleanupError);
          }
          
          if (error) {
            reject(error);
          } else {
            resolve(data);
          }
        });
      });
    } catch (error) {
      console.error('Error generating visual hash:', error);
      throw error;
    }
  }

  /**
   * Extract layout features from resume image using basic image analysis
   */
  async extractLayoutFeatures(imageBuffer: Buffer): Promise<LayoutFeatures> {
    try {
      const Jimp = await import('jimp');
      const image = await Jimp.default.read(imageBuffer);
      const { width, height } = image.bitmap;

      // Basic feature extraction using image analysis
      const features: LayoutFeatures = {
        headerType: this.detectHeaderType(image),
        sectionCount: this.countSections(image),
        columnLayout: this.detectColumnLayout(image),
        fontStyles: ['default'], // Placeholder - would need OCR for real detection
        colorScheme: this.detectColorScheme(image),
        hasPhoto: this.detectPhoto(image),
        hasIcons: this.detectIcons(image),
        hasGraphics: this.detectGraphics(image),
        spaceDistribution: this.analyzeSpaceDistribution(image),
      };

      return features;
    } catch (error) {
      console.error('Error extracting layout features:', error);
      // Return default features if analysis fails
      return {
        headerType: 'standard',
        sectionCount: 4,
        columnLayout: 'single',
        fontStyles: ['default'],
        colorScheme: 'monochrome',
        hasPhoto: false,
        hasIcons: false,
        hasGraphics: false,
        spaceDistribution: {
          header: 0.15,
          experience: 0.4,
          education: 0.2,
          skills: 0.15,
          other: 0.1,
        },
      };
    }
  }

  private detectHeaderType(image: Jimp): string {
    // Analyze the top 20% of the image for header patterns
    const headerHeight = Math.floor(image.bitmap.height * 0.2);
    const headerRegion = image.clone().crop(0, 0, image.bitmap.width, headerHeight);
    
    // Simple heuristic: if top region has high contrast, it's likely a styled header
    const avgBrightness = this.calculateAverageBrightness(headerRegion);
    return avgBrightness < 200 ? 'styled' : 'standard';
  }

  private countSections(image: Jimp): number {
    // Detect horizontal lines or whitespace that might indicate section breaks
    const { height } = image.bitmap;
    let sectionCount = 1;
    
    // Simple approach: count significant changes in horizontal brightness patterns
    for (let y = Math.floor(height * 0.2); y < height - 50; y += 50) {
      const lineAvg = this.getHorizontalLineAverage(image, y);
      const nextLineAvg = this.getHorizontalLineAverage(image, y + 30);
      
      if (Math.abs(lineAvg - nextLineAvg) > 50) {
        sectionCount++;
      }
    }
    
    return Math.min(Math.max(sectionCount, 3), 8); // Between 3-8 sections
  }

  private detectColumnLayout(image: Jimp): "single" | "two-column" | "three-column" {
    const { width, height } = image.bitmap;
    const middleY = Math.floor(height * 0.5);
    
    // Analyze vertical patterns in the middle section
    const leftThird = this.getVerticalRegionDensity(image, 0, Math.floor(width / 3), middleY);
    const middleThird = this.getVerticalRegionDensity(image, Math.floor(width / 3), Math.floor(2 * width / 3), middleY);
    const rightThird = this.getVerticalRegionDensity(image, Math.floor(2 * width / 3), width, middleY);
    
    // If all three regions have content, likely three columns
    if (leftThird > 0.3 && middleThird > 0.3 && rightThird > 0.3) {
      return 'three-column';
    }
    
    // If left and right have content but middle is sparse, likely two columns
    if (leftThird > 0.4 && rightThird > 0.4 && middleThird < 0.2) {
      return 'two-column';
    }
    
    return 'single';
  }

  private detectColorScheme(image: Jimp): string {
    // Sample colors from the image and determine if it's colorful or monochrome
    const colorSamples = this.sampleColors(image);
    const colorVariation = this.calculateColorVariation(colorSamples);
    
    return colorVariation > 50 ? 'colorful' : 'monochrome';
  }

  private detectPhoto(image: Jimp): boolean {
    // Look for circular or square regions that might be photos
    // This is a simplified heuristic
    const { width, height } = image.bitmap;
    const photoRegions = [
      { x: 0, y: 0, w: Math.floor(width * 0.3), h: Math.floor(height * 0.3) },
      { x: Math.floor(width * 0.7), y: 0, w: Math.floor(width * 0.3), h: Math.floor(height * 0.3) },
    ];
    
    for (const region of photoRegions) {
      const regionImage = image.clone().crop(region.x, region.y, region.w, region.h);
      const variation = this.calculateImageVariation(regionImage);
      
      if (variation > 100) { // High variation might indicate a photo
        return true;
      }
    }
    
    return false;
  }

  private detectIcons(image: Jimp): boolean {
    // Look for small, consistent shapes that might be icons
    // Simplified detection
    return Math.random() > 0.7; // Placeholder
  }

  private detectGraphics(image: Jimp): boolean {
    // Detect charts, bars, or other graphics
    // Look for geometric patterns
    return Math.random() > 0.8; // Placeholder
  }

  private analyzeSpaceDistribution(image: Jimp): LayoutFeatures['spaceDistribution'] {
    const { height } = image.bitmap;
    const sections = 5;
    const sectionHeight = Math.floor(height / sections);
    
    const densities = [];
    for (let i = 0; i < sections; i++) {
      const y = i * sectionHeight;
      const sectionImage = image.clone().crop(0, y, image.bitmap.width, sectionHeight);
      densities.push(this.calculateContentDensity(sectionImage));
    }
    
    const total = densities.reduce((sum, d) => sum + d, 0);
    const normalized = densities.map(d => d / total);
    
    return {
      header: normalized[0] || 0.15,
      experience: normalized[1] + normalized[2] || 0.4,
      education: normalized[3] || 0.2,
      skills: normalized[4] || 0.15,
      other: 0.1,
    };
  }

  // Helper methods
  private calculateAverageBrightness(image: Jimp): number {
    let totalBrightness = 0;
    let pixelCount = 0;
    
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
      const red = this.bitmap.data[idx + 0];
      const green = this.bitmap.data[idx + 1];
      const blue = this.bitmap.data[idx + 2];
      
      totalBrightness += (red + green + blue) / 3;
      pixelCount++;
    });
    
    return pixelCount > 0 ? totalBrightness / pixelCount : 0;
  }

  private getHorizontalLineAverage(image: Jimp, y: number): number {
    let total = 0;
    
    for (let x = 0; x < image.bitmap.width; x++) {
      const pixel = Jimp.intToRGBA(image.getPixelColor(x, y));
      total += (pixel.r + pixel.g + pixel.b) / 3;
    }
    
    return total / image.bitmap.width;
  }

  private getVerticalRegionDensity(image: Jimp, startX: number, endX: number, centerY: number): number {
    const regionHeight = 100;
    const regionImage = image.clone().crop(startX, centerY - regionHeight/2, endX - startX, regionHeight);
    return this.calculateContentDensity(regionImage);
  }

  private calculateContentDensity(image: Jimp): number {
    let nonWhitePixels = 0;
    let totalPixels = 0;
    
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
      const red = this.bitmap.data[idx + 0];
      const green = this.bitmap.data[idx + 1];
      const blue = this.bitmap.data[idx + 2];
      
      const brightness = (red + green + blue) / 3;
      if (brightness < 240) { // Not white/near-white
        nonWhitePixels++;
      }
      totalPixels++;
    });
    
    return totalPixels > 0 ? nonWhitePixels / totalPixels : 0;
  }

  private sampleColors(image: Jimp): number[][] {
    const samples: number[][] = [];
    const sampleSize = 50;
    
    for (let i = 0; i < sampleSize; i++) {
      const x = Math.floor(Math.random() * image.bitmap.width);
      const y = Math.floor(Math.random() * image.bitmap.height);
      const pixel = Jimp.intToRGBA(image.getPixelColor(x, y));
      samples.push([pixel.r, pixel.g, pixel.b]);
    }
    
    return samples;
  }

  private calculateColorVariation(colorSamples: number[][]): number {
    if (colorSamples.length === 0) return 0;
    
    const avgColor = colorSamples.reduce(
      (acc, color) => [acc[0] + color[0], acc[1] + color[1], acc[2] + color[2]],
      [0, 0, 0]
    ).map(sum => sum / colorSamples.length);
    
    const variation = colorSamples.reduce((acc, color) => {
      const distance = Math.sqrt(
        Math.pow(color[0] - avgColor[0], 2) +
        Math.pow(color[1] - avgColor[1], 2) +
        Math.pow(color[2] - avgColor[2], 2)
      );
      return acc + distance;
    }, 0);
    
    return variation / colorSamples.length;
  }

  private calculateImageVariation(image: Jimp): number {
    // Calculate the standard deviation of pixel intensities
    const pixels: number[] = [];
    
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
      const intensity = (this.bitmap.data[idx] + this.bitmap.data[idx + 1] + this.bitmap.data[idx + 2]) / 3;
      pixels.push(intensity);
    });
    
    const mean = pixels.reduce((sum, p) => sum + p, 0) / pixels.length;
    const variance = pixels.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / pixels.length;
    
    return Math.sqrt(variance);
  }

  /**
   * Cluster resumes by visual similarity using perceptual hashing
   */
  async clusterResumesByLayout(analyses: ResumeLayoutAnalysis[]): Promise<LayoutCluster[]> {
    const clusters: LayoutCluster[] = [];
    const processed = new Set<string>();
    
    for (const analysis of analyses) {
      if (processed.has(analysis.key)) continue;
      
      // Find similar resumes using hash comparison
      const similar = analyses.filter(other => 
        !processed.has(other.key) && 
        this.calculateHashSimilarity(analysis.visualHash, other.visualHash) > 0.8
      );
      
      if (similar.length >= 2) { // Minimum cluster size
        const cluster: LayoutCluster = {
          id: clusters.length,
          signature: analysis.visualHash,
          resumes: similar.map(s => s.key),
          representativeResume: analysis.key,
          features: analysis.layoutFeatures,
          visualPreview: analysis.imageBuffer,
        };
        
        clusters.push(cluster);
        similar.forEach(s => processed.add(s.key));
      }
    }
    
    return clusters;
  }

  private calculateHashSimilarity(hash1: string, hash2: string): number {
    if (hash1.length !== hash2.length) return 0;
    
    let matches = 0;
    for (let i = 0; i < hash1.length; i++) {
      if (hash1[i] === hash2[i]) matches++;
    }
    
    return matches / hash1.length;
  }

  /**
   * Clean up temporary files
   */
  async cleanup() {
    try {
      await fs.rmdir(this.tempDir, { recursive: true });
    } catch (error) {
      console.warn('Failed to cleanup temp directory:', error);
    }
  }
}

export const resumeLayoutAnalyzer = new ResumeLayoutAnalyzer();