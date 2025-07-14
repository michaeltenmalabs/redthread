import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText, AlertTriangle, CheckCircle, Download, Upload, Eye, Edit } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import type { ContractAnalysisResult } from '@shared/schema';

interface PDFAnnotation {
  id: string;
  type: 'highlight' | 'note' | 'concern';
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  text: string;
  severity?: 'high' | 'medium' | 'low';
}

export default function ContractPDFEditor() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [originalFileUrl, setOriginalFileUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ContractAnalysisResult | null>(null);
  const [annotations, setAnnotations] = useState<PDFAnnotation[]>([]);
  const [isConverting, setIsConverting] = useState(false);
  const [conversionProgress, setConversionProgress] = useState(0);
  const [activeTab, setActiveTab] = useState('upload');
  const [editMode, setEditMode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfViewerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const convertAndAnalyzeMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await apiRequest('POST', '/api/convert-and-analyze-contract', formData);
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    },
    onSuccess: (data) => {
      setAnalysis(data.analysis);
      setPdfUrl(data.pdfUrl);
      
      // Don't create local file URL - use server-generated PDF instead
      
      generateAnnotationsFromAnalysis(data.analysis);
      setIsConverting(false);
      setConversionProgress(100);
      setActiveTab('editor');
      toast({
        title: "Contract Analyzed",
        description: `Found ${data.analysis.concerningClauses.length} concerning clauses`,
      });
    },
    onError: (error) => {
      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const generateAnnotationsFromAnalysis = (analysisResult: ContractAnalysisResult) => {
    const newAnnotations: PDFAnnotation[] = [];
    
    // Create annotations for concerning clauses
    analysisResult.concerningClauses.forEach((clause, index) => {
      const severityColor = clause.riskLevel === 'High' ? '#ef4444' : 
                           clause.riskLevel === 'Medium' ? '#f59e0b' : '#10b981';
      
      newAnnotations.push({
        id: `concern-${index}`,
        type: 'concern',
        page: 1, // Would need actual page detection
        x: 50 + (index * 20), // Simulated positions
        y: 100 + (index * 60),
        width: 400,
        height: 40,
        color: severityColor,
        text: clause.title,
        severity: clause.riskLevel.toLowerCase() as 'high' | 'medium' | 'low'
      });
    });

    // Create annotations for jurisdictional notes
    analysisResult.jurisdictionalNotes.forEach((note, index) => {
      newAnnotations.push({
        id: `jurisdiction-${index}`,
        type: 'note',
        page: 1,
        x: 50,
        y: 300 + (index * 80),
        width: 450,
        height: 60,
        color: '#3b82f6',
        text: note.implications
      });
    });

    setAnnotations(newAnnotations);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'text/plain'
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      toast({
        title: "Invalid File Type",
        description: "Please upload a PDF, Word document, or text file",
        variant: "destructive",
      });
      return;
    }

    setFile(selectedFile);
    setIsConverting(true);
    setConversionProgress(0);
    
    // Don't switch tabs immediately - stay on upload tab to show progress

    // Simulate conversion progress
    const progressInterval = setInterval(() => {
      setConversionProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 200);

    convertAndAnalyzeMutation.mutate(selectedFile);
  };

  const handleDownloadPDF = () => {
    if (!pdfUrl) return;
    
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = `${file?.name || 'contract'}_annotated.pdf`;
    link.click();
  };

  const addAnnotation = (x: number, y: number, text: string, type: 'highlight' | 'note' = 'note') => {
    const newAnnotation: PDFAnnotation = {
      id: `annotation-${Date.now()}`,
      type,
      page: 1,
      x,
      y,
      width: 200,
      height: 30,
      color: type === 'highlight' ? '#fbbf24' : '#60a5fa',
      text
    };
    setAnnotations(prev => [...prev, newAnnotation]);
  };

  const removeAnnotation = (id: string) => {
    setAnnotations(prev => prev.filter(ann => ann.id !== id));
  };

  useEffect(() => {
    if (convertAndAnalyzeMutation.isSuccess) {
      setIsConverting(false);
      setConversionProgress(100);
    }
  }, [convertAndAnalyzeMutation.isSuccess]);

  return (
    <div className="min-h-screen bg-white">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-black mb-2">Contract PDF Editor</h1>
          <p className="text-gray-600">Upload, convert, analyze, and annotate your contracts</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="upload">Upload & Convert</TabsTrigger>
            <TabsTrigger value="editor" disabled={!pdfUrl}>PDF Editor</TabsTrigger>
            <TabsTrigger value="analysis" disabled={!analysis}>Analysis</TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Upload Contract
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.doc,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  
                  {!file ? (
                    <div className="space-y-4">
                      <FileText className="mx-auto h-12 w-12 text-gray-400" />
                      <div>
                        <p className="text-lg font-medium">Upload your contract</p>
                        <p className="text-sm text-gray-500">PDF, Word, or Text files supported</p>
                      </div>
                      <Button
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-red-600 hover:bg-red-700 text-white rounded-full"
                      >
                        Choose File
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-center gap-2">
                        <FileText className="h-5 w-5 text-green-600" />
                        <span className="font-medium">{file.name}</span>
                      </div>
                      
                      {isConverting && (
                        <div className="space-y-2">
                          <p className="text-sm text-gray-600">Converting and analyzing...</p>
                          <Progress value={conversionProgress} className="w-full" />
                        </div>
                      )}
                      
                      {!isConverting && (
                        <Button
                          onClick={() => fileInputRef.current?.click()}
                          variant="outline"
                          className="rounded-full"
                        >
                          Choose Different File
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="editor" className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  onClick={() => setEditMode(!editMode)}
                  variant={editMode ? "default" : "outline"}
                  className="rounded-full"
                >
                  {editMode ? <Eye className="h-4 w-4 mr-2" /> : <Edit className="h-4 w-4 mr-2" />}
                  {editMode ? 'View Mode' : 'Edit Mode'}
                </Button>
                
                <Button
                  onClick={handleDownloadPDF}
                  variant="outline"
                  className="rounded-full"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>
              </div>
              
              <div className="flex items-center gap-2">
                <Badge variant="outline">{annotations.length} annotations</Badge>
                {analysis && (
                  <Badge 
                    variant={analysis.overallRiskScore >= 7 ? "destructive" : 
                            analysis.overallRiskScore >= 4 ? "default" : "secondary"}
                  >
                    Risk Score: {analysis.overallRiskScore}/10
                  </Badge>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              {/* PDF Viewer */}
              <div className="lg:col-span-3">
                <Card>
                  <CardContent className="p-0">
                    <div 
                      ref={pdfViewerRef}
                      className="relative bg-gray-100 h-[800px] overflow-auto"
                    >
                      {pdfUrl ? (
                        <div className="relative bg-white">
                          {/* PDF Viewer Alternative for Brave Browser */}
                          <div className="w-full h-full flex flex-col">
                            <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
                              <span className="text-sm font-medium">Contract PDF View</span>
                              <div className="flex gap-2">
                                <Button
                                  onClick={() => window.open(pdfUrl, '_blank')}
                                  variant="outline"
                                  size="sm"
                                  className="rounded-full"
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  Open in New Tab
                                </Button>
                                <Button
                                  onClick={handleDownloadPDF}
                                  variant="outline"
                                  size="sm"
                                  className="rounded-full"
                                >
                                  <Download className="h-4 w-4 mr-1" />
                                  Download
                                </Button>
                              </div>
                            </div>
                            
                            {/* PDF Viewer with annotations */}
                            <div className="flex-1 overflow-auto bg-white relative">
                              {pdfUrl && (
                                <div className="h-[600px] relative bg-white">
                                  {/* Alternative PDF display approach */}
                                  <div className="w-full h-full bg-gray-100 rounded-lg border border-gray-200 relative overflow-hidden">
                                    {/* PDF Preview Header */}
                                    <div className="bg-gray-50 border-b p-4 flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        <FileText className="h-5 w-5 text-gray-600" />
                                        <span className="font-medium text-gray-800">Contract Analysis PDF</span>
                                      </div>
                                      <div className="flex gap-2">
                                        <Button
                                          onClick={() => window.open(pdfUrl, '_blank')}
                                          variant="outline"
                                          size="sm"
                                          className="rounded-full"
                                        >
                                          <Eye className="h-4 w-4 mr-1" />
                                          View PDF
                                        </Button>
                                        <Button
                                          onClick={handleDownloadPDF}
                                          variant="outline"
                                          size="sm"
                                          className="rounded-full"
                                        >
                                          <Download className="h-4 w-4 mr-1" />
                                          Download
                                        </Button>
                                      </div>
                                    </div>
                                    
                                    {/* Contract Preview with Annotations */}
                                    <div className="p-6 bg-white h-full overflow-auto relative">
                                      <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-lg p-8 relative min-h-[800px]">
                                        {/* Document header */}
                                        <div className="text-center mb-8">
                                          <h1 className="text-2xl font-bold text-gray-800 mb-2">Employment Contract Analysis</h1>
                                          <p className="text-gray-600">Risk Assessment & Concerning Clauses</p>
                                        </div>
                                        
                                        {/* Risk Score */}
                                        <div className="mb-8 p-4 bg-gray-50 rounded-lg">
                                          <div className="flex items-center justify-between">
                                            <span className="text-lg font-semibold">Overall Risk Score:</span>
                                            <Badge 
                                              variant={analysis?.overallRiskScore >= 7 ? "destructive" : 
                                                      analysis?.overallRiskScore >= 4 ? "default" : "secondary"}
                                              className="text-lg px-3 py-1"
                                            >
                                              {analysis?.overallRiskScore}/10
                                            </Badge>
                                          </div>
                                        </div>
                                        
                                        {/* Concerning Clauses */}
                                        <div className="space-y-6">
                                          {analysis?.concerningClauses?.map((clause, index) => (
                                            <div
                                              key={index}
                                              className={`p-6 rounded-lg border-l-4 relative ${
                                                clause.riskLevel === 'High' ? 'border-red-500 bg-red-50' :
                                                clause.riskLevel === 'Medium' ? 'border-yellow-500 bg-yellow-50' :
                                                'border-green-500 bg-green-50'
                                              }`}
                                            >
                                              {/* Annotation overlay */}
                                              <div
                                                className="absolute -inset-1 border-2 rounded-lg pointer-events-none"
                                                style={{
                                                  borderColor: clause.riskLevel === 'High' ? '#ef4444' : 
                                                               clause.riskLevel === 'Medium' ? '#f59e0b' : '#10b981',
                                                  backgroundColor: `${clause.riskLevel === 'High' ? '#ef4444' : 
                                                                   clause.riskLevel === 'Medium' ? '#f59e0b' : '#10b981'}20`,
                                                }}
                                              />
                                              
                                              <div className="relative z-10">
                                                <div className="flex items-start gap-3">
                                                  <AlertTriangle className={`h-5 w-5 mt-1 ${
                                                    clause.riskLevel === 'High' ? 'text-red-600' :
                                                    clause.riskLevel === 'Medium' ? 'text-yellow-600' :
                                                    'text-green-600'
                                                  }`} />
                                                  <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-2">
                                                      <h3 className="font-bold text-lg">{clause.title}</h3>
                                                      <Badge
                                                        variant={
                                                          clause.riskLevel === 'High' ? 'destructive' :
                                                          clause.riskLevel === 'Medium' ? 'default' : 'secondary'
                                                        }
                                                      >
                                                        {clause.riskLevel} Risk
                                                      </Badge>
                                                    </div>
                                                    <p className="text-gray-700 mb-3">{clause.description}</p>
                                                    <div className="bg-blue-50 p-3 rounded border-l-4 border-blue-400">
                                                      <p className="text-sm font-medium text-blue-800 mb-1">Plain English:</p>
                                                      <p className="text-blue-700">{clause.plainLanguage}</p>
                                                    </div>
                                                  </div>
                                                </div>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                        
                                        {/* Jurisdictional Notes */}
                                        {analysis?.jurisdictionalNotes && analysis.jurisdictionalNotes.length > 0 && (
                                          <div className="mt-8 p-6 bg-blue-50 rounded-lg">
                                            <h3 className="font-bold text-lg mb-4">Jurisdictional Analysis</h3>
                                            {analysis.jurisdictionalNotes.map((note, index) => (
                                              <div key={index} className="mb-4 last:mb-0">
                                                <div className="flex items-center gap-2 mb-2">
                                                  <span className="font-semibold">{note.jurisdiction}:</span>
                                                  <Badge variant={
                                                    note.enforceability === 'Likely Enforceable' ? 'destructive' :
                                                    note.enforceability === 'Questionable' ? 'default' : 'secondary'
                                                  }>
                                                    {note.enforceability}
                                                  </Badge>
                                                </div>
                                                <p className="text-gray-700">{note.implications}</p>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  
                                  {/* Simulated annotation overlays for visual effect */}
                                  <div className="absolute inset-0 pointer-events-none">
                                    {annotations.map((annotation) => (
                                      <div
                                        key={annotation.id}
                                        className="absolute border-2 cursor-pointer rounded pointer-events-auto opacity-30"
                                        style={{
                                          left: `${annotation.x}px`,
                                          top: `${annotation.y + 60}px`,
                                          width: `${Math.min(annotation.width, 100)}px`,
                                          height: `${annotation.height}px`,
                                          backgroundColor: `${annotation.color}20`,
                                          borderColor: annotation.color,
                                          zIndex: 5,
                                        }}
                                        title={annotation.text}
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}
                              
                              {!pdfUrl && (
                                <div className="bg-gray-100 min-h-[600px] p-8 rounded shadow-sm relative flex items-center justify-center">
                                  <div className="text-center">
                                    <FileText className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                                    <h3 className="text-lg font-bold mb-4">Contract Analysis View</h3>
                                    <p className="text-sm text-gray-600 mb-6">
                                      Upload a contract to see the analyzed PDF displayed here with highlighted concerning clauses.
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-gray-500">Upload a contract to view PDF</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Annotations Panel */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Annotations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[700px]">
                      <div className="space-y-4">
                        {annotations.length === 0 ? (
                          <p className="text-sm text-gray-500 text-center py-8">
                            No annotations yet
                          </p>
                        ) : (
                          annotations.map((annotation) => (
                            <div
                              key={annotation.id}
                              className="p-3 border rounded-lg space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <Badge
                                  variant={annotation.type === 'concern' ? "destructive" : "default"}
                                >
                                  {annotation.type}
                                </Badge>
                                {annotation.severity && (
                                  <Badge
                                    variant={annotation.severity === 'high' ? "destructive" : 
                                            annotation.severity === 'medium' ? "default" : "secondary"}
                                  >
                                    {annotation.severity}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm">{annotation.text}</p>
                              {editMode && (
                                <Button
                                  onClick={() => removeAnnotation(annotation.id)}
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 px-2 text-red-600 hover:text-red-700"
                                >
                                  Remove
                                </Button>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="analysis" className="space-y-6">
            {analysis && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5" />
                      Concerning Clauses
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {analysis.concerningClauses.map((clause, index) => (
                        <Alert key={index} className={
                          clause.riskLevel === 'High' ? 'border-red-200 bg-red-50' :
                          clause.riskLevel === 'Medium' ? 'border-yellow-200 bg-yellow-50' :
                          'border-green-200 bg-green-50'
                        }>
                          <AlertTriangle className={
                            clause.riskLevel === 'High' ? 'h-4 w-4 text-red-600' :
                            clause.riskLevel === 'Medium' ? 'h-4 w-4 text-yellow-600' :
                            'h-4 w-4 text-green-600'
                          } />
                          <AlertDescription>
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <Badge variant={
                                  clause.riskLevel === 'High' ? 'destructive' :
                                  clause.riskLevel === 'Medium' ? 'default' : 'secondary'
                                }>
                                  {clause.riskLevel}
                                </Badge>
                                <span className="font-medium">{clause.title}</span>
                              </div>
                              <p className="text-sm font-medium">{clause.description}</p>
                              <p className="text-sm text-blue-600 italic">{clause.plainLanguage}</p>
                            </div>
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5" />
                      Jurisdictional Notes
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {analysis.jurisdictionalNotes.map((note, index) => (
                        <Alert key={index} className="border-blue-200 bg-blue-50">
                          <AlertDescription>
                            <p className="text-sm font-medium">{note.jurisdiction}</p>
                            <p className="text-sm text-gray-600 mt-1">{note.implications}</p>
                            <Badge className="mt-2" variant={
                              note.enforceability === 'Likely Enforceable' ? 'destructive' :
                              note.enforceability === 'Questionable' ? 'default' : 'secondary'
                            }>
                              {note.enforceability}
                            </Badge>
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}