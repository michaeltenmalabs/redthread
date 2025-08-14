import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../auth/AuthProvider';

interface AnalysisResult {
  id: string;
  filename: string;
  overall_score: number;
  ats_score: number;
  job_match_score: number;
  strengths: string[];
  weaknesses: string[];
  improvements: Array<{
    category: string;
    suggestion: string;
    impact: 'High' | 'Medium' | 'Low';
  }>;
  ats_analysis: {
    risks: string[];
    optimizations: string[];
  };
  created_at: string;
}

export default function MobileResumeAnalysisScreen() {
  const { user, getAccessToken } = useAuth();
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<any>(null);

  const handleFileUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedFile(result.assets[0]);
        Alert.alert('File Selected', `Selected: ${result.assets[0].name}`);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select file. Please try again.');
      console.error('File selection error:', error);
    }
  };

  const analyzeResume = async () => {
    if (!selectedFile) {
      Alert.alert('No File', 'Please select a resume file first.');
      return;
    }

    setIsAnalyzing(true);
    try {
      const token = await getAccessToken();
      const formData = new FormData();
      
      formData.append('resume', {
        uri: selectedFile.uri,
        name: selectedFile.name,
        type: selectedFile.mimeType,
      } as any);

      const response = await fetch(`${process.env.API_BASE_URL}/api/analyze`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Analysis failed');
      }

      const result = await response.json();
      setAnalysisResult(result);
    } catch (error) {
      Alert.alert('Analysis Error', 'Failed to analyze resume. Please check your connection and try again.');
      console.error('Analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const ScoreCard = ({ title, score, color }: { title: string; score: number; color: string }) => (
    <View style={styles.scoreCard}>
      <Text style={styles.scoreTitle}>{title}</Text>
      <View style={[styles.scoreCircle, { borderColor: color }]}>
        <Text style={[styles.scoreText, { color }]}>{score}</Text>
      </View>
    </View>
  );

  const ImprovementItem = ({ item }: { item: { category: string; suggestion: string; impact: string } }) => (
    <View style={styles.improvementItem}>
      <View style={styles.improvementHeader}>
        <Text style={styles.improvementCategory}>{item.category}</Text>
        <View style={[styles.impactBadge, getImpactColor(item.impact)]}>
          <Text style={styles.impactText}>{item.impact}</Text>
        </View>
      </View>
      <Text style={styles.improvementText}>{item.suggestion}</Text>
    </View>
  );

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'High': return { backgroundColor: '#dc2626' };
      case 'Medium': return { backgroundColor: '#f59e0b' };
      case 'Low': return { backgroundColor: '#10b981' };
      default: return { backgroundColor: '#6b7280' };
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Resume Analysis</Text>
        <Text style={styles.subtitle}>AI-powered resume insights and ATS optimization</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {!analysisResult ? (
          <View style={styles.uploadSection}>
            <View style={styles.uploadCard}>
              <Text style={styles.uploadTitle}>Upload Your Resume</Text>
              <Text style={styles.uploadDescription}>
                Get comprehensive AI analysis with ATS compatibility scoring and personalized improvement suggestions.
              </Text>
              
              <TouchableOpacity style={styles.selectButton} onPress={handleFileUpload}>
                <Text style={styles.selectButtonText}>
                  {selectedFile ? `Selected: ${selectedFile.name}` : 'Select Resume File'}
                </Text>
              </TouchableOpacity>

              {selectedFile && (
                <TouchableOpacity 
                  style={[styles.analyzeButton, isAnalyzing && styles.disabledButton]} 
                  onPress={analyzeResume}
                  disabled={isAnalyzing}
                >
                  {isAnalyzing ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.analyzeButtonText}>Analyze Resume</Text>
                  )}
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.featuresCard}>
              <Text style={styles.featuresTitle}>Analysis Includes:</Text>
              <View style={styles.featuresList}>
                <Text style={styles.featureItem}>• Overall resume scoring (0-100)</Text>
                <Text style={styles.featureItem}>• ATS compatibility assessment</Text>
                <Text style={styles.featureItem}>• Job match scoring</Text>
                <Text style={styles.featureItem}>• Strengths and weaknesses identification</Text>
                <Text style={styles.featureItem}>• Actionable improvement suggestions</Text>
                <Text style={styles.featureItem}>• ATS risk assessment and mitigation</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.resultsSection}>
            <View style={styles.scoresContainer}>
              <ScoreCard title="Overall Score" score={analysisResult.overall_score} color="#2563eb" />
              <ScoreCard title="ATS Score" score={analysisResult.ats_score} color="#10b981" />
              <ScoreCard title="Job Match" score={analysisResult.job_match_score} color="#7c3aed" />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Strengths</Text>
              {analysisResult.strengths.map((strength, index) => (
                <View key={index} style={styles.listItem}>
                  <Text style={styles.strengthText}>• {strength}</Text>
                </View>
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Areas for Improvement</Text>
              {analysisResult.weaknesses.map((weakness, index) => (
                <View key={index} style={styles.listItem}>
                  <Text style={styles.weaknessText}>• {weakness}</Text>
                </View>
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Improvement Suggestions</Text>
              {analysisResult.improvements.map((improvement, index) => (
                <ImprovementItem key={index} item={improvement} />
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>ATS Analysis</Text>
              <View style={styles.atsSection}>
                <Text style={styles.atsSubtitle}>Risks:</Text>
                {analysisResult.ats_analysis.risks.map((risk, index) => (
                  <Text key={index} style={styles.riskText}>• {risk}</Text>
                ))}
                
                <Text style={[styles.atsSubtitle, { marginTop: 16 }]}>Optimizations:</Text>
                {analysisResult.ats_analysis.optimizations.map((opt, index) => (
                  <Text key={index} style={styles.optimizationText}>• {opt}</Text>
                ))}
              </View>
            </View>

            <TouchableOpacity 
              style={styles.newAnalysisButton}
              onPress={() => {
                setAnalysisResult(null);
                setSelectedFile(null);
              }}
            >
              <Text style={styles.newAnalysisButtonText}>Analyze Another Resume</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
  },
  content: {
    paddingBottom: 20,
  },
  uploadSection: {
    padding: 16,
  },
  uploadCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  uploadTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  uploadDescription: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  selectButton: {
    backgroundColor: '#f1f5f9',
    borderWidth: 2,
    borderColor: '#2563eb',
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 16,
    width: '100%',
  },
  selectButtonText: {
    color: '#2563eb',
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  analyzeButton: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  analyzeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  featuresCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  featuresList: {
    gap: 8,
  },
  featureItem: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
  resultsSection: {
    padding: 16,
  },
  scoresContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  scoreCard: {
    alignItems: 'center',
  },
  scoreTitle: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
    textAlign: 'center',
  },
  scoreCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  section: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  listItem: {
    marginBottom: 8,
  },
  strengthText: {
    fontSize: 14,
    color: '#059669',
    lineHeight: 20,
  },
  weaknessText: {
    fontSize: 14,
    color: '#dc2626',
    lineHeight: 20,
  },
  improvementItem: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  improvementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  improvementCategory: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  impactBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  impactText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  improvementText: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
  },
  atsSection: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
  },
  atsSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  riskText: {
    fontSize: 13,
    color: '#dc2626',
    marginBottom: 4,
    lineHeight: 18,
  },
  optimizationText: {
    fontSize: 13,
    color: '#059669',
    marginBottom: 4,
    lineHeight: 18,
  },
  newAnalysisButton: {
    backgroundColor: '#6b7280',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  newAnalysisButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
});