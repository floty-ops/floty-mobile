// Floty Theme Configuration - Matches Frontend Design System

export interface ThemeColors {
  // Primary Brand Colors
  primary: string; // #911403 - Totem Pole
  primaryForeground: string; // #fffee7 - Chilean Heath
  
  // Secondary Colors
  secondary: string; // #038091
  secondaryForeground: string; // #fffee7
  
  // Background Colors
  background: string; // Light: #ffffff, Dark: #4e5453
  foreground: string; // Light: #4e5453, Dark: #ffffff
  
  // Card Colors
  card: string; // Light: #ffffff, Dark: #4e5453
  cardForeground: string; // Light: #4e5453, Dark: #ffffff
  
  // Muted Colors
  muted: string; // Light: #fffee7, Dark: #4e5453
  mutedForeground: string; // Light: #4e5453, Dark: #cccccc
  
  // Border Colors
  border: string; // Light: #4e5453, Dark: #4e5453
  input: string; // Light: #4e5453, Dark: #4e5453
  
  // Accent Colors
  accent: string; // #5B0391
  accentForeground: string; // #fffee7
  
  // Destructive Colors
  destructive: string; // Light: #dc2626, Dark: #dc2626
  destructiveForeground: string; // #ffffff
  
  // Brand Colors
  brandTotemPole: string; // #911403
  brandChileanHeath: string; // #fffee7
  brandNandor: string; // #4e5453
  brandSecondary1: string; // #038091
  brandSecondary2: string; // #E7E7FF
  brandSecondary3: string; // #649103
  brandSecondary4: string; // #5B0391
}

export const lightTheme: ThemeColors = {
  // Primary Brand Colors
  primary: '#911403', // Totem Pole
  primaryForeground: '#fffee7', // Chilean Heath
  
  // Secondary Colors
  secondary: '#038091',
  secondaryForeground: '#fffee7',
  
  // Background Colors
  background: '#ffffff',
  foreground: '#4e5453', // Nandor
  
  // Card Colors
  card: '#ffffff',
  cardForeground: '#4e5453',
  
  // Muted Colors
  muted: '#fffee7', // Chilean Heath
  mutedForeground: '#4e5453',
  
  // Border Colors
  border: '#4e5453',
  input: '#4e5453',
  
  // Accent Colors
  accent: '#5B0391',
  accentForeground: '#fffee7',
  
  // Destructive Colors
  destructive: '#dc2626',
  destructiveForeground: '#ffffff',
  
  // Brand Colors
  brandTotemPole: '#911403',
  brandChileanHeath: '#fffee7',
  brandNandor: '#4e5453',
  brandSecondary1: '#038091',
  brandSecondary2: '#E7E7FF',
  brandSecondary3: '#649103',
  brandSecondary4: '#5B0391',
};

export const darkTheme: ThemeColors = {
  // Primary Brand Colors
  primary: '#911403', // Totem Pole (same in dark mode)
  primaryForeground: '#fffee7', // Chilean Heath
  
  // Secondary Colors
  secondary: '#038091',
  secondaryForeground: '#fffee7',
  
  // Background Colors - Matching frontend CSS variables
  background: '#4e5453', // hsl(167 4% 15%) - Darker background using Nandor base
  foreground: '#ffffff', // hsl(0 0% 98%) - Nearly white text
  
  // Card Colors - Matching frontend CSS variables
  card: '#434847', // hsl(167 4% 22%) - Lighter than background for contrast
  cardForeground: '#ffffff', // hsl(0 0% 98%)
  
  // Muted Colors - Matching frontend CSS variables
  muted: '#3a3f3e', // hsl(167 4% 18%) - Between background and card
  mutedForeground: '#cccccc', // hsl(0 0% 70%) - Better contrast muted text
  
  // Border Colors - Matching frontend CSS variables
  border: '#5a5f5e', // hsl(167 4% 40%) - Much lighter borders for visibility
  input: '#5a5f5e', // hsl(167 4% 40%) - Matching input borders
  
  // Accent Colors
  accent: '#5B0391',
  accentForeground: '#fffee7',
  
  // Destructive Colors
  destructive: '#dc2626',
  destructiveForeground: '#ffffff',
  
  // Brand Colors
  brandTotemPole: '#911403',
  brandChileanHeath: '#fffee7',
  brandNandor: '#4e5453',
  brandSecondary1: '#038091',
  brandSecondary2: '#E7E7FF',
  brandSecondary3: '#649103',
  brandSecondary4: '#5B0391',
};

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeContextType {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  colors: ThemeColors;
  isDark: boolean;
  isLight: boolean;
  isSystem: boolean;
  mounted: boolean;
  resolvedTheme: 'light' | 'dark';
  systemTheme: string | null;
}

export const getThemeColors = (isDark: boolean): ThemeColors => {
  return isDark ? darkTheme : lightTheme;
}; 