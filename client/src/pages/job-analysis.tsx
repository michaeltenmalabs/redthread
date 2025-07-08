import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { AlertTriangle, CheckCircle, DollarSign, MessageSquare, ScrollText } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { JobAnalysisResult } from "@shared/schema";

import { Link } from "wouter";
import { FileText, Briefcase } from "lucide-react";

export default function JobAnalysis() {
  const [jobPost, setJobPost] = useState("");
  const [location, setLocation] = useState("");
  const [analysis, setAnalysis] = useState<JobAnalysisResult | null>(null);

  const analyzeJobMutation = useMutation({
    mutationFn: async (data: { jobPost: string; location?: string }) => {
      const response = await apiRequest("/api/analyze-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return response.json() as Promise<JobAnalysisResult>;
    },
    onSuccess: (data) => {
      setAnalysis(data);
    },
  });

  const handleAnalyze = () => {
    if (!jobPost.trim()) return;
    analyzeJobMutation.mutate({
      jobPost: jobPost.trim(),
      location: location.trim() || undefined,
    });
  };

  const getScoreColor = (score: number) => {
    if (score >= 8) return "text-green-600";
    if (score >= 6) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBadgeVariant = (score: number) => {
    if (score >= 8) return "default";
    if (score >= 6) return "secondary";
    return "destructive";
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Briefcase className="text-white text-sm" />
                </div>
                <h1 className="text-xl font-bold text-slate-900">RedThread</h1>
              </div>
            </div>
            <nav className="hidden md:flex items-center space-x-6">
              <Link href="/resume-analysis">
                <span className="text-slate-600 hover:text-primary transition-colors cursor-pointer">Resume Analysis</span>
              </Link>
              <span className="text-primary font-medium">Job Analysis</span>
              <Link href="/contract-analysis">
                <span className="text-slate-600 hover:text-primary transition-colors cursor-pointer">Contract Analysis</span>
              </Link>
            </nav>
            <div className="flex items-center space-x-4">
              <Button className="bg-primary text-white hover:bg-blue-700">
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Job Posting Analysis</h1>
          <p className="text-muted-foreground">
            Analyze job postings to uncover hidden concerns, missing information, and compensation insights.
          </p>
        </div>

      <div className="grid gap-6">
        {/* Input Section */}
        <Card>
          <CardHeader>
            <CardTitle>Analyze Job Posting</CardTitle>
            <CardDescription>
              Paste the job posting text and optionally add location for salary benchmarking.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="jobPost">Job Posting Text</Label>
              <Textarea
                id="jobPost"
                placeholder="Paste the complete job posting here..."
                value={jobPost}
                onChange={(e) => setJobPost(e.target.value)}
                className="min-h-[200px] mt-2"
              />
            </div>
            <div>
              <Label htmlFor="location">Location (Optional)</Label>
              <Input
                id="location"
                placeholder="e.g., San Francisco, CA"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-2"
              />
            </div>
            <Button 
              onClick={handleAnalyze}
              disabled={!jobPost.trim() || analyzeJobMutation.isPending}
              className="w-full"
            >
              {analyzeJobMutation.isPending ? "Analyzing..." : "Analyze Job Posting"}
            </Button>
          </CardContent>
        </Card>

        {/* Results Section */}
        {analysis && (
          <div className="space-y-6">
            {/* Overall Score */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  Job Quality Score
                  <Badge variant={getScoreBadgeVariant(analysis.overallScore)}>
                    {analysis.overallScore}/10
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Progress value={analysis.overallScore * 10} className="w-full" />
                  <p className="text-sm text-muted-foreground">
                    Based on completeness, transparency, and candidate-friendliness
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Compensation Benchmark */}
            {analysis.compBenchmark && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5" />
                    Compensation Benchmark
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600 mb-2">
                    {analysis.compBenchmark.range}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {analysis.compBenchmark.source}
                  </p>
                  {analysis.compBenchmark.notes && (
                    <p className="text-sm mt-2">{analysis.compBenchmark.notes}</p>
                  )}
                </CardContent>
              </Card>
            )}

            <div className="grid md:grid-cols-2 gap-6">
              {/* Strengths */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-5 w-5" />
                    Strengths
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {analysis.strengths.map((strength, index) => (
                      <li key={index} className="flex flex-col space-y-1">
                        <div className="font-medium">{strength.title}</div>
                        <div className="text-sm text-muted-foreground">
                          {strength.description}
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              {/* Concerns */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-amber-600">
                    <AlertTriangle className="h-5 w-5" />
                    Concerns
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {analysis.concerns.map((concern, index) => (
                      <li key={index} className="flex flex-col space-y-1">
                        <div className="font-medium">{concern.title}</div>
                        <div className="text-sm text-muted-foreground">
                          {concern.description}
                        </div>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            {/* Questions to Ask */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Smart Questions to Ask
                </CardTitle>
                <CardDescription>
                  Use these questions during interviews to clarify ambiguities and gather important information.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {analysis.questionsToAsk.map((question, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-muted-foreground mt-1">•</span>
                      <span className="text-sm">{question}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
    </div>
  );
}