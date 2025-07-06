import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, AlertTriangle, Lightbulb, Bot, Star, MinusCircle } from "lucide-react";
import type { ResumeAnalysis } from "@shared/schema";

interface AnalysisResultsProps {
  analysis: ResumeAnalysis;
}

export function AnalysisResults({ analysis }: AnalysisResultsProps) {
  const getImpactColor = (impact: string) => {
    switch (impact) {
      case "High Impact":
        return "bg-red-100 text-red-800";
      case "Medium Impact":
        return "bg-yellow-100 text-yellow-800";
      case "Low Impact":
        return "bg-green-100 text-green-800";
      default:
        return "bg-slate-100 text-slate-800";
    }
  };

  return (
    <div className="space-y-6">
      {/* Analysis Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-800">Overall Score</p>
                <p className="text-2xl font-bold text-green-900">{analysis.overallScore}</p>
              </div>
              <CheckCircle className="text-green-600" size={20} />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-800">ATS Compatibility</p>
                <p className="text-2xl font-bold text-blue-900">{analysis.atsScore}%</p>
              </div>
              <Bot className="text-blue-600" size={20} />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-purple-50 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-800">Match Score</p>
                <p className="text-2xl font-bold text-purple-900">{analysis.matchScore}%</p>
              </div>
              <Star className="text-purple-600" size={20} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analysis */}
      <div className="space-y-6">
        {/* Strengths Section */}
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="text-green-600" size={16} />
              </div>
              <h4 className="text-lg font-semibold text-slate-900">Strengths</h4>
              <Badge variant="secondary" className="bg-green-100 text-green-800">
                {analysis.strengths.length} identified
              </Badge>
            </div>
            <div className="space-y-3">
              {analysis.strengths.map((strength, index) => (
                <div key={index} className="flex items-start space-x-3">
                  <Star className="text-yellow-500 mt-1 flex-shrink-0" size={16} />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{strength.title}</p>
                    <p className="text-sm text-slate-600">{strength.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Weaknesses Section */}
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="text-red-600" size={16} />
              </div>
              <h4 className="text-lg font-semibold text-slate-900">Areas for Improvement</h4>
              <Badge variant="secondary" className="bg-red-100 text-red-800">
                {analysis.weaknesses.length} identified
              </Badge>
            </div>
            <div className="space-y-3">
              {analysis.weaknesses.map((weakness, index) => (
                <div key={index} className="flex items-start space-x-3">
                  <MinusCircle className="text-red-500 mt-1 flex-shrink-0" size={16} />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{weakness.title}</p>
                    <p className="text-sm text-slate-600">{weakness.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Actionable Improvements Section */}
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <Lightbulb className="text-blue-600" size={16} />
              </div>
              <h4 className="text-lg font-semibold text-slate-900">Actionable Improvements</h4>
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                {analysis.improvements.length} recommendations
              </Badge>
            </div>
            <div className="space-y-4">
              {analysis.improvements.map((improvement, index) => (
                <Card key={index} className="bg-blue-50 border-blue-200">
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold mt-0.5 flex-shrink-0">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-blue-900">{improvement.title}</p>
                        <p className="text-sm text-blue-700 mt-1">{improvement.description}</p>
                        <div className="mt-2">
                          <Badge className={`text-xs ${getImpactColor(improvement.impact)}`}>
                            {improvement.impact}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ATS Analysis Section */}
        <Card className="border-slate-200">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                <Bot className="text-purple-600" size={16} />
              </div>
              <h4 className="text-lg font-semibold text-slate-900">ATS Compatibility</h4>
              <Badge 
                variant="secondary" 
                className={analysis.atsScore >= 80 ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}
              >
                {analysis.atsScore}% Compatible
              </Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* ATS Risks */}
              <Card className="bg-red-50 border-red-200">
                <CardContent className="p-4">
                  <h5 className="font-medium text-red-900 mb-3">Risks Identified</h5>
                  <div className="space-y-2">
                    {analysis.atsRisks.map((risk, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <AlertTriangle className="text-red-500 flex-shrink-0" size={12} />
                        <span className="text-sm text-red-700">{risk}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* ATS Mitigation */}
              <Card className="bg-green-50 border-green-200">
                <CardContent className="p-4">
                  <h5 className="font-medium text-green-900 mb-3">Mitigation Steps</h5>
                  <div className="space-y-2">
                    {analysis.atsMitigation.map((step, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <CheckCircle className="text-green-500 flex-shrink-0" size={12} />
                        <span className="text-sm text-green-700">{step}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
