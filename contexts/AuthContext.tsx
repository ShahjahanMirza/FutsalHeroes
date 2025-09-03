import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';
import { Alert } from 'react-native';
import { authService } from '../services/supabase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ user: User | null; error: any }>;
  signUp: (email: string, password: string, metadata?: { full_name?: string; username?: string; city?: string; position?: string }) => Promise<{ user: User | null; error: any }>;
  signOut: () => Promise<{ success: boolean; error?: any }>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    const getInitialSession = async () => {
      try {
        const currentUser = await authService.getCurrentUser();
        setUser(currentUser);
        console.log('Initial session loaded:', currentUser ? 'User found' : 'No user');
      } catch (error) {
        console.log('No initial session available');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    getInitialSession();

    // Listen for auth changes
    const { data: { subscription } } = authService.onAuthStateChange((event, session) => {
      console.log('Auth state changed:', event, session?.user?.email || 'No user');
      setUser(session?.user ?? null);
      if (loading) {
        setLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loading]);

  const signIn = async (email: string, password: string) => {
    try {
      setLoading(true);
      const result = await authService.signIn(email, password);
      if (result.user) {
        setUser(result.user);
        Alert.alert('Success', 'Signed in successfully!');
      } else if (result.error) {
        Alert.alert('Sign In Failed', result.error.message || 'Failed to sign in. Please check your credentials.');
      }
      return result;
    } catch (error) {
      console.error('Sign in error:', error);
      Alert.alert('Error', 'An unexpected error occurred during sign in.');
      return { user: null, error };
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, metadata?: { full_name?: string; username?: string; city?: string; position?: string }) => {
    try {
      setLoading(true);
      const result = await authService.signUp(email, password, metadata);
      if (result.user) {
        setUser(result.user);
        Alert.alert('Success', 'Account created successfully! Please check your email for verification.');
      } else if (result.error) {
        Alert.alert('Sign Up Failed', result.error.message || 'Failed to create account. Please try again.');
      }
      return result;
    } catch (error) {
      console.error('Sign up error:', error);
      Alert.alert('Error', 'An unexpected error occurred during sign up.');
      return { user: null, error };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);
      const result = await authService.signOut();
      if (result.error) {
        Alert.alert('Sign Out Failed', 'Failed to sign out. Please try again.');
        return { success: false, error: result.error };
      } else {
        setUser(null);
        Alert.alert('Success', 'Signed out successfully!');
        return { success: true };
      }
    } catch (error) {
      console.error('Sign out error:', error);
      Alert.alert('Error', 'An unexpected error occurred during sign out.');
      return { success: false, error };
    } finally {
      setLoading(false);
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    signIn,
    signUp,
    signOut,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;