import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView } from 'react-native';

export default function DashboardScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.welcomeText}>Welcome to RedThread</Text>
          <Text style={styles.subtitle}>Your AI Career Intelligence Platform</Text>
        </View>

        <View style={styles.toolsContainer}>
          <AnalysisTool
            title="Resume Analysis"
            description="Get AI-powered insights on your resume with ATS optimization"
            icon="📄"
            onPress={() => {/* Navigate to Resume Analysis */}}
          />
          
          <AnalysisTool
            title="Job Analysis"
            description="Analyze job postings for red flags and compensation insights"
            icon="💼"
            onPress={() => {/* Navigate to Job Analysis */}}
          />
          
          <AnalysisTool
            title="Contract Review"
            description="Legal analysis of contracts and offer letters"
            icon="📋"
            onPress={() => {/* Navigate to Contract Analysis */}}
          />
        </View>

        <View style={styles.recentSection}>
          <Text style={styles.sectionTitle}>Recent Analysis</Text>
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              No recent analysis yet. Start by uploading a resume or analyzing a job posting.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function AnalysisTool({ 
  title, 
  description, 
  icon, 
  onPress 
}: {
  title: string;
  description: string;
  icon: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.toolCard} onPress={onPress}>
      <View style={styles.toolIcon}>
        <Text style={styles.toolIconText}>{icon}</Text>
      </View>
      <View style={styles.toolContent}>
        <Text style={styles.toolTitle}>{title}</Text>
        <Text style={styles.toolDescription}>{description}</Text>
      </View>
      <Text style={styles.toolArrow}>→</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 40,
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
  },
  toolsContainer: {
    gap: 16,
    marginBottom: 40,
  },
  toolCard: {
    backgroundColor: '#f8fafc',
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  toolIcon: {
    width: 48,
    height: 48,
    backgroundColor: '#dbeafe',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  toolIconText: {
    fontSize: 24,
  },
  toolContent: {
    flex: 1,
  },
  toolTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  toolDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
  toolArrow: {
    fontSize: 20,
    color: '#94a3b8',
  },
  recentSection: {
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
  },
  emptyState: {
    backgroundColor: '#f8fafc',
    paddingVertical: 40,
    paddingHorizontal: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
  },
});