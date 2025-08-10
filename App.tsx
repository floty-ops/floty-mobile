/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { NotificationProvider } from './src/contexts/NotificationContext';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import SplashScreen from './src/components/SplashScreen';

const AppContent: React.FC = () => {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { mounted } = useTheme();

  console.log('🔍 AppContent render:', { user, isLoading, isAuthenticated, themeMounted: mounted });
  
  // Log when app starts to help with FCM token debugging
  useEffect(() => {
    console.log('🚀 Floty app started - FCM token will be generated soon...');
  }, []);

  // Show splash screen while theme is loading or auth is loading
  if (!mounted || isLoading) {
    console.log('🔄 Loading state, showing splash screen...');
    return <SplashScreen message={isLoading ? "Authenticating..." : "Loading..."} />;
  }

  if (!isAuthenticated || !user) {
    console.log('👤 No user found, showing login screen');
    return <LoginScreen />;
  }

  console.log('🏠 User authenticated, showing home screen');
  return <HomeScreen />;
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <AppContent />
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
