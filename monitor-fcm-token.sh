#!/bin/bash

echo "🔍 Monitoring for FCM Token..."
echo "Press Ctrl+C to stop monitoring"
echo ""

# Monitor React Native logs for FCM token
adb logcat -s "ReactNativeJS" | grep -E "(FCM TOKEN|🔔|🎯|📱)" --color=always
