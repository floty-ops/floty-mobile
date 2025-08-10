#!/bin/bash

echo "🔍 Looking for FCM token in console logs..."
echo ""

# Method 1: Check if app is running and look for FCM token
echo "📱 Method 1: Check running app logs"
adb logcat -s "ReactNativeJS" | grep -E "(FCM Token|🔔 FCM Token)" | head -5

echo ""
echo "📱 Method 2: Check Metro bundler logs"
echo "Look for lines containing '🔔 FCM Token:' in your terminal"

echo ""
echo "📱 Method 3: Check the app directly"
echo "1. Open the Floty app"
echo "2. Go to Notifications tab"
echo "3. Look for the FCM Token section"
echo "4. Copy the token displayed there"

echo ""
echo "📱 Method 4: Use React Native Debugger"
echo "1. Open React Native Debugger"
echo "2. Check Console tab"
echo "3. Look for '🔔 FCM Token:' messages"

echo ""
echo "💡 Tip: The FCM token looks like:"
echo "fMEP0vJqS0:APA91bH... (long string with colons and letters)"
