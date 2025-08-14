import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useAuth } from '../auth/AuthProvider';

// Placeholder screen for Resume Analysis feature
// This would integrate with the main web app's resume analysis functionality

export default function ResumeAnalysisScreen() {
  const { user, getAccessToken } = useAuth();
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAnalyzeResume = async () => {
    Alert.alert(
      'Upload Resume',
      'Resume analysis feature coming soon! This will integrate with the main RedThread platform.',
      [
        { text: 'OK' }
      ]
    );
  };

  const FeatureCard = ({ 
    title, 
    description, 
    onPress,
    comingSoon = false 
  }: {
    title: string;
    description: string;
    onPress: () => void;
    comingSoon?: boolean;
  }) => (
    <TouchableOpacity 
      style={[styles.featureCard, comingSoon && styles.comingSoonCard]}
      onPress={onPress}
      disabled={comingSoon}
    >
      <View style={styles.featureContent}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDescription}>{description}</Text>
        {comingSoon && (
          <View style={styles.comingSoonBadge}>
            <Text style={styles.comingSoonText}>Coming Soon</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Resume Analysis</Text>
        <Text style={styles.subtitle}>AI-powered resume insights and optimization</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Features</Text>
          
          <FeatureCard
            title="Upload & Analyze Resume"
            description="Get comprehensive AI analysis with ATS compatibility scoring"
            onPress={handleAnalyzeResume}
            comingSoon={true}
          />

          <FeatureCard
            title="ATS Optimization"
            description="Improve your resume for Applicant Tracking Systems"
            onPress={() => Alert.alert('Feature', 'ATS optimization coming soon!')}
            comingSoon={true}
          />

          <FeatureCard
            title="Keyword Analysis"
            description="Optimize keywords for specific job postings"
            onPress={() => Alert.alert('Feature', 'Keyword analysis coming soon!')}
            comingSoon={true}
          />

          <FeatureCard
            title="Resume Builder"
            description="Create optimized resumes with AI assistance"
            onPress={() => Alert.alert('Feature', 'Resume builder coming soon!')}
            comingSoon={true}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Analyses</Text>
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No analyses yet</Text>
            <Text style={styles.emptyStateSubtext}>
              Upload your first resume to get started with AI-powered insights
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tips</Text>
          <View style={styles.tipCard}>
            <Text style={styles.tipTitle}>💡 Pro Tip</Text>
            <Text style={styles.tipText}>
              Upload multiple versions of your resume to see which performs better 
              for different types of jobs and industries.
            </Text>
          </View>
          
          <View style={styles.tipCard}>
            <Text style={styles.tipTitle}>📊 ATS Score</Text>
            <Text style={styles.tipText}>
              A good ATS score is typically 75+. Focus on using relevant keywords 
              and standard formatting to improve your score.
            </Text>
          </View>
        </View>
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
  section: {
    margin: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  featureCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
  },
  comingSoonCard: {
    opacity: 0.7,
    borderLeftColor: '#94a3b8',
  },
  featureContent: {
    position: 'relative',
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
  comingSoonBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#fbbf24',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  comingSoonText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  emptyState: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#64748b',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },
  tipCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  tipText: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
});