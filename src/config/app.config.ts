import { Platform } from 'react-native';
import Constants from 'expo-constants';

const expoExtra = Constants.expoConfig?.extra;
const EXPO_PUBLIC_API_URL =
  process.env.EXPO_PUBLIC_API_URL || expoExtra?.apiUrl;
const EXPO_PUBLIC_SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL || expoExtra?.socketUrl;
const EXPO_PUBLIC_MAPBOX_TOKEN =
  process.env.EXPO_PUBLIC_MAPBOX_TOKEN || expoExtra?.mapboxToken;
const EXPO_PUBLIC_ENV =
  process.env.EXPO_PUBLIC_ENV || expoExtra?.environment;

// Debug mode to help troubleshoot environment loading
const DEBUG_ENV = true;

// Expo automatically loads EXPO_PUBLIC_* values from the project's .env file.
if (DEBUG_ENV) {
  console.log('🔧 Environment Variables Debug:', {
    EXPO_PUBLIC_API_URL,
    EXPO_PUBLIC_SOCKET_URL,
    EXPO_PUBLIC_MAPBOX_TOKEN: EXPO_PUBLIC_MAPBOX_TOKEN ? '***' + EXPO_PUBLIC_MAPBOX_TOKEN.slice(-4) : 'undefined',
    EXPO_PUBLIC_ENV,
    timestamp: new Date().toISOString(),
  });
}

// Validate environment variables
const validateEnv = () => {
  const issues = [];
  
  if (!EXPO_PUBLIC_API_URL) {
    issues.push('EXPO_PUBLIC_API_URL is undefined');
  }
  
  if (!EXPO_PUBLIC_SOCKET_URL) {
    issues.push('EXPO_PUBLIC_SOCKET_URL is undefined');
  }
  
  if (!EXPO_PUBLIC_MAPBOX_TOKEN) {
    issues.push('EXPO_PUBLIC_MAPBOX_TOKEN is undefined');
  }
  
  if (issues.length > 0) {
    console.warn('⚠️ Environment variable issues detected:', issues);
  } else {
    console.log('✅ All environment variables loaded successfully');
  }
  
  return issues.length === 0;
};

// Validate on load
validateEnv();

const ENV = {
  API_URL: EXPO_PUBLIC_API_URL || 'http://localhost:3006',
  SOCKET_URL: EXPO_PUBLIC_SOCKET_URL || 'http://localhost:3006',
  MAPBOX_TOKEN: EXPO_PUBLIC_MAPBOX_TOKEN || '',
  ENVIRONMENT: EXPO_PUBLIC_ENV || 'development',
};

// Platform-specific localhost URLs
const getLocalhostUrl = (port: number = 3006): string => {
  if (Platform.OS === 'android') {
    // Android emulator uses 10.0.2.2 to access host machine's localhost
    return `http://10.0.2.2:${port}`;
  } else if (Platform.OS === 'ios') {
    // iOS simulator can use localhost
    return `http://localhost:${port}`;
  } else {
    // Web or other platforms
    return `http://localhost:${port}`;
  }
};

export const appConfig = {
  // API Configuration
  api: {
    baseUrl: `${ENV.API_URL || getLocalhostUrl(3006)}`,
    timeout: 30000,
    retries: 3,
  },
  
  // Socket Configuration
  socket: {
    url: ENV.SOCKET_URL || getLocalhostUrl(3006),
    namespace: '/socket',
    timeout: 20000,
    reconnectAttempts: 5,
  },
  
  // Mapbox Configuration
  mapbox: {
    token: ENV.MAPBOX_TOKEN || '',
    styleUrl: 'mapbox://styles/mapbox/streets-v11',
  },
  
  // Environment
  environment: ENV.ENVIRONMENT || 'development',
  isDevelopment: (ENV.ENVIRONMENT || 'development') === 'development',
  isProduction: (ENV.ENVIRONMENT || 'development') === 'production',
  
  // Platform
  platform: Platform.OS,
  isAndroid: Platform.OS === 'android',
  isIOS: Platform.OS === 'ios',
  isWeb: Platform.OS === 'web',
  
  // Debug Configuration
  debug: {
    enabled: __DEV__,
    logLevel: __DEV__ ? 'debug' : 'error',
  },
};

// Helper function to get the correct API URL for current platform
export const getApiUrl = (): string => {
  if (appConfig.isDevelopment) {
    return appConfig.api.baseUrl;
  }
  return appConfig.api.baseUrl; // Production URL
};

// Helper function to get the correct Socket URL for current platform
export const getSocketUrl = (): string => {
  if (appConfig.isDevelopment) {
    return appConfig.socket.url;
  }
  return appConfig.socket.url; // Production URL
};

// Log configuration for debugging
if (appConfig.debug.enabled) {
  console.log('🔧 App Configuration:', {
    apiUrl: appConfig.api.baseUrl,
    socketUrl: appConfig.socket.url,
    environment: appConfig.environment,
    platform: appConfig.platform,
    isDevelopment: appConfig.isDevelopment,
  });
}

export default appConfig;
