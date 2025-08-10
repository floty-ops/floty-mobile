#!/bin/bash

echo "🔔 Monitoring Automatic Notification Permission Request..."
echo "📱 The app will automatically request permission when you land on the home page"
echo "⏳ Waiting for permission request logs..."
echo ""

# Monitor for permission request logs
adb logcat -s "ReactNativeJS" | grep -E "(🔔|HomeScreen|permission|FCM)" --color=always
