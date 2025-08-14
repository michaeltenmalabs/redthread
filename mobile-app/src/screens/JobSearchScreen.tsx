import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { useAuth } from '../auth/AuthProvider';

// Placeholder screen for Job Search feature
// This would integrate with the main web app's job analysis functionality

export default function JobSearchScreen() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [location, setLocation] = useState('');

  const handleJobSearch = () => {
    Alert.alert(
      'Job Search',
      'Job search feature coming soon! This will integrate with the main RedThread platform to analyze job postings.',
      [{ text: 'OK' }]
    );
  };

  const handleAnalyzeJobPosting = () => {
    Alert.alert(
      'Analyze Job Posting',
      'Job posting analysis coming soon! Paste a job URL or description to get AI insights.',
      [{ text: 'OK' }]
    );
  };

  const JobCard = ({ 
    title, 
    company, 
    location, 
    salary, 
    posted,
    matchScore,
    onPress 
  }: {
    title: string;
    company: string;
    location: string;
    salary?: string;
    posted: string;
    matchScore?: number;
    onPress: () => void;
  }) => (
    <TouchableOpacity style={styles.jobCard} onPress={onPress}>
      <View style={styles.jobHeader}>
        <Text style={styles.jobTitle}>{title}</Text>
        {matchScore && (
          <View style={[styles.matchBadge, getMatchBadgeStyle(matchScore)]}>
            <Text style={styles.matchText}>{matchScore}% match</Text>
          </View>
        )}
      </View>
      <Text style={styles.jobCompany}>{company}</Text>
      <Text style={styles.jobLocation}>{location}</Text>
      {salary && <Text style={styles.jobSalary}>{salary}</Text>}
      <Text style={styles.jobPosted}>Posted {posted}</Text>
    </TouchableOpacity>
  );

  const getMatchBadgeStyle = (score: number) => {
    if (score >= 80) return { backgroundColor: '#10b981' };
    if (score >= 60) return { backgroundColor: '#fbbf24' };
    return { backgroundColor: '#ef4444' };
  };

  // Mock job data
  const mockJobs = [
    {
      id: '1',
      title: 'Senior Frontend Developer',
      company: 'TechCorp Inc.',
      location: 'San Francisco, CA',
      salary: '$120K - $160K',
      posted: '2 days ago',
      matchScore: 85,
    },
    {
      id: '2',
      title: 'Full Stack Engineer',
      company: 'StartupXYZ',
      location: 'Remote',
      salary: '$90K - $130K',
      posted: '1 week ago',
      matchScore: 72,
    },
    {
      id: '3',
      title: 'React Developer',
      company: 'Digital Agency',
      location: 'New York, NY',
      salary: '$80K - $110K',
      posted: '3 days ago',
      matchScore: 91,
    },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Job Search</Text>
        <Text style={styles.subtitle}>Find and analyze career opportunities</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Search Section */}
        <View style={styles.section}>
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Job title, keywords..."
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Location"
              value={location}
              onChangeText={setLocation}
            />
            <TouchableOpacity style={styles.searchButton} onPress={handleJobSearch}>
              <Text style={styles.searchButtonText}>Search Jobs</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          
          <TouchableOpacity 
            style={styles.actionCard}
            onPress={handleAnalyzeJobPosting}
          >
            <Text style={styles.actionTitle}>🔍 Analyze Job Posting</Text>
            <Text style={styles.actionDescription}>
              Paste a job URL or description to get AI insights about red flags, 
              compensation, and interview questions
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => Alert.alert('Feature', 'Resume matching coming soon!')}
          >
            <Text style={styles.actionTitle}>📄 Match with Resume</Text>
            <Text style={styles.actionDescription}>
              See how well your resume matches specific job requirements
            </Text>
          </TouchableOpacity>
        </View>

        {/* Mock Job Results */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recommended Jobs</Text>
          <Text style={styles.sectionSubtitle}>Based on your profile and preferences</Text>
          
          {mockJobs.map((job) => (
            <JobCard
              key={job.id}
              title={job.title}
              company={job.company}
              location={job.location}
              salary={job.salary}
              posted={job.posted}
              matchScore={job.matchScore}
              onPress={() => Alert.alert('Job Details', `${job.title} at ${job.company}\n\nDetailed job analysis coming soon!`)}
            />
          ))}
        </View>

        {/* Tips */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Job Search Tips</Text>
          
          <View style={styles.tipCard}>
            <Text style={styles.tipTitle}>🎯 Smart Matching</Text>
            <Text style={styles.tipText}>
              Use RedThread's AI to analyze job postings for hidden red flags, 
              realistic salary ranges, and culture insights.
            </Text>
          </View>
          
          <View style={styles.tipCard}>
            <Text style={styles.tipTitle}>📊 Track Applications</Text>
            <Text style={styles.tipText}>
              Keep track of your applications and get insights on response rates 
              and interview conversion metrics.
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
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 16,
  },
  searchContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12,
    backgroundColor: '#ffffff',
  },
  searchButton: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  searchButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  actionDescription: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
  jobCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
    marginRight: 8,
  },
  matchBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  matchText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  jobCompany: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2563eb',
    marginBottom: 4,
  },
  jobLocation: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  jobSalary: {
    fontSize: 14,
    fontWeight: '500',
    color: '#059669',
    marginBottom: 4,
  },
  jobPosted: {
    fontSize: 12,
    color: '#94a3b8',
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