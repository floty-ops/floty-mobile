#!/bin/bash

# Test Push Notification Script
# Replace YOUR_SERVER_KEY and YOUR_FCM_TOKEN with real values

SERVER_KEY="YOUR_SERVER_KEY"
FCM_TOKEN="YOUR_FCM_TOKEN"

echo "🚀 Sending test notification..."

curl -X POST -H "Authorization: key=$SERVER_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "to": "'$FCM_TOKEN'",
       "notification": {
         "title": "Floty Alert",
         "body": "Test notification from cURL",
         "sound": "default"
       },
       "data": {
         "type": "test_notification",
         "vehicleId": "123",
         "timestamp": "'$(date +%s)'"
       },
       "priority": "high"
     }' \
     https://fcm.googleapis.com/fcm/send

echo ""
echo "✅ Notification sent! Check your device."
