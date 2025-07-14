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
  const [selectedAnnotation, setSelectedAnnotation] = useState<string | null>(null);
  const [scrollPosition, setScrollPosition] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfViewerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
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
    
    // Create annotations for concerning clauses with more realistic positioning
    analysisResult.concerningClauses.forEach((clause, index) => {
      const severityColor = clause.riskLevel === 'High' ? '#ef4444' : 
                           clause.riskLevel === 'Medium' ? '#f59e0b' : '#10b981';
      
      // Position annotations across multiple pages with realistic PDF text highlighting
      const pageHeight = 800; // Typical PDF page height
      const positions = [
        // Page 1 positions
        { x: 60, y: 120, width: 500, height: 16, page: 1 },   // Header/title area
        { x: 60, y: 180, width: 450, height: 18, page: 1 },   // First paragraph
        { x: 60, y: 240, width: 480, height: 20, page: 1 },   // Second paragraph
        { x: 60, y: 320, width: 420, height: 16, page: 1 },   // Mid-document
        { x: 60, y: 380, width: 460, height: 18, page: 1 },   // Lower section
        { x: 60, y: 440, width: 440, height: 20, page: 1 },   // Contract clauses
        { x: 60, y: 500, width: 490, height: 16, page: 1 },   // Terms section
        { x: 60, y: 560, width: 380, height: 18, page: 1 },   // More clauses
        // Page 2 positions
        { x: 60, y: 120 + pageHeight, width: 470, height: 18, page: 2 },   // Page 2 start
        { x: 60, y: 180 + pageHeight, width: 420, height: 16, page: 2 },   // Page 2 content
        { x: 60, y: 240 + pageHeight, width: 460, height: 20, page: 2 },   // Page 2 middle
        { x: 60, y: 320 + pageHeight, width: 440, height: 18, page: 2 },   // Page 2 lower
      ];
      
      const position = positions[index % positions.length];
      
      newAnnotations.push({
        id: `concern-${index}`,
        type: 'concern',
        page: position.page,
        x: position.x + (index > 7 ? 20 : 0), // Slight offset for multiple annotations
        y: position.y,
        width: position.width,
        height: position.height,
        color: severityColor,
        text: clause.title,
        severity: clause.riskLevel.toLowerCase() as 'high' | 'medium' | 'low'
      });
    });

    // Create annotations for jurisdictional notes distributed across document
    analysisResult.jurisdictionalNotes.forEach((note, index) => {
      const pageHeight = 800;
      const rightSidePositions = [
        { x: 480, y: 160, page: 1 },
        { x: 480, y: 280, page: 1 },
        { x: 480, y: 400, page: 2 },
        { x: 480, y: 520, page: 2 },
      ];
      
      const position = rightSidePositions[index % rightSidePositions.length];
      
      newAnnotations.push({
        id: `jurisdiction-${index}`,
        type: 'note',
        page: position.page,
        x: position.x,
        y: position.y + (position.page > 1 ? pageHeight * (position.page - 1) : 0),
        width: 180,
        height: 30,
        color: '#3b82f6',
        text: `${note.jurisdiction}: ${note.enforceability}`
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
                                <div className="h-[600px] relative bg-white border rounded-lg overflow-hidden">
                                  {/* Simple PDF Header */}
                                  <div className="bg-gray-50 border-b p-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <FileText className="h-4 w-4 text-gray-600" />
                                      <span className="text-sm font-medium">Contract Analysis</span>
                                    </div>
                                    <div className="flex gap-2">
                                      <Button
                                        onClick={() => window.open(pdfUrl, '_blank')}
                                        variant="outline"
                                        size="sm"
                                        className="text-xs"
                                      >
                                        <Eye className="h-3 w-3 mr-1" />
                                        Open PDF
                                      </Button>
                                      <Button
                                        onClick={handleDownloadPDF}
                                        variant="outline"
                                        size="sm"
                                        className="text-xs"
                                      >
                                        <Download className="h-3 w-3 mr-1" />
                                        Download
                                      </Button>
                                    </div>
                                  </div>
                                  
                                  {/* Interactive PDF Viewer with Highlighting */}
                                  <div className="relative w-full h-full overflow-hidden">
                                    {/* PDF Container with scroll tracking */}
                                    <div 
                                      className="relative w-full h-full"
                                      style={{ height: 'calc(100% - 60px)' }}
                                    >
                                      <iframe
                                        ref={iframeRef}
                                        src={`${pdfUrl}#toolbar=0&navpanes=0&scrollbar=1&view=FitH`}
                                        className="w-full h-full border-0"
                                        title="Contract PDF"
                                        onLoad={() => {
                                          console.log('PDF loaded with annotations');
                                          console.log('PDF URL:', pdfUrl);
                                          console.log('Annotations:', annotations);
                                          
                                          // Try to access iframe content for debugging
                                          try {
                                            const iframe = iframeRef.current;
                                            if (iframe) {
                                              console.log('Iframe element:', iframe);
                                              console.log('Iframe src:', iframe.src);
                                              
                                              // Listen for iframe scroll events
                                              iframe.addEventListener('load', () => {
                                                console.log('PDF iframe fully loaded');
                                                try {
                                                  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
                                                  if (iframeDoc) {
                                                    console.log('PDF document accessible:', iframeDoc.title);
                                                  } else {
                                                    console.log('PDF document not accessible (cross-origin)');
                                                  }
                                                } catch (e) {
                                                  console.log('Cannot access PDF content:', e.message);
                                                }
                                              });
                                            }
                                          } catch (e) {
                                            console.log('Error accessing iframe:', e.message);
                                          }
                                        }}
                                      />
                                      
                                      {/* Dynamic PDF Annotation Overlays - positioned to scroll with PDF */}
                                      <div className="absolute inset-0 pointer-events-none">
                                        {annotations.map((annotation) => (
                                          <div
                                            key={annotation.id}
                                            className="absolute border-2 cursor-pointer rounded-sm pointer-events-auto transition-all duration-300 hover:scale-105"
                                            style={{
                                              left: `${annotation.x}px`,
                                              top: `${annotation.y}px`, // Position relative to PDF content
                                              width: `${annotation.width}px`,
                                              height: `${annotation.height}px`,
                                              backgroundColor: selectedAnnotation === annotation.id ? `${annotation.color}60` : `${annotation.color}30`,
                                              borderColor: annotation.color,
                                              borderWidth: selectedAnnotation === annotation.id ? '3px' : '2px',
                                              zIndex: selectedAnnotation === annotation.id ? 20 : 10,
                                              opacity: selectedAnnotation === annotation.id ? 0.95 : 0.8,
                                              boxShadow: selectedAnnotation === annotation.id ? `0 0 12px ${annotation.color}40` : `0 0 4px ${annotation.color}20`,
                                            }}
                                            title={annotation.text}
                                            onClick={() => {
                                              setSelectedAnnotation(annotation.id);
                                              console.log('Annotation clicked:', annotation);
                                              
                                              // Scroll to annotation in sidebar
                                              const sidebarElement = document.getElementById(`annotation-${annotation.id}`);
                                              if (sidebarElement) {
                                                sidebarElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                              }
                                              
                                              // Show detailed info in toast
                                              toast({
                                                title: `${annotation.type} - ${annotation.severity || 'Unknown'} Risk`,
                                                description: annotation.text,
                                                variant: annotation.severity === 'high' ? 'destructive' : 'default',
                                              });
                                            }}
                                          >
                                            {/* Enhanced annotation tooltip */}
                                            <div className="absolute -top-12 left-0 bg-gray-900 text-white text-xs px-3 py-2 rounded-lg opacity-0 hover:opacity-100 transition-opacity whitespace-nowrap z-30 max-w-sm shadow-lg">
                                              <div className="font-semibold">{annotation.text}</div>
                                              <div className="text-gray-300 text-xs mt-1">
                                                Risk: {annotation.severity || 'Unknown'} • Y: {annotation.y}
                                              </div>
                                            </div>
                                            
                                            {/* Enhanced risk level indicator */}
                                            {annotation.severity && (
                                              <div 
                                                className="absolute -top-3 -right-3 w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-white text-xs font-bold shadow-md" 
                                                style={{ backgroundColor: annotation.color }}
                                              >
                                                {annotation.severity === 'high' ? '!' : annotation.severity === 'medium' ? '?' : '✓'}
                                              </div>
                                            )}
                                            
                                            {/* Pulsing effect for high-risk annotations */}
                                            {annotation.severity === 'high' && (
                                              <div
                                                className="absolute inset-0 rounded-sm animate-pulse"
                                                style={{
                                                  backgroundColor: `${annotation.color}20`,
                                                  animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                                                }}
                                              />
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}
                              
                              {!pdfUrl && (
                                <div className="bg-gray-50 min-h-[600px] p-8 rounded border flex items-center justify-center">
                                  <div className="text-center">
                                    <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                    <h3 className="text-lg font-medium mb-2">PDF Viewer</h3>
                                    <p className="text-sm text-gray-500">
                                      Upload a contract to view the analysis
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
                              id={`annotation-${annotation.id}`}
                              className={`p-3 border rounded-lg space-y-2 cursor-pointer transition-all duration-200 ${
                                selectedAnnotation === annotation.id ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                              }`}
                              onClick={() => setSelectedAnnotation(annotation.id)}
                            >
                              <div className="flex items-center justify-between">
                                <Badge
                                  variant={annotation.type === 'concern' ? "destructive" : "default"}
                                  style={{ backgroundColor: annotation.color, color: 'white' }}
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
                              <p className="text-sm font-medium">{annotation.text}</p>
                              <div className="flex items-center gap-2">
                                <div 
                                  className="w-3 h-3 rounded-full border"
                                  style={{ backgroundColor: annotation.color }}
                                />
                                <span className="text-xs text-gray-500">
                                  Page {annotation.page} • Position {annotation.x},{annotation.y}
                                </span>
                              </div>
                              {editMode && (
                                <Button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeAnnotation(annotation.id);
                                  }}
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