# 🔥 Firebase Setup Guide for Floty Mobile App

## 🚨 Current Issue
The app is showing: `Please set a valid API key. A Firebase API key is required`

This means the Firebase configuration files contain placeholder values instead of real Firebase credentials.

## 📋 Step-by-Step Setup

### **Step 1: Create Firebase Project**

1. **Go to [Firebase Console](https://console.firebase.google.com/)**
2. **Click "Create a project"**
3. **Enter project name**: `floty-mobile-app`
4. **Enable Google Analytics** (optional)
5. **Click "Create project"**

### **Step 2: Add Android App**

1. **In Firebase Console, click "Add app"**
2. **Select Android icon**
3. **Enter package name**: `com.floty`
4. **Enter app nickname**: `Floty`
5. **Click "Register app"**
6. **Download `google-services.json`**
7. **Replace the file in**: `android/app/google-services.json`

### **Step 3: Add iOS App**

1. **In Firebase Console, click "Add app"**
2. **Select iOS icon**
3. **Enter bundle ID**: `com.floty`
4. **Enter app nickname**: `Floty`
5. **Click "Register app"**
6. **Download `GoogleService-Info.plist`**
7. **Replace the file in**: `ios/FlotyMobile/GoogleService-Info.plist`

### **Step 4: Enable Cloud Messaging**

1. **In Firebase Console, go to "Project settings"**
2. **Click "Cloud Messaging" tab**
3. **Enable Cloud Messaging**
4. **Note the Server Key** (you'll need this for testing)

## 🔧 Configuration File Examples

### **Android (google-services.json)**
```json
{
  "project_info": {
    "project_number": "123456789012",
    "project_id": "floty-mobile-app",
    "storage_bucket": "floty-mobile-app.appspot.com"
  },
  "client": [
    {
      "client_info": {
        "mobilesdk_app_id": "1:123456789012:android:abc123def456",
        "android_client_info": {
          "package_name": "com.floty"
        }
      },
      "oauth_client": [
        {
          "client_id": "123456789012-abcdefghijklmnop.apps.googleusercontent.com",
          "client_type": 3
        }
      ],
      "api_key": [
        {
          "current_key": "AIzaSyC_YourActualApiKeyHere_123456789"
        }
      ],
      "services": {
        "appinvite_service": {
          "other_platform_oauth_client": [
            {
              "client_id": "123456789012-abcdefghijklmnop.apps.googleusercontent.com",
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

### **iOS (GoogleService-Info.plist)**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CLIENT_ID</key>
	<string>123456789012-abcdefghijklmnop.apps.googleusercontent.com</string>
	<key>REVERSED_CLIENT_ID</key>
	<string>com.googleusercontent.apps.123456789012-abcdefghijklmnop</string>
	<key>API_KEY</key>
	<string>AIzaSyC_YourActualApiKeyHere_123456789</string>
	<key>GCM_SENDER_ID</key>
	<string>123456789012</string>
	<key>PLIST_VERSION</key>
	<string>1</string>
	<key>BUNDLE_ID</key>
	<string>com.floty</string>
	<key>PROJECT_ID</key>
	<string>floty-mobile-app</string>
	<key>STORAGE_BUCKET</key>
	<string>floty-mobile-app.appspot.com</string>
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
	<string>1:123456789012:ios:abc123def456</string>
</dict>
</plist>
```

## 🧪 Testing After Setup

### **Step 1: Rebuild the App**
```bash
# Clean and rebuild
cd android && ./gradlew clean
cd .. && npm run android
```

### **Step 2: Check FCM Token**
```bash
# Monitor logs for FCM token
adb logcat -s "ReactNativeJS" | grep -E "(FCM TOKEN|🔔)" --color=always
```

### **Step 3: Test Push Notification**
1. **Get FCM token from logs**
2. **Go to Firebase Console → Cloud Messaging**
3. **Send test message** with the FCM token

## 🚨 Important Notes

- **Never commit real API keys** to version control
- **Use environment variables** for production
- **Keep configuration files secure**
- **Test on real devices** for best results

## ✅ Success Indicators

- ✅ No more "Please set a valid API key" error
- ✅ FCM token generated successfully
- ✅ Push notifications work
- ✅ Permission request works automatically

---

**Status**: ⏳ Waiting for real Firebase configuration files
