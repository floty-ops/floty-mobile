#!/bin/bash

echo "🔍 Monitoring FCM Token on Android Emulator..."
echo "📱 Make sure the Floty app is open and navigate to Notifications tab"
echo "⏳ Waiting for FCM token logs..."
echo ""

# Monitor for FCM token related logs
adb logcat -s "ReactNativeJS" | grep -E "(FCM TOKEN|🔔|🎯|📱|🚀)" --color=always
