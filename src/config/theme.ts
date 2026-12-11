// Floty theme: the web app's CSS variables (floty-frontend-new/app/globals.css) converted to hex.

export interface ThemeColors {
  // Primary Brand Colors
  primary: string;
  primaryForeground: string;
  
  // Secondary Colors
  secondary: string;
  secondaryForeground: string;
  
  // Background Colors
  background: string;
  foreground: string;
  
  // Card Colors
  card: string;
  cardForeground: string;
  
  // Muted Colors
  muted: string;
  mutedForeground: string;
  
  // Border Colors
  border: string;
  input: string;
  
  // Accent Colors
  accent: string;
  accentForeground: string;
  
  // Destructive Colors
  destructive: string;
  destructiveForeground: string;
  
  // Brand Colors
  brandTotemPole: string;
  brandChileanHeath: string;
  brandNandor: string;
  brandSecondary1: string;
  brandSecondary2: string;
  brandSecondary3: string;
  brandSecondary4: string;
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
  foreground: '#404443', // web --foreground hsl(167 3% 26%)
  
  // Card Colors
  card: '#ffffff',
  cardForeground: '#404443', // web --card-foreground
  
  // Muted Colors
  muted: '#fffee7', // Chilean Heath
  mutedForeground: '#5f6564', // web uses the foreground; one step lighter keeps secondary text distinct on small screens
  
  // Border Colors
  border: '#cacecd', // web --border hsl(167 3% 80%)
  input: '#cacecd', // web --input hsl(167 3% 80%)
  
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
  background: '#252827', // web --background hsl(167 4% 15%)
  foreground: '#fafafa', // web --foreground hsl(0 0% 98%)
  
  // Card Colors - Matching frontend CSS variables
  card: '#363a39', // web --card hsl(167 4% 22%)
  cardForeground: '#fafafa', // web --card-foreground
  
  // Muted Colors - Matching frontend CSS variables
  muted: '#2c302f', // web --muted hsl(167 4% 18%)
  mutedForeground: '#b3b3b3', // web --muted-foreground hsl(0 0% 70%)
  
  // Border Colors - Matching frontend CSS variables
  border: '#626a68', // web --border hsl(167 4% 40%)
  input: '#626a68', // web --input hsl(167 4% 40%)
  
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