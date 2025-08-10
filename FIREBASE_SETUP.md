# Firebase Push Notifications Setup Guide

This guide will help you set up Firebase push notifications for your Floty Mobile app.

## Prerequisites

- Firebase project created
- React Native 0.73.6 project
- Android Studio (for Android setup)
- Xcode (for iOS setup)

## Step 1: Firebase Project Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select existing project
3. Enable Cloud Messaging (FCM) in the project settings

## Step 2: Android Configuration

### 2.1 Add Android App to Firebase

1. In Firebase Console, go to Project Settings
2. Add Android app with package name: `com.flotymobile`
3. Download `google-services.json` file
4. Replace the placeholder file in `android/app/google-services.json`

### 2.2 Update google-services.json

Replace the placeholder values in `android/app/google-services.json`:

```json
{
  "project_info": {
    "project_number": "YOUR_ACTUAL_PROJECT_NUMBER",
    "project_id": "your-actual-project-id",
    "storage_bucket": "your-project-id.appspot.com"
  },
  "client": [
    {
      "client_info": {
        "mobilesdk_app_id": "1:YOUR_PROJECT_NUMBER:android:YOUR_APP_ID",
        "android_client_info": {
          "package_name": "com.flotymobile"
        }
      },
      "oauth_client": [
        {
          "client_id": "YOUR_ACTUAL_CLIENT_ID.apps.googleusercontent.com",
          "client_type": 3
        }
      ],
      "api_key": [
        {
          "current_key": "YOUR_ACTUAL_API_KEY"
        }
      ],
      "services": {
        "appinvite_service": {
          "other_platform_oauth_client": [
            {
              "client_id": "YOUR_ACTUAL_CLIENT_ID.apps.googleusercontent.com",
              "client_type": 3
            }
          ]
        }
      }
    }
  ],
  "configuration_version": "1"
}
```

### 2.3 Install Dependencies

The Firebase dependencies are already installed. Run:

```bash
cd android && ./gradlew clean
```

## Step 3: iOS Configuration

### 3.1 Add iOS App to Firebase

1. In Firebase Console, go to Project Settings
2. Add iOS app with bundle ID: `com.flotymobile`
3. Download `GoogleService-Info.plist` file
4. Replace the placeholder file in `ios/FlotyMobile/GoogleService-Info.plist`

### 3.2 Update GoogleService-Info.plist

Replace the placeholder values in `ios/FlotyMobile/GoogleService-Info.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CLIENT_ID</key>
	<string>YOUR_ACTUAL_CLIENT_ID.apps.googleusercontent.com</string>
	<key>REVERSED_CLIENT_ID</key>
	<string>com.googleusercontent.apps.YOUR_ACTUAL_REVERSED_CLIENT_ID</string>
	<key>API_KEY</key>
	<string>YOUR_ACTUAL_API_KEY</string>
	<key>GCM_SENDER_ID</key>
	<string>YOUR_ACTUAL_PROJECT_NUMBER</string>
	<key>PLIST_VERSION</key>
	<string>1</string>
	<key>BUNDLE_ID</key>
	<string>com.flotymobile</string>
	<key>PROJECT_ID</key>
	<string>YOUR_ACTUAL_PROJECT_ID</string>
	<key>STORAGE_BUCKET</key>
	<string>YOUR_ACTUAL_PROJECT_ID.appspot.com</string>
	<key>IS_ADS_ENABLED</key>
	<false></false>
	<key>IS_ANALYTICS_ENABLED</key>
	<false></false>
	<key>IS_APPINVITE_ENABLED</key>
	<true></true>
	<key>IS_GCM_ENABLED</key>
	<true></true>
	<key>IS_SIGNIN_ENABLED</key>
	<true></true>
	<key>GOOGLE_APP_ID</key>
	<string>1:YOUR_ACTUAL_PROJECT_NUMBER:ios:YOUR_ACTUAL_APP_ID</string>
</dict>
</plist>
```

