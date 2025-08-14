import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { useAuth } from '../auth/AuthProvider';

export default function ProfileScreen() {
  const { user, logout, isSuperuser } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: logout },
      ]
    );
  };

  const ProfileItem = ({ 
    label, 
    value, 
    onPress 
  }: { 
    label: string; 
    value?: string; 
    onPress?: () => void;
  }) => (
    <TouchableOpacity style={styles.profileItem} onPress={onPress}>
      <View style={styles.profileItemContent}>
        <Text style={styles.profileItemLabel}>{label}</Text>
        {value && <Text style={styles.profileItemValue}>{value}</Text>}
      </View>
      {onPress && <Text style={styles.profileItemArrow}>›</Text>}
    </TouchableOpacity>
  );

  const MenuSection = ({ 
    title, 
    children 
  }: { 
    title: string; 
    children: React.ReactNode;
  }) => (
    <View style={styles.menuSection}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionContent}>
        {children}
      </View>
    </View>
  );

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>Not signed in</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Profile Header */}
        <View style={styles.header}>
          <View style={styles.avatarContainer}>
            {user.picture ? (
              <Image source={{ uri: user.picture }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {user.name?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase() || 'U'}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.userName}>{user.name || 'User'}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          {isSuperuser && (
            <View style={styles.superuserBadge}>
              <Text style={styles.superuserText}>Superuser Admin</Text>
            </View>
          )}
        </View>

        {/* Account Information */}
        <MenuSection title="Account Information">
          <ProfileItem 
            label="Email" 
            value={user.email}
          />
          <ProfileItem 
            label="Name" 
            value={user.name || 'Not set'}
            onPress={() => Alert.alert('Edit Name', 'Feature coming soon!')}
          />
          <ProfileItem 
            label="Email Verified" 
            value={user.email_verified ? 'Yes' : 'No'}
          />
          {user.user_metadata?.company && (
            <ProfileItem 
              label="Company" 
              value={user.user_metadata.company}
            />
          )}
          {user.user_metadata?.job_title && (
            <ProfileItem 
              label="Job Title" 
              value={user.user_metadata.job_title}
            />
          )}
        </MenuSection>

        {/* App Settings */}
        <MenuSection title="App Settings">
          <ProfileItem 
            label="Notification Settings"
            onPress={() => Alert.alert('Notifications', 'Feature coming soon!')}
          />
          <ProfileItem 
            label="Privacy Settings"
            onPress={() => Alert.alert('Privacy', 'Feature coming soon!')}
          />
          <ProfileItem 
            label="Data Export"
            onPress={() => Alert.alert('Data Export', 'Feature coming soon!')}
          />
        </MenuSection>

        {/* Superuser Admin Features */}
        {isSuperuser && (
          <MenuSection title="Admin Features">
            <ProfileItem 
              label="User Management"
              onPress={() => Alert.alert('Admin', 'User management panel coming soon!')}
            />
            <ProfileItem 
              label="System Analytics"
              onPress={() => Alert.alert('Admin', 'System analytics coming soon!')}
            />
            <ProfileItem 
              label="Content Moderation"
              onPress={() => Alert.alert('Admin', 'Content moderation panel coming soon!')}
            />
            <ProfileItem 
              label="System Settings"
              onPress={() => Alert.alert('Admin', 'System settings coming soon!')}
            />
          </MenuSection>
        )}

        {/* Support */}
        <MenuSection title="Support">
          <ProfileItem 
            label="Help Center"
            onPress={() => Alert.alert('Help', 'Help center coming soon!')}
          />
          <ProfileItem 
            label="Contact Support"
            onPress={() => Alert.alert('Support', 'Contact support feature coming soon!')}
          />
          <ProfileItem 
            label="Terms of Service"
            onPress={() => Alert.alert('Terms', 'Terms of service coming soon!')}
          />
          <ProfileItem 
            label="Privacy Policy"
            onPress={() => Alert.alert('Privacy', 'Privacy policy coming soon!')}
          />
        </MenuSection>

        {/* Logout */}
        <View style={styles.logoutContainer}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutButtonText}>Sign Out</Text>
          </TouchableOpacity>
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
  scrollContent: {
    paddingBottom: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: '#64748b',
  },
  header: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: '#ffffff',
    marginBottom: 16,
  },
  avatarContainer: {
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  userName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#64748b',
  },
  superuserBadge: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  superuserText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  menuSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
    marginHorizontal: 16,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionContent: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginHorizontal: 16,
    overflow: 'hidden',
  },
  profileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  profileItemContent: {
    flex: 1,
  },
  profileItemLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1e293b',
    marginBottom: 2,
  },
  profileItemValue: {
    fontSize: 14,
    color: '#64748b',
  },
  profileItemArrow: {
    fontSize: 20,
    color: '#94a3b8',
    marginLeft: 8,
  },
  logoutContainer: {
    marginTop: 16,
    paddingHorizontal: 16,
  },
  logoutButton: {
    backgroundColor: '#dc2626',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});