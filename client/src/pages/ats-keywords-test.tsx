import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest } from "@/lib/queryClient";

interface AnalysisResult {
  exactMatches: Record<string, number>;
  smartMatches: Record<string, number>;
  detailedMatches: {
    exactMatches: Record<string, string[]>;
    smartMatches: Record<string, string[]>;
  };
  totalExactMatches: number;
  totalSmartMatches: number;
}

export default function ATSKeywordsTest() {
  const [resumeText, setResumeText] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [categoryStats, setCategoryStats] = useState<any>(null);

  const handleAnalyze = async () => {
    if (!resumeText.trim()) return;
    
    setIsLoading(true);
    try {
      const response = await apiRequest("POST", "/api/ats-keywords/analyze", {
        resumeText: resumeText.trim()
      });
      setAnalysis(response.analysis);
    } catch (error) {
      console.error("Analysis failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadCategoryStats = async () => {
    try {
      const response = await apiRequest("GET", "/api/ats-keywords/categories");
      setCategoryStats(response);
    } catch (error) {
      console.error("Failed to load category stats:", error);
    }
  };

  const sampleResume = `John Smith
Software Engineer
john.smith@email.com | (555) 123-4567

EXPERIENCE
Software Developer at TechCorp (2021-2024)
• Developed web applications using JavaScript, React, and Node.js
• Worked with databases including PostgreSQL and MongoDB
• Collaborated with cross-functional teams using Agile methodologies
• Implemented CI/CD pipelines using GitHub Actions and AWS

Junior Developer at StartupInc (2019-2021)
• Built responsive websites using HTML, CSS, and JavaScript
• Used Python for data analysis and automation scripts
• Managed version control with Git and GitHub
• Worked with REST APIs and third-party integrations

SKILLS
Programming Languages: JavaScript, Python, TypeScript, Java
Frameworks: React, Node.js, Express, Django
Databases: PostgreSQL, MongoDB, MySQL
Tools: Git, Docker, AWS, Microsoft Office, Adobe Photoshop
Soft Skills: Problem solving, communication, teamwork, critical thinking`;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">ATS Keywords Analysis Test</h1>
        <p className="text-muted-foreground">
          Test the ATS keyword matching system with exact and smart matching capabilities
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Section */}
        <Card>
          <CardHeader>
            <CardTitle>Resume Text Input</CardTitle>
            <CardDescription>
              Paste your resume text below to analyze ATS keyword matches
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="Paste your resume text here..."
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              className="min-h-[300px]"
            />
            <div className="flex gap-2">
              <Button 
                onClick={handleAnalyze} 
                disabled={!resumeText.trim() || isLoading}
                className="flex-1"
              >
                {isLoading ? "Analyzing..." : "Analyze Keywords"}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setResumeText(sampleResume)}
              >
                Use Sample
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results Section */}
        <Card>
          <CardHeader>
            <CardTitle>Analysis Results</CardTitle>
            <CardDescription>
              ATS keyword matching results by category
            </CardDescription>
          </CardHeader>
          <CardContent>
            {analysis ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-700">
                      {analysis.totalExactMatches}
                    </div>
                    <div className="text-sm text-green-600">Exact Matches</div>
                  </div>
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-700">
                      {analysis.totalSmartMatches}
                    </div>
                    <div className="text-sm text-blue-600">Smart Matches</div>
                  </div>
                </div>

                <Tabs defaultValue="summary" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="summary">Summary</TabsTrigger>
                    <TabsTrigger value="detailed">Detailed</TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="summary" className="space-y-3">
                    {Object.entries(analysis.exactMatches).map(([category, count]) => (
                      <div key={category} className="flex justify-between items-center p-2 border rounded">
                        <span className="font-medium">{category}</span>
                        <div className="flex gap-2">
                          <Badge variant="default">{count} exact</Badge>
                          <Badge variant="secondary">{analysis.smartMatches[category]} smart</Badge>
                        </div>
                      </div>
                    ))}
                  </TabsContent>
                  
                  <TabsContent value="detailed" className="space-y-3">
                    {Object.entries(analysis.detailedMatches.exactMatches).map(([category, keywords]) => (
                      <div key={category} className="space-y-2">
                        <h4 className="font-semibold">{category}</h4>
                        <div className="space-y-1">
                          {keywords.length > 0 && (
                            <div>
                              <span className="text-sm text-green-600 font-medium">Exact: </span>
                              {keywords.map((keyword, i) => (
                                <Badge key={i} variant="default" className="mr-1 mb-1 text-xs">
                                  {keyword}
                                </Badge>
                              ))}
                            </div>
                          )}
                          {analysis.detailedMatches.smartMatches[category]?.length > 0 && (
                            <div>
                              <span className="text-sm text-blue-600 font-medium">Smart: </span>
                              {analysis.detailedMatches.smartMatches[category].map((keyword, i) => (
                                <Badge key={i} variant="secondary" className="mr-1 mb-1 text-xs">
                                  {keyword}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </TabsContent>
                </Tabs>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">
                Enter resume text and click "Analyze Keywords" to see results
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Category Stats */}
      <Card>
        <CardHeader>
          <CardTitle>ATS Keywords Database</CardTitle>
          <CardDescription>
            Overview of available keyword categories
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4">
            <Button onClick={loadCategoryStats} variant="outline">
              Load Database Stats
            </Button>
          </div>
          
          {categoryStats && (
            <div className="space-y-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold">{categoryStats.totalKeywords}</div>
                <div className="text-sm text-gray-600">Total Keywords</div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(categoryStats.categories).map(([category, stats]: [string, any]) => (
                  <div key={category} className="p-3 border rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="font-semibold">{category}</h4>
                      <Badge>{stats.count} keywords</Badge>
                    </div>
                    <div className="text-sm text-gray-600">
                      Examples: {stats.examples.slice(0, 3).join(", ")}...
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}