### 3.3 Install iOS Dependencies

```bash
cd ios && pod install
```

## Step 4: Testing Push Notifications

### 4.1 Using Firebase Console

1. Go to Firebase Console > Cloud Messaging
2. Create a new notification
3. Send to specific device using FCM token
4. Or send to topic (if implemented)

### 4.2 Using cURL

```bash
curl -X POST -H "Authorization: key=YOUR_SERVER_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "to": "DEVICE_FCM_TOKEN",
       "notification": {
         "title": "Floty Alert",
         "body": "Vehicle ABC-123 has exceeded speed limit"
       },
       "data": {
         "type": "vehicle_alert",
         "vehicleId": "123",
         "eventId": "456"
       }
     }' \
     https://fcm.googleapis.com/fcm/send
```

## Step 5: Notification Types

The app handles these notification types:

- `vehicle_alert` - Vehicle alerts and violations
- `route_update` - Route playback updates
- `maintenance_reminder` - Maintenance reminders
- `driver_message` - Driver messages

## Step 6: Usage in Components

### 6.1 Using Notification Context

```typescript
import { useNotifications } from '../contexts/NotificationContext';

const MyComponent = () => {
  const { fcmToken, permissionGranted, requestPermission } = useNotifications();
  
  // Request permission
  const handleEnableNotifications = async () => {
    await requestPermission();
  };
  
  return (
    <TouchableOpacity onPress={handleEnableNotifications}>
      <Text>Enable Notifications</Text>
    </TouchableOpacity>
  );
};
```

### 6.2 Using Notification Settings Component

```typescript
import NotificationSettings from '../components/NotificationSettings';

const SettingsScreen = () => {
  return (
    <View>
      <NotificationSettings />
    </View>
  );
};
```

## Step 7: Backend Integration

### 7.1 Send Notification from Backend

```typescript
// Example backend code (Node.js)
const admin = require('firebase-admin');

const sendNotification = async (fcmToken: string, notification: any) => {
  const message = {
    token: fcmToken,
    notification: {
      title: notification.title,
      body: notification.body,
    },
    data: notification.data,
  };

  try {
    const response = await admin.messaging().send(message);
    console.log('Successfully sent message:', response);
  } catch (error) {
    console.log('Error sending message:', error);
  }
};
```

### 7.2 Store FCM Token

When user logs in, send FCM token to backend:

```typescript
// In your auth service
const sendFCMTokenToBackend = async (fcmToken: string) => {
  try {
    await api.post('/users/fcm-token', { fcmToken });
  } catch (error) {
    console.error('Failed to send FCM token to backend:', error);
  }
};
```

## Troubleshooting

### Common Issues

1. **"No Firebase App '[DEFAULT]' has been created"**
   - Ensure Firebase is properly initialized in iOS AppDelegate
   - Check that GoogleService-Info.plist is in the correct location

2. **"Failed to get FCM token"**
   - Check internet connection
   - Verify Firebase project configuration
   - Ensure app has notification permissions

3. **Notifications not showing on Android**
   - Check if app is in background/foreground
   - Verify notification channel setup
   - Check device notification settings

4. **iOS notifications not working**
   - Verify APNs certificate in Firebase Console
   - Check bundle ID matches Firebase configuration
   - Ensure proper provisioning profile

### Debug Commands

```bash
# Clean and rebuild Android
cd android && ./gradlew clean && cd .. && npx react-native run-android

# Clean and rebuild iOS
cd ios && pod install && cd .. && npx react-native run-ios

# Check logs
npx react-native log-android
npx react-native log-ios
```

## Security Notes

1. Never commit real Firebase configuration files to version control
2. Use environment variables for sensitive data
3. Implement proper token validation on backend
4. Use Firebase App Check for additional security

## Next Steps

1. Implement notification topics for different user roles
2. Add notification history and management
3. Implement notification preferences
4. Add rich notifications with images and actions
5. Implement notification analytics and tracking
