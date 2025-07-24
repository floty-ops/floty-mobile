import React, {createContext, useContext, useEffect, useState} from 'react';
import {useColorScheme, Appearance} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ThemeContextType,
  ThemeMode,
  getThemeColors,
} from '../config/theme';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = 'floty-theme';

export const ThemeProvider: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const systemColorScheme = useColorScheme();
  const [theme, setThemeState] = useState<ThemeMode>('system');
  const [mounted, setMounted] = useState(false);

  // Load saved theme from storage with system preference fallback
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme && ['light', 'dark', 'system'].includes(savedTheme)) {
          setThemeState(savedTheme as ThemeMode);
        } else {
          // Default to system preference if no saved theme
          setThemeState('system');
        }
      } catch (error) {
        console.error('Error loading theme:', error);
        // Fallback to system preference on error
        setThemeState('system');
      }
      setMounted(true);
    };

    loadTheme();
  }, []);

  // Save theme to storage with metadata (matching frontend)
  const setTheme = async (newTheme: ThemeMode) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme);
      
      // Store additional metadata like frontend
      const themeData = {
        theme: newTheme,
        timestamp: Date.now(),
        userAgent: 'React Native',
      };
      await AsyncStorage.setItem('floty-theme-data', JSON.stringify(themeData));
      
      setThemeState(newTheme);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  // Toggle between light and dark (matching frontend logic)
  const toggleTheme = () => {
    if (!mounted) return;
    
    if (theme === 'light') {
      setTheme('dark');
    } else if (theme === 'dark') {
      setTheme('light');
    } else {
      // If system, toggle to the opposite of current resolved theme
      const currentResolved = getResolvedTheme();
      setTheme(currentResolved === 'dark' ? 'light' : 'dark');
    }
  };

  // Get the resolved theme (system preference or user choice)
  const getResolvedTheme = (): 'light' | 'dark' => {
    if (theme === 'system') {
      return systemColorScheme === 'dark' ? 'dark' : 'light';
    }
    return theme;
  };

  // Listen for system theme changes
  useEffect(() => {
    const subscription = Appearance.addChangeListener(({colorScheme}) => {
      // Only update if user has system theme selected
      if (theme === 'system') {
        // Force re-render by updating state
        setThemeState(prev => prev);
      }
    });

    return () => subscription?.remove();
  }, [theme]);

  // Calculate current state (matching frontend)
  const resolvedTheme = getResolvedTheme();
  const isDark = mounted ? resolvedTheme === 'dark' : false;
  const isLight = mounted ? resolvedTheme === 'light' : false;
  const isSystem = mounted ? theme === 'system' : false;
  const colors = getThemeColors(isDark);

  const contextValue: ThemeContextType = {
    theme,
    setTheme,
    toggleTheme,
    colors,
    isDark,
    isLight,
    isSystem,
    mounted,
    resolvedTheme,
    systemTheme: systemColorScheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}; 