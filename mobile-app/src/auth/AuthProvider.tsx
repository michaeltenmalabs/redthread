import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Alert } from 'react-native';

// Auth0 React Native SDK - Premium authentication service
// Installation: npm install react-native-auth0
// Documentation: https://auth0.com/docs/quickstart/native/react-native
// 
// Auth0 provides:
// - Social logins: Google, LinkedIn, Apple, Facebook, Twitter, GitHub, etc.
// - Enterprise SSO: SAML, Active Directory, LDAP
// - Multi-factor authentication
// - Passwordless authentication
// - User management dashboard
// - Advanced security features
// - Analytics and logs
// 
// Setup Instructions:
// 1. Create Auth0 account at https://auth0.com
// 2. Create a new Native application
// 3. Configure allowed callback URLs and logout URLs
// 4. Enable social connections (Google, LinkedIn, Apple) in Auth0 dashboard
// 5. Add environment variables to .env file

interface User {
  id: string;
  email: string;
  name: string;
  picture?: string;
  email_verified: boolean;
  app_metadata?: {
    roles?: string[];
    is_superuser?: boolean;
  };
  user_metadata?: {
    first_name?: string;
    last_name?: string;
    company?: string;
    job_title?: string;
  };
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isSuperuser: boolean;
  login: () => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginWithLinkedIn: () => Promise<void>;
  loginWithApple: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, userData?: any) => Promise<void>;
  logout: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
  refreshToken: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Mock implementation - Replace with Auth0 SDK when configured
  // This is a placeholder showing the structure and methods needed
  const mockAuthService = {
    async initialize() {
      setIsLoading(true);
      try {
        // Initialize Auth0 SDK
        // const auth0 = new Auth0({
        //   domain: process.env.AUTH0_DOMAIN!,
        //   clientId: process.env.AUTH0_CLIENT_ID!,
        // });
        
        // Check if user is already logged in
        // const hasValidCredentials = await auth0.hasValidCredentials();
        // if (hasValidCredentials) {
        //   const userProfile = await auth0.getUser();
        //   setUser(userProfile);
        // }
        
        // For demo purposes, simulate loading
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    },

    async login(): Promise<User> {
      // Universal login with Auth0
      // return auth0.webAuth.authorize({
      //   scope: 'openid profile email',
      //   audience: 'https://your-api.com',
      // });
      
      // Mock implementation
      const mockUser: User = {
        id: 'user_123',
        email: 'user@example.com',
        name: 'John Doe',
        picture: 'https://example.com/avatar.jpg',
        email_verified: true,
        app_metadata: { roles: ['user'] }
      };
      return mockUser;
    },

    async loginWithSocial(connection: string): Promise<User> {
      // Social login with Auth0
      // return auth0.webAuth.authorize({
      //   connection: connection, // 'google-oauth2', 'linkedin', 'apple'
      //   scope: 'openid profile email',
      // });
      
      // Mock implementation
      const mockUser: User = {
        id: 'user_123',
        email: 'user@example.com',
        name: 'John Doe',
        picture: 'https://example.com/avatar.jpg',
        email_verified: true,
        app_metadata: { roles: ['user'] }
      };
      return mockUser;
    },

    async loginWithEmail(email: string, password: string): Promise<User> {
      // Database connection login
      // return auth0.auth.login({
      //   username: email,
      //   password: password,
      //   connection: 'Username-Password-Authentication',
      //   scope: 'openid profile email',
      // });
      
      // Mock implementation
      const mockUser: User = {
        id: 'user_123',
        email,
        name: 'John Doe',
        email_verified: true,
        app_metadata: { roles: ['user'] }
      };
      return mockUser;
    },

    async signup(email: string, password: string, userData?: any): Promise<User> {
      // Sign up with Auth0
      // return auth0.auth.createUser({
      //   email,
      //   password,
      //   connection: 'Username-Password-Authentication',
      //   user_metadata: userData,
      // });
      
      // Mock implementation
      const mockUser: User = {
        id: 'user_new',
        email,
        name: userData?.name || 'New User',
        email_verified: false,
        app_metadata: { roles: ['user'] },
        user_metadata: userData
      };
      return mockUser;
    },

    async logout(): Promise<void> {
      // Auth0 logout
      // await auth0.webAuth.clearSession();
      
      // Mock implementation
      return Promise.resolve();
    },

    async getAccessToken(): Promise<string | null> {
      // Get access token from Auth0
      // return auth0.getAccessToken();
      
      // Mock implementation
      return 'mock_access_token';
    },

    async refreshToken(): Promise<void> {
      // Refresh token with Auth0
      // await auth0.renewTokens();
      
      // Mock implementation
      return Promise.resolve();
    }
  };

  useEffect(() => {
    mockAuthService.initialize();
  }, []);

  const login = async () => {
    try {
      setIsLoading(true);
      const userData = await mockAuthService.login();
      setUser(userData);
    } catch (error) {
      Alert.alert('Login Error', 'Failed to login. Please try again.');
      console.error('Login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    try {
      setIsLoading(true);
      const userData = await mockAuthService.loginWithSocial('google-oauth2');
      setUser(userData);
    } catch (error) {
      Alert.alert('Google Login Error', 'Failed to login with Google. Please try again.');
      console.error('Google login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithLinkedIn = async () => {
    try {
      setIsLoading(true);
      const userData = await mockAuthService.loginWithSocial('linkedin');
      setUser(userData);
    } catch (error) {
      Alert.alert('LinkedIn Login Error', 'Failed to login with LinkedIn. Please try again.');
      console.error('LinkedIn login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithApple = async () => {
    try {
      setIsLoading(true);
      const userData = await mockAuthService.loginWithSocial('apple');
      setUser(userData);
    } catch (error) {
      Alert.alert('Apple Login Error', 'Failed to login with Apple. Please try again.');
      console.error('Apple login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const userData = await mockAuthService.loginWithEmail(email, password);
      setUser(userData);
    } catch (error) {
      Alert.alert('Login Error', 'Invalid email or password. Please try again.');
      console.error('Email login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (email: string, password: string, userData?: any) => {
    try {
      setIsLoading(true);
      const newUser = await mockAuthService.signup(email, password, userData);
      setUser(newUser);
    } catch (error) {
      Alert.alert('Signup Error', 'Failed to create account. Please try again.');
      console.error('Signup error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await mockAuthService.logout();
      setUser(null);
    } catch (error) {
      Alert.alert('Logout Error', 'Failed to logout. Please try again.');
      console.error('Logout error:', error);
    }
  };

  const getAccessToken = async (): Promise<string | null> => {
    try {
      return await mockAuthService.getAccessToken();
    } catch (error) {
      console.error('Get access token error:', error);
      return null;
    }
  };

  const refreshToken = async () => {
    try {
      await mockAuthService.refreshToken();
    } catch (error) {
      console.error('Refresh token error:', error);
    }
  };

  const contextValue: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: !!user,
    isSuperuser: user?.app_metadata?.is_superuser || false,
    login,
    loginWithGoogle,
    loginWithLinkedIn,
    loginWithApple,
    loginWithEmail,
    signup,
    logout,
    getAccessToken,
    refreshToken,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthProvider;