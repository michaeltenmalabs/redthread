import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../auth/AuthProvider';
import { View, Text } from 'react-native';

// Import existing screens
import LandingScreen from '../../app/index'; // Reuse existing landing as home
import ProfileScreen from '../screens/ProfileScreen';

// Mobile screens matching web app functionality  
import MobileResumeAnalysisScreen from '../screens/MobileResumeAnalysisScreen';
import MobileResumeBuilderScreen from '../screens/MobileResumeBuilderScreen';
import MobileJobListingsScreen from '../screens/MobileJobListingsScreen';
import MobileContractAnalysisScreen from '../screens/MobileContractAnalysisScreen';

const Tab = createBottomTabNavigator();

// Admin tab component that navigates to admin screen
function AdminTabScreen() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Admin panel access via Profile tab</Text>
    </View>
  );
}

export default function MainTabNavigator() {
  const { isSuperuser } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case 'Home':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'Resume':
              iconName = focused ? 'document-text' : 'document-text-outline';
              break;
            case 'Builder':
              iconName = focused ? 'construct' : 'construct-outline';
              break;
            case 'Jobs':
              iconName = focused ? 'briefcase' : 'briefcase-outline';
              break;
            case 'Contracts':
              iconName = focused ? 'document' : 'document-outline';
              break;
            case 'Profile':
              iconName = focused ? 'person' : 'person-outline';
              break;
            case 'Admin':
              iconName = focused ? 'settings' : 'settings-outline';
              break;
            default:
              iconName = 'help-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#64748b',
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={LandingScreen}
        options={{ title: 'Home' }}
      />
      
      <Tab.Screen 
        name="Resume" 
        component={MobileResumeAnalysisScreen}
        options={{ title: 'Resume' }}
      />
      
      <Tab.Screen 
        name="Builder" 
        component={MobileResumeBuilderScreen}
        options={{ title: 'Builder' }}
      />
      
      <Tab.Screen 
        name="Jobs" 
        component={MobileJobListingsScreen}
        options={{ title: 'Jobs' }}
      />
      
      <Tab.Screen 
        name="Contracts" 
        component={MobileContractAnalysisScreen}
        options={{ title: 'Contracts' }}
      />
      
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ title: 'Profile' }}
      />

      {/* Superuser admin tab - only shown for superusers */}
      {isSuperuser && (
        <Tab.Screen 
          name="Admin" 
          component={AdminTabScreen}
          options={{ 
            title: 'Admin',
            tabBarBadge: '!',
            tabBarBadgeStyle: { backgroundColor: '#dc2626' },
          }}
        />
      )}
    </Tab.Navigator>
  );
}