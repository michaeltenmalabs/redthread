import { useState, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Upload, FileText, Loader2 } from "lucide-react";
import type { ResumeAnalysis } from "@shared/schema";

interface FileUploadProps {
  onAnalysisComplete: (analysis: ResumeAnalysis) => void;
  targetJob?: string;
}

export function FileUpload({ onAnalysisComplete, targetJob }: FileUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await apiRequest("POST", "/api/analyze-resume", formData);
      return response.json();
    },
    onSuccess: (data: ResumeAnalysis) => {
      toast({
        title: "Analysis Complete!",
        description: "Your resume has been analyzed successfully.",
      });
      onAnalysisComplete(data);
      setSelectedFile(null);
      queryClient.invalidateQueries({ queryKey: ['/api/analyses/recent'] });
    },
    onError: (error) => {
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "Failed to analyze resume",
        variant: "destructive",
      });
    },
  });

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      const file = files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
      }
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      const file = files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
      }
    }
  };

  const validateFile = (file: File): boolean => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = ['.pdf', '.docx', '.txt'];
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();

    if (!allowedTypes.includes(fileExtension)) {
      toast({
        title: "Invalid File Type",
        description: "Please upload a PDF, DOCX, or TXT file.",
        variant: "destructive",
      });
      return false;
    }

    if (file.size > maxSize) {
      toast({
        title: "File Too Large",
        description: "Please upload a file smaller than 10MB.",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const handleAnalyze = () => {
    if (!selectedFile) {
      toast({
        title: "No File Selected",
        description: "Please select a resume file to analyze.",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append("resume", selectedFile);
    if (targetJob) {
      formData.append("targetJob", targetJob);
    }

    uploadMutation.mutate(formData);
  };

  return (
    <div className="space-y-4">
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
          dragActive
            ? "border-primary bg-blue-50"
            : "border-slate-300 hover:border-primary"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => document.getElementById("file-input")?.click()}
      >
        <div className="space-y-4">
          <div className="mx-auto w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
            <Upload className="text-slate-500" size={24} />
          </div>
          <div>
            <p className="text-slate-600 mb-2">Drag & drop your resume here</p>
            <p className="text-sm text-slate-500">or click to browse</p>
          </div>
          <input
            id="file-input"
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      </div>

      {selectedFile && (
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
          <div className="flex items-center space-x-3">
            <FileText className="text-slate-400" size={16} />
            <div>
              <p className="text-sm font-medium text-slate-900">{selectedFile.name}</p>
              <p className="text-xs text-slate-500">
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedFile(null)}
            className="text-red-500 hover:text-red-700"
          >
            Remove
          </Button>
        </div>
      )}

      <Button
        onClick={handleAnalyze}
        disabled={!selectedFile || uploadMutation.isPending}
        className="w-full bg-primary text-white hover:bg-blue-700"
      >
        {uploadMutation.isPending ? (
          <>
            <Loader2 className="mr-2 animate-spin" size={16} />
            Analyzing...
          </>
        ) : (
          <>
            <FileText className="mr-2" size={16} />
            Analyze Resume
          </>
        )}
      </Button>
    </div>
  );
}
