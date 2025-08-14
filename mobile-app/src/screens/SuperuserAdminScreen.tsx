import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  RefreshControl,
  TextInput,
  Modal,
} from 'react-native';
import { useAuth } from '../auth/AuthProvider';

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  totalAnalyses: number;
  systemHealth: 'good' | 'warning' | 'critical';
}

interface User {
  id: string;
  email: string;
  name: string;
  created_at: string;
  last_login: string;
  is_active: boolean;
  roles: string[];
}

export default function SuperuserAdminScreen() {
  const { user, isSuperuser, getAccessToken } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'dashboard' | 'users' | 'settings'>('dashboard');
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Mock data - Replace with real API calls when backend is ready
  const mockStats: AdminStats = {
    totalUsers: 1247,
    activeUsers: 892,
    newUsersToday: 23,
    totalAnalyses: 5634,
    systemHealth: 'good',
  };

  const mockUsers: User[] = [
    {
      id: '1',
      email: 'john.doe@example.com',
      name: 'John Doe',
      created_at: '2024-01-15',
      last_login: '2024-01-20',
      is_active: true,
      roles: ['user'],
    },
    {
      id: '2',
      email: 'jane.smith@example.com',
      name: 'Jane Smith',
      created_at: '2024-01-10',
      last_login: '2024-01-19',
      is_active: true,
      roles: ['user', 'premium'],
    },
    {
      id: '3',
      email: 'admin@redthread.com',
      name: 'Admin User',
      created_at: '2024-01-01',
      last_login: '2024-01-20',
      is_active: true,
      roles: ['user', 'admin', 'superuser'],
    },
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // In a real implementation, make API calls to your admin endpoints
      // const token = await getAccessToken();
      // const statsResponse = await fetch('/api/admin/stats', {
      //   headers: { Authorization: `Bearer ${token}` }
      // });
      // const usersResponse = await fetch('/api/admin/users', {
      //   headers: { Authorization: `Bearer ${token}` }
      // });
      
      // Mock delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setStats(mockStats);
      setUsers(mockUsers);
    } catch (error) {
      Alert.alert('Error', 'Failed to load admin data');
      console.error('Admin data load error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleUserAction = (user: User, action: 'view' | 'edit' | 'disable' | 'delete') => {
    setSelectedUser(user);
    
    switch (action) {
      case 'view':
        setShowUserModal(true);
        break;
      case 'edit':
        Alert.alert('Edit User', `Edit functionality for ${user.name} coming soon!`);
        break;
      case 'disable':
        Alert.alert(
          'Disable User',
          `Are you sure you want to disable ${user.name}?`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Disable', style: 'destructive', onPress: () => {
              Alert.alert('Success', 'User disabled successfully');
            }},
          ]
        );
        break;
      case 'delete':
        Alert.alert(
          'Delete User',
          `Are you sure you want to permanently delete ${user.name}? This action cannot be undone.`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => {
              Alert.alert('Success', 'User deleted successfully');
            }},
          ]
        );
        break;
    }
  };

  // Check if user has superuser permissions
  if (!isSuperuser) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.accessDenied}>
          <Text style={styles.accessDeniedTitle}>Access Denied</Text>
          <Text style={styles.accessDeniedText}>
            You don't have permission to access the admin panel.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const StatCard = ({ title, value, subtitle, color = '#2563eb' }: {
    title: string;
    value: string | number;
    subtitle?: string;
    color?: string;
  }) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
    </View>
  );

  const UserRow = ({ user }: { user: User }) => (
    <View style={styles.userRow}>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{user.name}</Text>
        <Text style={styles.userEmail}>{user.email}</Text>
        <Text style={styles.userMeta}>
          Joined: {user.created_at} • Last active: {user.last_login}
        </Text>
        <View style={styles.userRoles}>
          {user.roles.map((role) => (
            <View key={role} style={[styles.roleTag, getRoleTagStyle(role)]}>
              <Text style={[styles.roleTagText, getRoleTextStyle(role)]}>
                {role}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.userActions}>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => handleUserAction(user, 'view')}
        >
          <Text style={styles.actionButtonText}>View</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.actionButton, styles.editButton]}
          onPress={() => handleUserAction(user, 'edit')}
        >
          <Text style={styles.actionButtonText}>Edit</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const getRoleTagStyle = (role: string) => {
    switch (role) {
      case 'superuser': return { backgroundColor: '#dc2626' };
      case 'admin': return { backgroundColor: '#ea580c' };
      case 'premium': return { backgroundColor: '#7c3aed' };
      default: return { backgroundColor: '#64748b' };
    }
  };

  const getRoleTextStyle = (role: string) => {
    return { color: '#ffffff' };
  };

  const TabButton = ({ 
    title, 
    isActive, 
    onPress 
  }: { 
    title: string; 
    isActive: boolean; 
    onPress: () => void;
  }) => (
    <TouchableOpacity 
      style={[styles.tabButton, isActive && styles.activeTab]}
      onPress={onPress}
    >
      <Text style={[styles.tabButtonText, isActive && styles.activeTabText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Admin Panel</Text>
        <Text style={styles.headerSubtitle}>Superuser Dashboard</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TabButton 
          title="Dashboard" 
          isActive={selectedTab === 'dashboard'}
          onPress={() => setSelectedTab('dashboard')}
        />
        <TabButton 
          title="Users" 
          isActive={selectedTab === 'users'}
          onPress={() => setSelectedTab('users')}
        />
        <TabButton 
          title="Settings" 
          isActive={selectedTab === 'settings'}
          onPress={() => setSelectedTab('settings')}
        />
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {selectedTab === 'dashboard' && (
          <View>
            {/* System Health */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>System Health</Text>
              <View style={[
                styles.healthIndicator, 
                { backgroundColor: stats?.systemHealth === 'good' ? '#10b981' : '#ef4444' }
              ]}>
                <Text style={styles.healthText}>
                  {stats?.systemHealth === 'good' ? 'All Systems Operational' : 'Issues Detected'}
                </Text>
              </View>
            </View>

            {/* Statistics */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Platform Statistics</Text>
              <View style={styles.statsGrid}>
                <StatCard 
                  title="Total Users" 
                  value={stats?.totalUsers || 0}
                  color="#2563eb"
                />
                <StatCard 
                  title="Active Users" 
                  value={stats?.activeUsers || 0}
                  color="#10b981"
                />
                <StatCard 
                  title="New Today" 
                  value={stats?.newUsersToday || 0}
                  color="#7c3aed"
                />
                <StatCard 
                  title="Total Analyses" 
                  value={stats?.totalAnalyses || 0}
                  color="#ea580c"
                />
              </View>
            </View>
          </View>
        )}

        {selectedTab === 'users' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>User Management</Text>
            {users.map((user) => (
              <UserRow key={user.id} user={user} />
            ))}
          </View>
        )}

        {selectedTab === 'settings' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>System Settings</Text>
            <TouchableOpacity 
              style={styles.settingItem}
              onPress={() => Alert.alert('Settings', 'Feature coming soon!')}
            >
              <Text style={styles.settingTitle}>App Configuration</Text>
              <Text style={styles.settingDescription}>Manage app-wide settings</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.settingItem}
              onPress={() => Alert.alert('Settings', 'Feature coming soon!')}
            >
              <Text style={styles.settingTitle}>Security Settings</Text>
              <Text style={styles.settingDescription}>Authentication and security options</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.settingItem}
              onPress={() => Alert.alert('Settings', 'Feature coming soon!')}
            >
              <Text style={styles.settingTitle}>Email Templates</Text>
              <Text style={styles.settingDescription}>Customize automated emails</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* User Detail Modal */}
      <Modal
        visible={showUserModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>User Details</Text>
            <TouchableOpacity onPress={() => setShowUserModal(false)}>
              <Text style={styles.modalCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
          {selectedUser && (
            <ScrollView style={styles.modalContent}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Name</Text>
                <Text style={styles.detailValue}>{selectedUser.name}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Email</Text>
                <Text style={styles.detailValue}>{selectedUser.email}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>User ID</Text>
                <Text style={styles.detailValue}>{selectedUser.id}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Created</Text>
                <Text style={styles.detailValue}>{selectedUser.created_at}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Last Login</Text>
                <Text style={styles.detailValue}>{selectedUser.last_login}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Status</Text>
                <Text style={[styles.detailValue, { 
                  color: selectedUser.is_active ? '#10b981' : '#ef4444' 
                }]}>
                  {selectedUser.is_active ? 'Active' : 'Inactive'}
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Roles</Text>
                <View style={styles.userRoles}>
                  {selectedUser.roles.map((role) => (
                    <View key={role} style={[styles.roleTag, getRoleTagStyle(role)]}>
                      <Text style={[styles.roleTagText, getRoleTextStyle(role)]}>
                        {role}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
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
    paddingHorizontal: 16,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tabButton: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginRight: 8,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#2563eb',
  },
  tabButtonText: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#2563eb',
    fontWeight: '600',
  },
  content: {
    flex: 1,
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
  healthIndicator: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  healthText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  statsGrid: {
    gap: 12,
  },
  statCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    marginBottom: 8,
  },
  statTitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
  },
  userRow: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 4,
  },
  userMeta: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 8,
  },
  userRoles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  roleTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  roleTagText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  userActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  editButton: {
    backgroundColor: '#7c3aed',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  settingItem: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#64748b',
  },
  accessDenied: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  accessDeniedTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#dc2626',
    marginBottom: 16,
  },
  accessDeniedText: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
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
  detailItem: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    fontSize: 16,
    color: '#1e293b',
  },
});