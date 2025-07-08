import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileUpload } from "@/components/file-upload";
import { AnalysisResults } from "@/components/analysis-results";
import { FileText, Download, Share2, Sparkles, Bot, Target, Briefcase, ScrollText } from "lucide-react";
import { Link } from "wouter";
import type { ResumeAnalysis } from "@shared/schema";

export default function ResumeAnalysis() {
  const [selectedAnalysis, setSelectedAnalysis] = useState<ResumeAnalysis | null>(null);
  const [targetJob, setTargetJob] = useState("");

  const { data: recentAnalyses, isLoading: isLoadingRecent } = useQuery({
    queryKey: ['/api/analyses/recent'],
  });

  const handleAnalysisComplete = (analysis: ResumeAnalysis) => {
    setSelectedAnalysis(analysis);
  };

  const handleViewAnalysis = (analysis: ResumeAnalysis) => {
    setSelectedAnalysis(analysis);
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else {
      return 'Just now';
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-4">Resume Analysis</h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          Get intelligent insights on your resume with AI-powered analysis. Identify strengths, weaknesses, and actionable improvements to boost your job search success.
        </p>
      </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Upload Section */}
          <div className="lg:col-span-1">
            <Card className="p-6">
              <CardContent className="p-0">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Upload Resume</h3>
                
                <FileUpload 
                  onAnalysisComplete={handleAnalysisComplete}
                  targetJob={targetJob}
                />

                <div className="mt-4 text-xs text-slate-500">
                  Supported formats: PDF, DOCX, TXT (Max 10MB)
                </div>

                <div className="mt-6">
                  <Label htmlFor="targetJob" className="text-sm font-medium text-slate-700">
                    Target Job/Industry (Optional)
                  </Label>
                  <Input
                    id="targetJob"
                    type="text"
                    placeholder="e.g., Software Engineer, Healthcare, Marketing"
                    value={targetJob}
                    onChange={(e) => setTargetJob(e.target.value)}
                    className="mt-2"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Recent Analyses */}
            <Card className="p-6 mt-6">
              <CardContent className="p-0">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Recent Analyses</h3>
                {isLoadingRecent ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="animate-pulse">
                        <div className="h-16 bg-slate-200 rounded-lg"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {recentAnalyses?.length > 0 ? (
                      recentAnalyses.map((analysis: ResumeAnalysis) => (
                        <div key={analysis.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                          <div className="flex items-center space-x-3">
                            <FileText className="text-slate-400" size={16} />
                            <div>
                              <p className="text-sm font-medium text-slate-900">{analysis.filename}</p>
                              <p className="text-xs text-slate-500">{formatTimeAgo(analysis.createdAt)}</p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewAnalysis(analysis)}
                            className="text-primary hover:text-blue-700"
                          >
                            View
                          </Button>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-slate-500 text-center py-4">No analyses yet</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Analysis Results */}
          <div className="lg:col-span-2">
            <Card className="p-6">
              <CardContent className="p-0">
                {selectedAnalysis ? (
                  <>
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold text-slate-900">Analysis Results</h3>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-slate-500">Last analyzed:</span>
                        <span className="text-sm font-medium text-slate-900">
                          {formatTimeAgo(selectedAnalysis.createdAt)}
                        </span>
                      </div>
                    </div>

                    <AnalysisResults analysis={selectedAnalysis} />

                    {/* Action Buttons */}
                    <div className="mt-8 flex flex-col sm:flex-row gap-4">
                      <Button className="flex-1 bg-primary text-white hover:bg-blue-700">
                        <Download className="mr-2" size={16} />
                        Download Report
                      </Button>
                      <Button variant="outline" className="flex-1">
                        <Share2 className="mr-2" size={16} />
                        Share Analysis
                      </Button>
                      <Button variant="outline" className="flex-1" onClick={() => setSelectedAnalysis(null)}>
                        <Sparkles className="mr-2" size={16} />
                        Analyze Again
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12">
                    <div className="mx-auto w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                      <Bot className="text-slate-400" size={24} />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">No Analysis Yet</h3>
                    <p className="text-slate-600">Upload your resume to get started with AI-powered analysis</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
    </div>
  );
}
