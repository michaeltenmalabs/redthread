import { s3Service } from './s3-service';
import { resumeLayoutAnalyzer, type ResumeLayoutAnalysis, type LayoutCluster } from './resume-layout-analyzer';
import { resumeTemplateGenerator } from './resume-template-generator';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import { 
  resumeTemplateTraining, 
  resumeLayoutClusters, 
  resumeTemplates,
  type InsertResumeTemplateTraining,
  type InsertResumeLayoutCluster,
  type InsertResumeTemplate
} from '@shared/schema';

export interface PipelineProgress {
  trainingId: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  phase: string;
  progress: number;
  totalResumes: number;
  processedResumes: number;
  clustersFound: number;
  templatesGenerated: number;
  errorMessage?: string;
}

export class MLPipelineOrchestrator {
  private progressCallbacks: Map<number, (progress: PipelineProgress) => void> = new Map();

  /**
   * Start the complete ML pipeline for resume template generation
   */
  async startPipeline(maxResumes: number = 1000): Promise<number> {
    // Create training record
    const [training] = await db
      .insert(resumeTemplateTraining)
      .values({
        status: 'pending',
        totalResumes: 0,
        processedResumes: 0,
        clustersFound: 0,
        templatesGenerated: 0,
      })
      .returning();

    // Start pipeline in background
    this.runPipeline(training.id, maxResumes).catch(error => {
      console.error('Pipeline failed:', error);
      this.updateTrainingStatus(training.id, 'failed', error.message);
    });

    return training.id;
  }

  /**
   * Get pipeline progress
   */
  async getPipelineProgress(trainingId: number): Promise<PipelineProgress | null> {
    const [training] = await db
      .select()
      .from(resumeTemplateTraining)
      .where(eq(resumeTemplateTraining.id, trainingId));

    if (!training) return null;

    return {
      trainingId: training.id,
      status: training.status as any,
      phase: this.getPhaseFromStatus(training.status),
      progress: this.calculateProgress(training),
      totalResumes: training.totalResumes || 0,
      processedResumes: training.processedResumes || 0,
      clustersFound: training.clustersFound || 0,
      templatesGenerated: training.templatesGenerated || 0,
      errorMessage: training.errorLog || undefined,
    };
  }

