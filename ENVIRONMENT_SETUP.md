# Environment Setup Guide - FlotyMobile

## Problem
Environment variables aren't working properly in React Native. This guide shows you how to fix this.

## Solutions

### Option 1: Use app.config.js (Recommended)

The `app.config.js` file we created handles environment variables properly:

```javascript
// app.config.js
export default {
  expo: {
    extra: {
      apiUrl: process.env.EXPO_PUBLIC_API_URL || "http://localhost:3006",
      socketUrl: process.env.EXPO_PUBLIC_SOCKET_URL || "http://localhost:3006",
      mapboxToken: process.env.EXPO_PUBLIC_MAPBOX_TOKEN || "",
      environment: process.env.EXPO_PUBLIC_ENV || "development",
    },
  }
};
```

### Option 2: Set Environment Variables

#### For Development:

**macOS/Linux:**
```bash
export EXPO_PUBLIC_API_URL="http://localhost:3006"
export EXPO_PUBLIC_SOCKET_URL="http://localhost:3006"
export EXPO_PUBLIC_MAPBOX_TOKEN="your_mapbox_token"
export EXPO_PUBLIC_ENV="development"
```

**Windows:**
```cmd
set EXPO_PUBLIC_API_URL=http://localhost:3006
set EXPO_PUBLIC_SOCKET_URL=http://localhost:3006
set EXPO_PUBLIC_MAPBOX_TOKEN=your_mapbox_token
set EXPO_PUBLIC_ENV=development
```

#### For Android Emulator:
```bash
export EXPO_PUBLIC_API_URL="http://10.0.2.2:3006"
export EXPO_PUBLIC_SOCKET_URL="http://10.0.2.2:3006"
```

#### For iOS Simulator:
```bash
export EXPO_PUBLIC_API_URL="http://localhost:3006"
export EXPO_PUBLIC_SOCKET_URL="http://localhost:3006"
```

### Option 3: Use react-native-dotenv

1. Install the package:
```bash
npm install react-native-dotenv
```

2. Create a `.env` file:
```env
EXPO_PUBLIC_API_URL=http://localhost:3006
EXPO_PUBLIC_SOCKET_URL=http://localhost:3006
EXPO_PUBLIC_MAPBOX_TOKEN=your_mapbox_token
EXPO_PUBLIC_ENV=development
```

3. Update `babel.config.js`:
```javascript
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    ['module:react-native-dotenv', {
      moduleName: '@env',
      path: '.env',
      blacklist: null,
      whitelist: null,
      safe: false,
      allowUndefined: true,
    }],
  ],
};
```

4. Import in your code:
```javascript
import { EXPO_PUBLIC_API_URL } from '@env';
```

## Platform-Specific URLs

### Android Emulator
- **API URL**: `http://10.0.2.2:3006`
- **Socket URL**: `http://10.0.2.2:3006`

### iOS Simulator
- **API URL**: `http://localhost:3006`
- **Socket URL**: `http://localhost:3006`

### Physical Device
- **API URL**: `http://YOUR_COMPUTER_IP:3006`
- **Socket URL**: `http://YOUR_COMPUTER_IP:3006`

To find your computer's IP:
```bash
# macOS/Linux
ifconfig | grep "inet " | grep -v 127.0.0.1

# Windows
ipconfig | findstr "IPv4"
```

## Testing the Configuration

1. **Check the logs** when the app starts:
```
🔧 App Configuration: {
  apiUrl: "http://localhost:3006",
  socketUrl: "http://localhost:3006",
  environment: "development",
  platform: "ios",
  isDevelopment: true
}
```

2. **Test API connection**:
```javascript
// In your app
const isHealthy = await apiService.healthCheck();
console.log('API Health:', isHealthy);
```

3. **Test socket connection**:
```javascript
// In your app
const status = socketService.getConnectionStatus();
console.log('Socket Status:', status);
```

## Troubleshooting

### Issue: Still getting network errors
**Solution**: Make sure your backend server is running:
```bash
cd /path/to/your/backend
npm run start:dev
```

### Issue: Environment variables not loading
**Solution**: Restart your development server:
```bash
# Stop the current server (Ctrl+C)
# Then restart
npm start
```

### Issue: Android emulator can't connect
**Solution**: Use `10.0.2.2` instead of `localhost`:
```bash
export EXPO_PUBLIC_API_URL="http://10.0.2.2:3006"
```

### Issue: iOS simulator can't connect
**Solution**: Make sure you're using `localhost`:
```bash
export EXPO_PUBLIC_API_URL="http://localhost:3006"
```

## Current Configuration

The app now uses the `app.config.ts` file which automatically:
- Detects the platform (iOS/Android)
- Uses the correct localhost URL
- Falls back to environment variables
- Provides debugging information

This should resolve the environment variable issues you were experiencing.