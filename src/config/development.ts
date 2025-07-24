// Development configuration
export const developmentConfig = {
  // Disable only Flipper, keep other debugging

  enableDebugger: true,
  
  // API configuration
  api: {
    baseURL: 'https://api.floty.ai/api/v1', // Android emulator
    timeout: 10000,
  },
  
  // Logging configuration
  logging: {
    enableConsoleLogs: true,
    enableNetworkLogs: true,
  },
  
  // Debugging configuration
  debugging: {
    enableReactDevTools: true,
    enableChromeDebugger: true,
    enableRemoteDebugging: true,
  },
}; 