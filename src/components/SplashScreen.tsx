import React from 'react';
import {View, Text, StyleSheet, ActivityIndicator} from 'react-native';
import {useTheme} from '../contexts/ThemeContext';
import FlotyLogo from './FlotyLogo';

interface SplashScreenProps {
  message?: string;
}

const SplashScreen: React.FC<SplashScreenProps> = ({message = 'Loading...'}) => {
  const {colors, isDark, mounted} = useTheme();

  if (!mounted) {
    // Show a neutral loading state while theme is being determined
    return (
      <View style={[styles.container, {backgroundColor: '#fafbfc'}]}>
        <ActivityIndicator size="large" color="#911403" />
        <Text style={[styles.loadingText, {color: '#6b7280'}]}>{message}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      <View style={styles.logoContainer}>
        <FlotyLogo size={200} />
      </View>
      
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, {color: colors.foreground}]}>
          {message}
        </Text>
      </View>
      
      <View style={styles.footer}>
        <Text style={[styles.footerText, {color: colors.mutedForeground}]}>
          Fleet Management System
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: 60,
  },
  loadingContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '500',
  },
  footer: {
    position: 'absolute',
    bottom: 60,
  },
  footerText: {
    fontSize: 14,
    fontWeight: '400',
  },
});

export default SplashScreen; 