import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
} from 'react-native';
import { useAuth } from '../auth/AuthProvider';

interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  salary_min?: number;
  salary_max?: number;
  employment_type: string;
  posted_date: string;
  description: string;
  requirements: string[];
  benefits: string[];
  remote_ok: boolean;
  experience_level: string;
  industry: string;
}

interface JobAnalysis {
  quality_score: number;
  concerns: string[];
  positive_signals: string[];
  compensation_analysis: {
    market_rate: string;
    assessment: string;
  };
  interview_questions: string[];
  red_flags: string[];
}

export default function MobileJobListingsScreen() {
  const { user, getAccessToken } = useAuth();
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<JobListing[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [jobAnalysis, setJobAnalysis] = useState<JobAnalysis | null>(null);
  const [showJobModal, setShowJobModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filters, setFilters] = useState({
    remoteOnly: false,
    experienceLevel: '',
    employmentType: '',
  });

  useEffect(() => {
    loadJobs();
  }, []);

  useEffect(() => {
    filterJobs();
  }, [searchQuery, locationFilter, filters, jobs]);

  const loadJobs = async () => {
    setIsLoading(true);
    try {
      const token = await getAccessToken();
      const response = await fetch(`${process.env.API_BASE_URL}/api/job-listings`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setJobs(data);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load job listings. Please try again.');
      console.error('Jobs loading error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const analyzeJob = async (job: JobListing) => {
    setIsLoading(true);
    try {
      const token = await getAccessToken();
      const response = await fetch(`${process.env.API_BASE_URL}/api/jobs/analyze`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          job_description: job.description,
          job_title: job.title,
          company: job.company,
          salary_range: job.salary_min && job.salary_max 
            ? `$${job.salary_min}-${job.salary_max}`
            : null,
        }),
      });

      if (response.ok) {
        const analysis = await response.json();
        setJobAnalysis(analysis);
      } else {
        throw new Error('Analysis failed');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to analyze job posting. Please try again.');
      console.error('Job analysis error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterJobs = () => {
    let filtered = jobs;

    if (searchQuery) {
      filtered = filtered.filter(job =>
        job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (locationFilter) {
      filtered = filtered.filter(job =>
        job.location.toLowerCase().includes(locationFilter.toLowerCase())
      );
    }

    if (filters.remoteOnly) {
      filtered = filtered.filter(job => job.remote_ok);
    }

    if (filters.experienceLevel) {
      filtered = filtered.filter(job => job.experience_level === filters.experienceLevel);
    }

    if (filters.employmentType) {
      filtered = filtered.filter(job => job.employment_type === filters.employmentType);
    }

    setFilteredJobs(filtered);
  };

  const openJobModal = async (job: JobListing) => {
    setSelectedJob(job);
    setJobAnalysis(null);
    setShowJobModal(true);
    await analyzeJob(job);
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await loadJobs();
    setIsRefreshing(false);
  };

  const formatSalary = (min?: number, max?: number) => {
    if (min && max) {
      return `$${min.toLocaleString()}-$${max.toLocaleString()}`;
    }
    return 'Salary not specified';
  };

  const getQualityColor = (score: number) => {
    if (score >= 8) return '#10b981';
    if (score >= 6) return '#f59e0b';
    return '#ef4444';
  };

  const JobCard = ({ job }: { job: JobListing }) => (
    <TouchableOpacity
      style={styles.jobCard}
      onPress={() => openJobModal(job)}
    >
      <View style={styles.jobHeader}>
        <Text style={styles.jobTitle}>{job.title}</Text>
        {job.remote_ok && (
          <View style={styles.remoteBadge}>
            <Text style={styles.remoteBadgeText}>Remote</Text>
          </View>
        )}
      </View>
      
      <Text style={styles.jobCompany}>{job.company}</Text>
      <Text style={styles.jobLocation}>{job.location}</Text>
      <Text style={styles.jobSalary}>{formatSalary(job.salary_min, job.salary_max)}</Text>
      
      <View style={styles.jobMeta}>
        <Text style={styles.jobMetaText}>{job.employment_type}</Text>
        <Text style={styles.jobMetaText}>•</Text>
        <Text style={styles.jobMetaText}>{job.experience_level}</Text>
        <Text style={styles.jobMetaText}>•</Text>
        <Text style={styles.jobMetaText}>Posted {job.posted_date}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Job Listings</Text>
        <Text style={styles.subtitle}>Find and analyze career opportunities</Text>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search jobs, companies..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        
        <TextInput
          style={styles.searchInput}
          placeholder="Location"
          value={locationFilter}
          onChangeText={setLocationFilter}
        />
      </View>

      <View style={styles.filtersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[styles.filterChip, filters.remoteOnly && styles.activeFilterChip]}
            onPress={() => setFilters(prev => ({ ...prev, remoteOnly: !prev.remoteOnly }))}
          >
            <Text style={[styles.filterChipText, filters.remoteOnly && styles.activeFilterChipText]}>
              Remote Only
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, filters.experienceLevel === 'Entry Level' && styles.activeFilterChip]}
            onPress={() => setFilters(prev => ({ 
              ...prev, 
              experienceLevel: prev.experienceLevel === 'Entry Level' ? '' : 'Entry Level'
            }))}
          >
            <Text style={[styles.filterChipText, filters.experienceLevel === 'Entry Level' && styles.activeFilterChipText]}>
              Entry Level
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, filters.experienceLevel === 'Mid Level' && styles.activeFilterChip]}
            onPress={() => setFilters(prev => ({ 
              ...prev, 
              experienceLevel: prev.experienceLevel === 'Mid Level' ? '' : 'Mid Level'
            }))}
          >
            <Text style={[styles.filterChipText, filters.experienceLevel === 'Mid Level' && styles.activeFilterChipText]}>
              Mid Level
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.filterChip, filters.experienceLevel === 'Senior Level' && styles.activeFilterChip]}
            onPress={() => setFilters(prev => ({ 
              ...prev, 
              experienceLevel: prev.experienceLevel === 'Senior Level' ? '' : 'Senior Level'
            }))}
          >
            <Text style={[styles.filterChipText, filters.experienceLevel === 'Senior Level' && styles.activeFilterChipText]}>
              Senior Level
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <FlatList
        data={filteredJobs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <JobCard job={item} />}
        contentContainerStyle={styles.jobsList}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No jobs found</Text>
            <Text style={styles.emptyStateSubtext}>
              Try adjusting your search criteria
            </Text>
          </View>
        }
      />

      {/* Job Detail Modal */}
      <Modal
        visible={showJobModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Job Analysis</Text>
            <TouchableOpacity onPress={() => setShowJobModal(false)}>
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>

          {selectedJob && (
            <ScrollView style={styles.modalContent}>
              <View style={styles.jobDetailSection}>
                <Text style={styles.jobDetailTitle}>{selectedJob.title}</Text>
                <Text style={styles.jobDetailCompany}>{selectedJob.company}</Text>
                <Text style={styles.jobDetailLocation}>{selectedJob.location}</Text>
                <Text style={styles.jobDetailSalary}>
                  {formatSalary(selectedJob.salary_min, selectedJob.salary_max)}
                </Text>
              </View>

              {jobAnalysis ? (
                <View style={styles.analysisSection}>
                  <View style={styles.qualityScore}>
                    <Text style={styles.qualityScoreLabel}>Quality Score</Text>
                    <Text style={[styles.qualityScoreValue, { color: getQualityColor(jobAnalysis.quality_score) }]}>
                      {jobAnalysis.quality_score}/10
                    </Text>
                  </View>

                  <View style={styles.analysisSubSection}>
                    <Text style={styles.analysisSubTitle}>Positive Signals</Text>
                    {jobAnalysis.positive_signals.map((signal, index) => (
                      <Text key={index} style={styles.positiveText}>• {signal}</Text>
                    ))}
                  </View>

                  <View style={styles.analysisSubSection}>
                    <Text style={styles.analysisSubTitle}>Concerns</Text>
                    {jobAnalysis.concerns.map((concern, index) => (
                      <Text key={index} style={styles.concernText}>• {concern}</Text>
                    ))}
                  </View>

                  {jobAnalysis.red_flags.length > 0 && (
                    <View style={styles.analysisSubSection}>
                      <Text style={styles.analysisSubTitle}>Red Flags</Text>
                      {jobAnalysis.red_flags.map((flag, index) => (
                        <Text key={index} style={styles.redFlagText}>• {flag}</Text>
                      ))}
                    </View>
                  )}

                  <View style={styles.analysisSubSection}>
                    <Text style={styles.analysisSubTitle}>Compensation Analysis</Text>
                    <Text style={styles.compensationText}>
                      Market Rate: {jobAnalysis.compensation_analysis.market_rate}
                    </Text>
                    <Text style={styles.compensationAssessment}>
                      {jobAnalysis.compensation_analysis.assessment}
                    </Text>
                  </View>

                  <View style={styles.analysisSubSection}>
                    <Text style={styles.analysisSubTitle}>Smart Interview Questions</Text>
                    {jobAnalysis.interview_questions.map((question, index) => (
                      <Text key={index} style={styles.questionText}>
                        {index + 1}. {question}
                      </Text>
                    ))}
                  </View>
                </View>
              ) : isLoading ? (
                <View style={styles.loadingContainer}>
                  <Text style={styles.loadingText}>Analyzing job posting...</Text>
                </View>
              ) : null}
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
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
  searchContainer: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 8,
    backgroundColor: '#ffffff',
  },
  filtersContainer: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  filterChip: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  activeFilterChip: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#475569',
  },
  activeFilterChipText: {
    color: '#ffffff',
  },
  jobsList: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  jobCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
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
  remoteBadge: {
    backgroundColor: '#10b981',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  remoteBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#ffffff',
    textTransform: 'uppercase',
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
    marginBottom: 8,
  },
  jobMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  jobMetaText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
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
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  modalCloseText: {
    fontSize: 16,
    color: '#2563eb',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  jobDetailSection: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  jobDetailTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  jobDetailCompany: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2563eb',
    marginBottom: 4,
  },
  jobDetailLocation: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  jobDetailSalary: {
    fontSize: 16,
    fontWeight: '500',
    color: '#059669',
  },
  analysisSection: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
  },
  qualityScore: {
    alignItems: 'center',
    marginBottom: 20,
  },
  qualityScoreLabel: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  qualityScoreValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  analysisSubSection: {
    marginBottom: 16,
  },
  analysisSubTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  positiveText: {
    fontSize: 14,
    color: '#059669',
    marginBottom: 4,
    lineHeight: 20,
  },
  concernText: {
    fontSize: 14,
    color: '#f59e0b',
    marginBottom: 4,
    lineHeight: 20,
  },
  redFlagText: {
    fontSize: 14,
    color: '#dc2626',
    marginBottom: 4,
    lineHeight: 20,
    fontWeight: '500',
  },
  compensationText: {
    fontSize: 14,
    color: '#1e293b',
    marginBottom: 4,
    fontWeight: '500',
  },
  compensationAssessment: {
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
  questionText: {
    fontSize: 14,
    color: '#1e293b',
    marginBottom: 8,
    lineHeight: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 16,
    color: '#64748b',
  },
});