  /**
   * Main pipeline execution
   */
  private async runPipeline(trainingId: number, maxResumes: number) {
    try {
      await this.updateTrainingStatus(trainingId, 'processing');
      
      // Phase 1: List and download resumes from S3
      await this.updateProgress(trainingId, 'Listing resumes from S3...', 0);
      const resumeFiles = await s3Service.getAllResumeFiles();
      const selectedResumes = resumeFiles.slice(0, maxResumes);
      
      await this.updateTrainingField(trainingId, { totalResumes: selectedResumes.length });
      
      // Phase 2: Process resumes for layout analysis
      await this.updateProgress(trainingId, 'Processing resumes for layout analysis...', 10);
      const layoutAnalyses: ResumeLayoutAnalysis[] = [];
      
      for (let i = 0; i < selectedResumes.length; i++) {
        const resume = selectedResumes[i];
        
        try {
          const analysis = await this.processResumeForAnalysis(resume.key);
          layoutAnalyses.push(analysis);
          
          await this.updateTrainingField(trainingId, { processedResumes: i + 1 });
          
          const progress = 10 + ((i + 1) / selectedResumes.length) * 40;
          await this.updateProgress(trainingId, `Processing resume ${i + 1}/${selectedResumes.length}...`, progress);
          
          // Process in batches to avoid memory issues
          if (i > 0 && i % 50 === 0) {
            console.log(`Processed ${i} resumes, taking a brief pause...`);
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
          
        } catch (error) {
          console.error(`Failed to process resume ${resume.key}:`, error);
          // Continue with other resumes
        }
      }

      // Phase 3: Cluster resumes by layout similarity
      await this.updateProgress(trainingId, 'Clustering resumes by layout similarity...', 50);
      const clusters = await resumeLayoutAnalyzer.clusterResumesByLayout(layoutAnalyses);
      
      await this.updateTrainingField(trainingId, { clustersFound: clusters.length });

      // Phase 4: Save clusters to database
      await this.updateProgress(trainingId, 'Saving layout clusters...', 60);
      const savedClusters = await this.saveClusters(trainingId, clusters);

      // Phase 5: Generate templates for each cluster
      await this.updateProgress(trainingId, 'Generating templates...', 70);
      let templatesGenerated = 0;
      
      for (let i = 0; i < savedClusters.length; i++) {
        const cluster = savedClusters[i];
        
        try {
          await this.generateTemplateForCluster(cluster);
          templatesGenerated++;
          
          const progress = 70 + ((i + 1) / savedClusters.length) * 25;
          await this.updateProgress(trainingId, `Generated template ${i + 1}/${savedClusters.length}...`, progress);
          
        } catch (error) {
          console.error(`Failed to generate template for cluster ${cluster.id}:`, error);
        }
      }

      await this.updateTrainingField(trainingId, { templatesGenerated });

      // Phase 6: Complete
      await this.updateProgress(trainingId, 'Pipeline completed successfully!', 100);
      await this.updateTrainingStatus(trainingId, 'completed');
      
      console.log(`Pipeline completed successfully! Generated ${templatesGenerated} templates from ${clusters.length} clusters.`);
      
    } catch (error) {
      console.error('Pipeline failed:', error);
      await this.updateTrainingStatus(trainingId, 'failed', error.message);
      throw error;
    }
  }

  /**
   * Process a single resume for layout analysis
   */
  private async processResumeForAnalysis(resumeKey: string): Promise<ResumeLayoutAnalysis> {
    // Download resume
    const resumeBuffer = await s3Service.downloadResumeFile(resumeKey);
    
    // Convert to image based on file type
    let imageBuffer: Buffer;
    if (resumeKey.toLowerCase().endsWith('.pdf')) {
      imageBuffer = await resumeLayoutAnalyzer.convertPdfToImage(resumeBuffer, resumeKey);
    } else if (resumeKey.toLowerCase().endsWith('.docx')) {
      imageBuffer = await resumeLayoutAnalyzer.convertDocxToImage(resumeBuffer, resumeKey);
    } else {
      throw new Error(`Unsupported file type: ${resumeKey}`);
    }
    
    // Generate visual hash and extract features
    const visualHash = await resumeLayoutAnalyzer.generateVisualHash(imageBuffer);
    const layoutFeatures = await resumeLayoutAnalyzer.extractLayoutFeatures(imageBuffer);
    
    return {
      key: resumeKey,
      visualHash,
      layoutFeatures,
      imageBuffer,
      textContent: '', // Will be extracted during template generation
      clusterScore: 0, // Will be set during clustering
    };
  }

  /**
   * Save clusters to database
   */
  private async saveClusters(trainingId: number, clusters: LayoutCluster[]): Promise<any[]> {
    const savedClusters = [];
    
    for (let i = 0; i < clusters.length; i++) {
      const cluster = clusters[i];
      
      // Upload visual preview to S3
      const previewKey = `cluster-previews/training-${trainingId}/cluster-${i}.png`;
      const previewUrl = await s3Service.uploadFile(previewKey, cluster.visualPreview, 'image/png');
      
      // Save cluster to database
      const [savedCluster] = await db
        .insert(resumeLayoutClusters)
        .values({
          trainingId,
          clusterIndex: i,
          layoutSignature: cluster.signature,
          representativeResumeKey: cluster.representativeResume,
          resumeCount: cluster.resumes.length,
          visualPreviewUrl: previewUrl,
          layoutFeatures: cluster.features,
        })
        .returning();
      
      savedClusters.push(savedCluster);
    }
    
    return savedClusters;
  }

  /**
   * Generate template for a cluster
   */
  private async generateTemplateForCluster(cluster: any) {
    const templateResult = await resumeTemplateGenerator.generateTemplatesFromCluster({
      id: cluster.clusterIndex,
      signature: cluster.layoutSignature,
      resumes: [], // Not needed for generation
      representativeResume: cluster.representativeResumeKey,
      features: cluster.layoutFeatures,
      visualPreview: Buffer.from(''), // Not needed for generation
    });
    
    // Generate template name based on features
    const templateName = this.generateTemplateName(cluster.layoutFeatures, cluster.clusterIndex);
    
    // Save template to database
    await db
      .insert(resumeTemplates)
      .values({
        clusterId: cluster.id,
        name: templateName,
        description: this.generateTemplateDescription(cluster.layoutFeatures),
        category: this.categorizeTemplate(cluster.layoutFeatures),
        htmlTemplate: templateResult.htmlTemplate,
        docxTemplate: templateResult.docxTemplate,
        latexTemplate: templateResult.latexTemplate,
        mergeFields: templateResult.mergeFields,
        visualPreviewUrl: templateResult.previewUrl,
        isActive: true,
        usageCount: 0,
      });
  }

  /**
   * Helper methods
   */
  private async updateTrainingStatus(trainingId: number, status: string, errorLog?: string) {
    const updateData: any = { status };
    
    if (status === 'completed') {
      updateData.completedAt = new Date();
    }
    
    if (errorLog) {
      updateData.errorLog = errorLog;
    }
    
    await db
      .update(resumeTemplateTraining)
      .set(updateData)
      .where(eq(resumeTemplateTraining.id, trainingId));
  }

  private async updateTrainingField(trainingId: number, fields: any) {
    await db
      .update(resumeTemplateTraining)
      .set(fields)
      .where(eq(resumeTemplateTraining.id, trainingId));
  }

  private async updateProgress(trainingId: number, phase: string, progress: number) {
    const callback = this.progressCallbacks.get(trainingId);
    if (callback) {
      const progressData = await this.getPipelineProgress(trainingId);
      if (progressData) {
        progressData.phase = phase;
        progressData.progress = progress;
        callback(progressData);
      }
    }
  }

  private getPhaseFromStatus(status: string): string {
    switch (status) {
      case 'pending': return 'Preparing pipeline...';
      case 'processing': return 'Processing resumes...';
      case 'completed': return 'Pipeline completed';
      case 'failed': return 'Pipeline failed';
      default: return 'Unknown status';
    }
  }

  private calculateProgress(training: any): number {
    if (training.status === 'completed') return 100;
    if (training.status === 'failed') return -1;
    
    const totalSteps = training.totalResumes || 1;
    const completedSteps = training.processedResumes || 0;
    
    return Math.floor((completedSteps / totalSteps) * 80); // Reserve 20% for clustering and template generation
  }

  private generateTemplateName(features: any, index: number): string {
    const layoutType = features.columnLayout === 'two-column' ? 'Two-Column' : 
                      features.columnLayout === 'three-column' ? 'Three-Column' : 'Single-Column';
    const style = features.hasPhoto ? 'with Photo' : 
                 features.hasIcons ? 'with Icons' : 
                 features.colorScheme === 'colorful' ? 'Colorful' : 'Clean';
    
    return `${layoutType} ${style} Template #${index + 1}`;
  }

  private generateTemplateDescription(features: any): string {
    const sections = features.sectionCount;
    const layout = features.columnLayout;
    const style = features.colorScheme === 'colorful' ? 'colorful' : 'professional';
    
    return `A ${style} ${layout} resume template with ${sections} sections${features.hasPhoto ? ', includes space for a profile photo' : ''}${features.hasIcons ? ' and decorative icons' : ''}.`;
  }

  private categorizeTemplate(features: any): string {
    if (features.hasGraphics || features.colorScheme === 'colorful') return 'creative';
    if (features.columnLayout === 'two-column' || features.hasIcons) return 'modern';
    return 'professional';
  }

  /**
   * Subscribe to progress updates
   */
  subscribeToProgress(trainingId: number, callback: (progress: PipelineProgress) => void) {
    this.progressCallbacks.set(trainingId, callback);
  }

  /**
   * Unsubscribe from progress updates
   */
  unsubscribeFromProgress(trainingId: number) {
    this.progressCallbacks.delete(trainingId);
  }
}

export const mlPipelineOrchestrator = new MLPipelineOrchestrator();