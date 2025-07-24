# 🧪 Debugging Test Guide

## 🚀 **Step 1: Start Metro (Already Done)**
Metro is running with Flipper disabled.

## 📱 **Step 2: Run Your App**
```bash
npx react-native run-android
# or
npx react-native run-ios
```

## 🔧 **Step 3: Test Debugging**
1. **Open Dev Menu**:
   - **iOS**: Shake device or press `Cmd+D`
   - **Android**: Shake device or press `Cmd+M`

2. **Select "Debug"** - This should open Chrome DevTools

3. **What You Should See**:
   - ✅ No Flipper warnings
   - ✅ Chrome DevTools opens
   - ✅ Console logs visible
   - ✅ Network tab working

## 🎯 **Step 4: Test Login**
1. Use demo credentials:
   - Email: `demo@floty.ai`
   - Password: `12345678`

2. Check console logs for:
   - `🔧 Flipper disabled, using Chrome DevTools for debugging`
   - `🔍 Starting login process...`
   - `🏥 Testing API health...`
   - API request/response logs

## 🚨 **If You Still See Flipper Warnings**
1. **Restart Metro**: `./start-debug.sh`
2. **Clear cache**: `npx react-native start --reset-cache`
3. **Restart app**: `npx react-native run-android`

## 🎉 **Success Indicators**
- ✅ No "Attempting to debug JS in Flipper" warnings
- ✅ Chrome DevTools opens when selecting "Debug"
- ✅ Console logs show debugging is working
- ✅ Login API calls work properly 