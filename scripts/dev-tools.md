# React Native Dev Tools Guide

## 🎯 How to Open Dev Tools

### **Method 1: Using Device/Simulator**
1. **Shake your device** or press **Cmd+D** (iOS Simulator) / **Cmd+M** (Android Emulator)
2. Select **"Debug"** from the menu
3. This will open Chrome DevTools in your browser

### **Method 2: Using React Native Debugger (Recommended)**
1. Install React Native Debugger: `brew install --cask react-native-debugger`
2. Open React Native Debugger
3. Press **Cmd+D** (iOS) or **Cmd+M** (Android) and select "Debug"

### **Method 3: Using Chrome DevTools**
1. Open Chrome
2. Go to `chrome://inspect`
3. Click on your React Native app
4. Click "inspect" to open DevTools

## 🔧 Troubleshooting

### **If Dev Tools Don't Open:**
1. Make sure Metro bundler is running: `npx react-native start`
2. Restart your app: `npx react-native run-android` or `npx react-native run-ios`
3. Clear cache: `npx react-native start --reset-cache`

### **If You See Flipper Warnings:**
- These are now disabled and should not appear
- If they still appear, restart Metro with cache reset

## 📱 Testing Your App

1. **Start Metro**: `npx react-native start`
2. **Run on Android**: `npx react-native run-android`
3. **Run on iOS**: `npx react-native run-ios`
4. **Open Dev Tools**: Shake device or press Cmd+D/Cmd+M

## 🎉 Success Indicators

- ✅ No Flipper warnings
- ✅ Dev tools open in browser
- ✅ Console logs visible
- ✅ API calls working
- ✅ Login functionality working 