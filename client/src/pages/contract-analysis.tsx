import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, CheckCircle, FileText, Briefcase, ScrollText, MessageSquare, Scale, Shield, Upload } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { ContractFileUpload } from "@/components/contract-file-upload";
import type { ContractAnalysisResult } from "@shared/schema";

export default function ContractAnalysis() {
  const [contractText, setContractText] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [analysis, setAnalysis] = useState<ContractAnalysisResult | null>(null);

  const analyzeContractMutation = useMutation({
    mutationFn: async (data: { contractText: string; jurisdiction?: string }) => {
      const response = await apiRequest("POST", "/api/analyze-contract", data);
      return response.json() as Promise<ContractAnalysisResult>;
    },
    onSuccess: (data) => {
      setAnalysis(data);
    },
  });

  const handleAnalyze = () => {
    if (!contractText.trim()) return;
    analyzeContractMutation.mutate({
      contractText: contractText.trim(),
      jurisdiction: jurisdiction.trim() || undefined,
    });
  };

  const getRiskScoreColor = (score: number) => {
    if (score >= 7) return "text-red-600";
    if (score >= 4) return "text-yellow-600";
    return "text-green-600";
  };

  const getRiskBadgeVariant = (score: number) => {
    if (score >= 7) return "destructive";
    if (score >= 4) return "secondary";
    return "default";
  };

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case "High": return "text-red-600";
      case "Medium": return "text-yellow-600";
      case "Low": return "text-green-600";
      default: return "text-gray-600";
    }
  };

  const getEnforceabilityColor = (enforceability: string) => {
    switch (enforceability) {
      case "Likely Enforceable": return "text-red-600";
      case "Questionable": return "text-yellow-600";
      case "Likely Unenforceable": return "text-green-600";
      default: return "text-gray-600";
    }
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
                  <ScrollText className="text-white text-sm" />
                </div>
                <h1 className="text-xl font-bold text-slate-900">RedThread</h1>
              </div>
            </div>
            <nav className="hidden md:flex items-center space-x-6">
              <Link href="/resume-analysis">
                <span className="text-slate-600 hover:text-primary transition-colors cursor-pointer">Resume Analysis</span>
              </Link>
              <Link href="/job-analysis">
                <span className="text-slate-600 hover:text-primary transition-colors cursor-pointer">Job Analysis</span>
              </Link>
              <span className="text-primary font-medium">Contract Analysis</span>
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
          <h1 className="text-3xl font-bold mb-2">Contract Analysis</h1>
          <p className="text-muted-foreground">
            Analyze contracts and offer letters to identify concerning clauses, jurisdictional implications, and get plain-language explanations.
          </p>
        </div>

      <div className="grid gap-6">
        {/* Input Section */}
        <Tabs defaultValue="text" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="text">Text Input</TabsTrigger>
            <TabsTrigger value="upload">File Upload</TabsTrigger>
          </TabsList>
          
          <TabsContent value="text">
            <Card>
              <CardHeader>
                <CardTitle>Analyze Contract Text</CardTitle>
                <CardDescription>
                  Paste your contract text and optionally specify jurisdiction for region-specific analysis.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="contractText">Contract Text</Label>
                  <Textarea
                    id="contractText"
                    placeholder="Paste your contract, offer letter, or employment agreement here..."
                    value={contractText}
                    onChange={(e) => setContractText(e.target.value)}
                    className="min-h-[200px] mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="jurisdiction">Jurisdiction (Optional)</Label>
                  <Input
                    id="jurisdiction"
                    placeholder="e.g., California, Quebec, New York"
                    value={jurisdiction}
                    onChange={(e) => setJurisdiction(e.target.value)}
                    className="mt-2"
                  />
                </div>
                <Button 
                  onClick={handleAnalyze}
                  disabled={!contractText.trim() || analyzeContractMutation.isPending}
                  className="w-full"
                >
                  {analyzeContractMutation.isPending ? "Analyzing..." : "Analyze Contract"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="upload">
            <ContractFileUpload 
              onAnalysisComplete={setAnalysis} 
              jurisdiction={jurisdiction}
            />
            <div className="mt-4">
              <Label htmlFor="uploadJurisdiction">Jurisdiction (Optional)</Label>
              <Input
                id="uploadJurisdiction"
                placeholder="e.g., California, Quebec, New York"
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                className="mt-2"
              />
            </div>
          </TabsContent>
        </Tabs>

        {/* Results Section */}
        {analysis && (
          <div className="space-y-6">
            {/* Overall Risk Score */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Overall Risk Assessment
                  </span>
                  <Badge variant={getRiskBadgeVariant(analysis.overallRiskScore)}>
                    {analysis.overallRiskScore}/10
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Progress value={analysis.overallRiskScore * 10} className="w-full" />
                  <p className="text-sm text-muted-foreground">
                    Risk level based on concerning clauses and jurisdictional factors
                  </p>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm">{analysis.summary}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Concerning Clauses */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-red-600">
                    <AlertTriangle className="h-5 w-5" />
                    Concerning Clauses
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analysis.concerningClauses.map((clause, index) => (
                      <div key={index} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium">{clause.title}</h4>
                          <Badge 
                            variant={clause.riskLevel === "High" ? "destructive" : clause.riskLevel === "Medium" ? "secondary" : "outline"}
                          >
                            {clause.riskLevel} Risk
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {clause.description}
                        </p>
                        <div className="bg-blue-50 p-3 rounded-md">
                          <p className="text-sm font-medium text-blue-800 mb-1">Plain Language:</p>
                          <p className="text-sm text-blue-700">{clause.plainLanguage}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Jurisdictional Notes */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Scale className="h-5 w-5" />
                    Jurisdictional Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analysis.jurisdictionalNotes.map((note, index) => (
                      <div key={index} className="border rounded-lg p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium">{note.jurisdiction}</h4>
                          <Badge 
                            variant="outline"
                            className={getEnforceabilityColor(note.enforceability)}
                          >
                            {note.enforceability}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {note.implications}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Questions to Ask */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  Questions to Ask Before Signing
                </CardTitle>
                <CardDescription>
                  Use these questions to clarify risks and negotiate better terms.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {analysis.questionsToAsk.map((question, index) => (
                    <li key={index} className="flex items-start gap-3 p-3 bg-amber-50 rounded-lg">
                      <span className="text-amber-600 mt-1 font-bold">?</span>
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