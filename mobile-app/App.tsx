import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import AuthProvider from './src/auth/AuthProvider';
import AuthNavigator from './src/navigation/AuthNavigator';

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <AuthNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}