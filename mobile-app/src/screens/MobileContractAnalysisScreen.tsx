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

interface ContractAnalysis {
  id: string;
  filename: string;
  risk_score: number;
  overall_assessment: string;
  concerning_clauses: Array<{
    clause_type: string;
    description: string;
    risk_level: 'High' | 'Medium' | 'Low';
    explanation: string;
    suggestion?: string;
  }>;
  positive_aspects: string[];
  jurisdictional_notes: {
    state: string;
    enforceability_notes: string[];
    recommendations: string[];
  };
  negotiation_points: Array<{
    category: string;
    suggestion: string;
    priority: 'High' | 'Medium' | 'Low';
  }>;
  plain_language_summary: string;
  created_at: string;
}

export default function MobileContractAnalysisScreen() {
  const { user, getAccessToken } = useAuth();
  const [analysisResult, setAnalysisResult] = useState<ContractAnalysis | null>(null);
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

  const analyzeContract = async () => {
    if (!selectedFile) {
      Alert.alert('No File', 'Please select a contract file first.');
      return;
    }

    setIsAnalyzing(true);
    try {
      const token = await getAccessToken();
      const formData = new FormData();
      
      formData.append('contract', {
        uri: selectedFile.uri,
        name: selectedFile.name,
        type: selectedFile.mimeType,
      } as any);

      const response = await fetch(`${process.env.API_BASE_URL}/api/contracts/analyze`, {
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
      Alert.alert('Analysis Error', 'Failed to analyze contract. Please check your connection and try again.');
      console.error('Contract analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getRiskColor = (score: number) => {
    if (score <= 3) return '#10b981';
    if (score <= 6) return '#f59e0b';
    return '#dc2626';
  };

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'High': return '#dc2626';
      case 'Medium': return '#f59e0b';
      case 'Low': return '#10b981';
      default: return '#6b7280';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return '#dc2626';
      case 'Medium': return '#f59e0b';
      case 'Low': return '#10b981';
      default: return '#6b7280';
    }
  };

  const ClauseItem = ({ clause }: { clause: any }) => (
    <View style={styles.clauseItem}>
      <View style={styles.clauseHeader}>
        <Text style={styles.clauseType}>{clause.clause_type}</Text>
        <View style={[styles.riskBadge, { backgroundColor: getRiskLevelColor(clause.risk_level) }]}>
          <Text style={styles.riskBadgeText}>{clause.risk_level}</Text>
        </View>
      </View>
      
      <Text style={styles.clauseDescription}>{clause.description}</Text>
      <Text style={styles.clauseExplanation}>{clause.explanation}</Text>
      
      {clause.suggestion && (
        <View style={styles.suggestionContainer}>
          <Text style={styles.suggestionLabel}>Suggestion:</Text>
          <Text style={styles.suggestionText}>{clause.suggestion}</Text>
        </View>
      )}
    </View>
  );

  const NegotiationItem = ({ item }: { item: any }) => (
    <View style={styles.negotiationItem}>
      <View style={styles.negotiationHeader}>
        <Text style={styles.negotiationCategory}>{item.category}</Text>
        <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(item.priority) }]}>
          <Text style={styles.priorityBadgeText}>{item.priority}</Text>
        </View>
      </View>
      <Text style={styles.negotiationSuggestion}>{item.suggestion}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Contract Analysis</Text>
        <Text style={styles.subtitle}>AI-powered legal document review and risk assessment</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {!analysisResult ? (
          <View style={styles.uploadSection}>
            <View style={styles.uploadCard}>
              <Text style={styles.uploadTitle}>Upload Your Contract</Text>
              <Text style={styles.uploadDescription}>
                Get comprehensive legal analysis including risk assessment, concerning clauses, 
                and negotiation recommendations from our AI-powered system.
              </Text>
              
              <TouchableOpacity style={styles.selectButton} onPress={handleFileUpload}>
                <Text style={styles.selectButtonText}>
                  {selectedFile ? `Selected: ${selectedFile.name}` : 'Select Contract File'}
                </Text>
              </TouchableOpacity>

              {selectedFile && (
                <TouchableOpacity 
                  style={[styles.analyzeButton, isAnalyzing && styles.disabledButton]} 
                  onPress={analyzeContract}
                  disabled={isAnalyzing}
                >
                  {isAnalyzing ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.analyzeButtonText}>Analyze Contract</Text>
                  )}
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.featuresCard}>
              <Text style={styles.featuresTitle}>Analysis Includes:</Text>
              <View style={styles.featuresList}>
                <Text style={styles.featureItem}>• Risk scoring (0-10 scale)</Text>
                <Text style={styles.featureItem}>• Concerning clause identification</Text>
                <Text style={styles.featureItem}>• Jurisdictional enforceability analysis</Text>
                <Text style={styles.featureItem}>• Plain-language explanations</Text>
                <Text style={styles.featureItem}>• Strategic negotiation recommendations</Text>
                <Text style={styles.featureItem}>• Positive contract aspects</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.resultsSection}>
            <View style={styles.riskScoreContainer}>
              <Text style={styles.riskScoreLabel}>Risk Score</Text>
              <Text style={[styles.riskScoreValue, { color: getRiskColor(analysisResult.risk_score) }]}>
                {analysisResult.risk_score}/10
              </Text>
              <Text style={styles.overallAssessment}>{analysisResult.overall_assessment}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Plain Language Summary</Text>
              <Text style={styles.summaryText}>{analysisResult.plain_language_summary}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Concerning Clauses</Text>
              {analysisResult.concerning_clauses.length > 0 ? (
                analysisResult.concerning_clauses.map((clause, index) => (
                  <ClauseItem key={index} clause={clause} />
                ))
              ) : (
                <Text style={styles.noConcernsText}>
                  No major concerning clauses identified in this contract.
                </Text>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Positive Aspects</Text>
              {analysisResult.positive_aspects.map((aspect, index) => (
                <View key={index} style={styles.listItem}>
                  <Text style={styles.positiveText}>• {aspect}</Text>
                </View>
              ))}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Jurisdictional Analysis</Text>
              <View style={styles.jurisdictionalSection}>
                <Text style={styles.jurisdictionalState}>
                  State: {analysisResult.jurisdictional_notes.state}
                </Text>
                
                <Text style={styles.jurisdictionalSubtitle}>Enforceability Notes:</Text>
                {analysisResult.jurisdictional_notes.enforceability_notes.map((note, index) => (
                  <Text key={index} style={styles.jurisdictionalText}>• {note}</Text>
                ))}
                
                <Text style={[styles.jurisdictionalSubtitle, { marginTop: 12 }]}>Recommendations:</Text>
                {analysisResult.jurisdictional_notes.recommendations.map((rec, index) => (
                  <Text key={index} style={styles.recommendationText}>• {rec}</Text>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Negotiation Strategy</Text>
              {analysisResult.negotiation_points.map((point, index) => (
                <NegotiationItem key={index} item={point} />
              ))}
            </View>

            <TouchableOpacity 
              style={styles.newAnalysisButton}
              onPress={() => {
                setAnalysisResult(null);
                setSelectedFile(null);
              }}
            >
              <Text style={styles.newAnalysisButtonText}>Analyze Another Contract</Text>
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
    borderColor: '#7c3aed',
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 16,
    width: '100%',
  },
  selectButtonText: {
    color: '#7c3aed',
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
  analyzeButton: {
    backgroundColor: '#7c3aed',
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
  riskScoreContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  riskScoreLabel: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 8,
  },
  riskScoreValue: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  overallAssessment: {
    fontSize: 16,
    color: '#1e293b',
    textAlign: 'center',
    fontWeight: '500',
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
  summaryText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  clauseItem: {
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
  },
  clauseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  clauseType: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
  },
  riskBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  riskBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  clauseDescription: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
    fontWeight: '500',
  },
  clauseExplanation: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
    marginBottom: 8,
  },
  suggestionContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 6,
    padding: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  suggestionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
    marginBottom: 4,
  },
  suggestionText: {
    fontSize: 12,
    color: '#059669',
    lineHeight: 16,
  },
  noConcernsText: {
    fontSize: 14,
    color: '#059669',
    fontStyle: 'italic',
    textAlign: 'center',
    marginVertical: 20,
  },
  listItem: {
    marginBottom: 8,
  },
  positiveText: {
    fontSize: 14,
    color: '#059669',
    lineHeight: 20,
  },
  jurisdictionalSection: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
  },
  jurisdictionalState: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
  },
  jurisdictionalSubtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  jurisdictionalText: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 4,
    lineHeight: 18,
  },
  recommendationText: {
    fontSize: 13,
    color: '#2563eb',
    marginBottom: 4,
    lineHeight: 18,
  },
  negotiationItem: {
    backgroundColor: '#f0fdf4',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
  },
  negotiationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  negotiationCategory: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  priorityBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  negotiationSuggestion: {
    fontSize: 13,
    color: '#374151',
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