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
  Modal,
  FlatList,
} from 'react-native';
import { useAuth } from '../auth/AuthProvider';

interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  preview_url?: string;
}

interface ResumeData {
  personal_info: {
    name: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    website: string;
  };
  summary: string;
  experience: Array<{
    id: string;
    title: string;
    company: string;
    location: string;
    start_date: string;
    end_date: string;
    description: string;
  }>;
  education: Array<{
    id: string;
    degree: string;
    institution: string;
    location: string;
    graduation_date: string;
    gpa?: string;
  }>;
  skills: string[];
  projects: Array<{
    id: string;
    name: string;
    description: string;
    technologies: string[];
    url?: string;
  }>;
}

export default function MobileResumeBuilderScreen() {
  const { user, getAccessToken } = useAuth();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [resumeData, setResumeData] = useState<ResumeData>({
    personal_info: {
      name: '',
      email: user?.email || '',
      phone: '',
      location: '',
      linkedin: '',
      website: '',
    },
    summary: '',
    experience: [],
    education: [],
    skills: [],
    projects: [],
  });
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [currentSection, setCurrentSection] = useState<string>('personal');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const token = await getAccessToken();
      const response = await fetch(`${process.env.API_BASE_URL}/api/templates`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setTemplates(data);
      }
    } catch (error) {
      console.error('Failed to load templates:', error);
    }
  };

  const generateResume = async () => {
    if (!selectedTemplate) {
      Alert.alert('No Template', 'Please select a resume template first.');
      return;
    }

    if (!resumeData.personal_info.name || !resumeData.personal_info.email) {
      Alert.alert('Missing Information', 'Please fill in at least your name and email.');
      return;
    }

    setIsLoading(true);
    try {
      const token = await getAccessToken();
      const response = await fetch(`${process.env.API_BASE_URL}/api/resume-builder/generate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          template_id: selectedTemplate.id,
          resume_data: resumeData,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        Alert.alert('Success', 'Resume generated successfully!', [
          {
            text: 'View Resume',
            onPress: () => {
              // In a real implementation, this would open the generated resume
              Alert.alert('Resume Ready', 'Your resume is ready for download or sharing.');
            },
          },
          { text: 'OK' },
        ]);
      } else {
        throw new Error('Failed to generate resume');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to generate resume. Please try again.');
      console.error('Resume generation error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const addExperience = () => {
    const newExp = {
      id: Date.now().toString(),
      title: '',
      company: '',
      location: '',
      start_date: '',
      end_date: '',
      description: '',
    };
    setResumeData(prev => ({
      ...prev,
      experience: [...prev.experience, newExp],
    }));
  };

  const updateExperience = (id: string, field: string, value: string) => {
    setResumeData(prev => ({
      ...prev,
      experience: prev.experience.map(exp =>
        exp.id === id ? { ...exp, [field]: value } : exp
      ),
    }));
  };

  const deleteExperience = (id: string) => {
    setResumeData(prev => ({
      ...prev,
      experience: prev.experience.filter(exp => exp.id !== id),
    }));
  };

  const TemplateCard = ({ template }: { template: Template }) => (
    <TouchableOpacity
      style={[
        styles.templateCard,
        selectedTemplate?.id === template.id && styles.selectedTemplate,
      ]}
      onPress={() => setSelectedTemplate(template)}
    >
      <Text style={styles.templateName}>{template.name}</Text>
      <Text style={styles.templateDescription}>{template.description}</Text>
      <Text style={styles.templateCategory}>{template.category}</Text>
    </TouchableOpacity>
  );

  const SectionButton = ({ title, section, isActive }: { title: string; section: string; isActive: boolean }) => (
    <TouchableOpacity
      style={[styles.sectionButton, isActive && styles.activeSectionButton]}
      onPress={() => setCurrentSection(section)}
    >
      <Text style={[styles.sectionButtonText, isActive && styles.activeSectionButtonText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  const renderPersonalInfo = () => (
    <View style={styles.sectionContent}>
      <Text style={styles.sectionTitle}>Personal Information</Text>
      
      <TextInput
        style={styles.input}
        placeholder="Full Name *"
        value={resumeData.personal_info.name}
        onChangeText={(text) => setResumeData(prev => ({
          ...prev,
          personal_info: { ...prev.personal_info, name: text }
        }))}
      />
      
      <TextInput
        style={styles.input}
        placeholder="Email *"
        value={resumeData.personal_info.email}
        onChangeText={(text) => setResumeData(prev => ({
          ...prev,
          personal_info: { ...prev.personal_info, email: text }
        }))}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      
      <TextInput
        style={styles.input}
        placeholder="Phone Number"
        value={resumeData.personal_info.phone}
        onChangeText={(text) => setResumeData(prev => ({
          ...prev,
          personal_info: { ...prev.personal_info, phone: text }
        }))}
        keyboardType="phone-pad"
      />
      
      <TextInput
        style={styles.input}
        placeholder="Location"
        value={resumeData.personal_info.location}
        onChangeText={(text) => setResumeData(prev => ({
          ...prev,
          personal_info: { ...prev.personal_info, location: text }
        }))}
      />
      
      <TextInput
        style={styles.input}
        placeholder="LinkedIn URL"
        value={resumeData.personal_info.linkedin}
        onChangeText={(text) => setResumeData(prev => ({
          ...prev,
          personal_info: { ...prev.personal_info, linkedin: text }
        }))}
        autoCapitalize="none"
      />
      
      <TextInput
        style={styles.input}
        placeholder="Website/Portfolio"
        value={resumeData.personal_info.website}
        onChangeText={(text) => setResumeData(prev => ({
          ...prev,
          personal_info: { ...prev.personal_info, website: text }
        }))}
        autoCapitalize="none"
      />
    </View>
  );

  const renderSummary = () => (
    <View style={styles.sectionContent}>
      <Text style={styles.sectionTitle}>Professional Summary</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Write a compelling professional summary that highlights your key skills, experience, and career objectives..."
        value={resumeData.summary}
        onChangeText={(text) => setResumeData(prev => ({ ...prev, summary: text }))}
        multiline
        numberOfLines={6}
        textAlignVertical="top"
      />
    </View>
  );

  const renderExperience = () => (
    <View style={styles.sectionContent}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Work Experience</Text>
        <TouchableOpacity style={styles.addButton} onPress={addExperience}>
          <Text style={styles.addButtonText}>+ Add</Text>
        </TouchableOpacity>
      </View>
      
      {resumeData.experience.map((exp, index) => (
        <View key={exp.id} style={styles.experienceItem}>
          <View style={styles.experienceHeader}>
            <Text style={styles.experienceNumber}>Experience {index + 1}</Text>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => deleteExperience(exp.id)}
            >
              <Text style={styles.deleteButtonText}>Delete</Text>
            </TouchableOpacity>
          </View>
          
          <TextInput
            style={styles.input}
            placeholder="Job Title"
            value={exp.title}
            onChangeText={(text) => updateExperience(exp.id, 'title', text)}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Company Name"
            value={exp.company}
            onChangeText={(text) => updateExperience(exp.id, 'company', text)}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Location"
            value={exp.location}
            onChangeText={(text) => updateExperience(exp.id, 'location', text)}
          />
          
          <View style={styles.dateRow}>
            <TextInput
              style={[styles.input, styles.dateInput]}
              placeholder="Start Date"
              value={exp.start_date}
              onChangeText={(text) => updateExperience(exp.id, 'start_date', text)}
            />
            
            <TextInput
              style={[styles.input, styles.dateInput]}
              placeholder="End Date"
              value={exp.end_date}
              onChangeText={(text) => updateExperience(exp.id, 'end_date', text)}
            />
          </View>
          
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Describe your responsibilities, achievements, and impact in this role..."
            value={exp.description}
            onChangeText={(text) => updateExperience(exp.id, 'description', text)}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
      ))}
      
      {resumeData.experience.length === 0 && (
        <Text style={styles.emptyStateText}>No work experience added yet. Tap "Add" to get started.</Text>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Resume Builder</Text>
        <Text style={styles.subtitle}>Create professional resumes with AI assistance</Text>
      </View>

      <View style={styles.templateSelector}>
        <TouchableOpacity
          style={styles.templateButton}
          onPress={() => setShowTemplateModal(true)}
        >
          <Text style={styles.templateButtonText}>
            {selectedTemplate ? selectedTemplate.name : 'Select Template'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sectionTabs}>
        <SectionButton title="Personal" section="personal" isActive={currentSection === 'personal'} />
        <SectionButton title="Summary" section="summary" isActive={currentSection === 'summary'} />
        <SectionButton title="Experience" section="experience" isActive={currentSection === 'experience'} />
        <SectionButton title="Education" section="education" isActive={currentSection === 'education'} />
        <SectionButton title="Skills" section="skills" isActive={currentSection === 'skills'} />
      </ScrollView>

      <ScrollView style={styles.content}>
        {currentSection === 'personal' && renderPersonalInfo()}
        {currentSection === 'summary' && renderSummary()}
        {currentSection === 'experience' && renderExperience()}
        {currentSection === 'education' && (
          <View style={styles.sectionContent}>
            <Text style={styles.sectionTitle}>Education</Text>
            <Text style={styles.comingSoonText}>Education section coming soon!</Text>
          </View>
        )}
        {currentSection === 'skills' && (
          <View style={styles.sectionContent}>
            <Text style={styles.sectionTitle}>Skills</Text>
            <Text style={styles.comingSoonText}>Skills section coming soon!</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.generateButton, isLoading && styles.disabledButton]}
          onPress={generateResume}
          disabled={isLoading}
        >
          <Text style={styles.generateButtonText}>
            {isLoading ? 'Generating...' : 'Generate Resume'}
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showTemplateModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Choose Template</Text>
            <TouchableOpacity onPress={() => setShowTemplateModal(false)}>
              <Text style={styles.modalCloseText}>Done</Text>
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={templates}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <TemplateCard template={item} />}
            contentContainerStyle={styles.templatesList}
          />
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
  templateSelector: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  templateButton: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  templateButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  sectionTabs: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  sectionButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginRight: 8,
    borderRadius: 6,
  },
  activeSectionButton: {
    backgroundColor: '#dbeafe',
  },
  sectionButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748b',
  },
  activeSectionButtonText: {
    color: '#2563eb',
  },
  content: {
    flex: 1,
  },
  sectionContent: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12,
    backgroundColor: '#ffffff',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  addButton: {
    backgroundColor: '#10b981',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  experienceItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  experienceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  experienceNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  deleteButton: {
    backgroundColor: '#dc2626',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  deleteButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dateInput: {
    flex: 1,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 20,
  },
  comingSoonText: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 40,
  },
  footer: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  generateButton: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  generateButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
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
  templatesList: {
    padding: 16,
  },
  templateCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  selectedTemplate: {
    borderColor: '#2563eb',
    backgroundColor: '#dbeafe',
  },
  templateName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  templateDescription: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 8,
  },
  templateCategory: {
    fontSize: 12,
    color: '#7c3aed',
    fontWeight: '500',
    textTransform: 'uppercase',
  },
});