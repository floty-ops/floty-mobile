# 📱 Android Permissions for Firebase Push Notifications

## ✅ Permissions Added to AndroidManifest.xml

### **Network Permissions**
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
```
- **Purpose**: Required for Firebase Cloud Messaging to communicate with Google servers
- **When needed**: Always required for FCM

### **Firebase Cloud Messaging Permissions**
```xml
<uses-permission android:name="android.permission.WAKE_LOCK" />
<uses-permission android:name="android.permission.VIBRATE" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
```
- **WAKE_LOCK**: Allows FCM to wake device for notifications
- **VIBRATE**: Enables vibration for notifications
- **RECEIVE_BOOT_COMPLETED**: Allows FCM to restart after device reboot

### **Notification Permissions (Android 13+)**
```xml
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
```
- **Purpose**: Required for Android 13+ (API 33+) to show notifications
- **When needed**: Runtime permission request required

### **Foreground Service Permissions**
```xml
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />
```
- **Purpose**: Allows app to run foreground services for notification handling
- **When needed**: For background notification processing

## 🔍 Permission Categories

### **Automatic Permissions**
These are granted automatically when app is installed:
- `INTERNET`
- `ACCESS_NETWORK_STATE`
- `WAKE_LOCK`
- `VIBRATE`
- `RECEIVE_BOOT_COMPLETED`
- `FOREGROUND_SERVICE`
- `FOREGROUND_SERVICE_DATA_SYNC`

### **Runtime Permissions**
These require user approval:
- `POST_NOTIFICATIONS` (Android 13+)
- `ACCESS_FINE_LOCATION`
- `ACCESS_COARSE_LOCATION`

## 📋 Permission Flow

### **Android 12 and Below**
1. App installs → All permissions granted automatically
2. FCM works immediately
3. No runtime permission request needed

### **Android 13+ (API 33+)**
1. App installs → Basic permissions granted
2. `POST_NOTIFICATIONS` requires runtime request
3. User must approve to receive notifications
4. FCM token generation depends on permission

## 🎯 Testing Permissions

### **Check Permission Status**
```bash
# Check if POST_NOTIFICATIONS is granted
adb shell dumpsys package com.floty | grep -A 5 "runtime permissions"
```

### **Grant Permission (Testing)**
```bash
# Grant POST_NOTIFICATIONS permission
adb shell pm grant com.floty android.permission.POST_NOTIFICATIONS
```

### **Revoke Permission (Testing)**
```bash
# Revoke POST_NOTIFICATIONS permission
adb shell pm revoke com.floty android.permission.POST_NOTIFICATIONS
```

## 🚨 Troubleshooting

### **Notifications Not Working**
1. **Check permission status:**
   ```bash
   adb shell dumpsys package com.floty | grep POST_NOTIFICATIONS
   ```

2. **Grant permission manually:**
   ```bash
   adb shell pm grant com.floty android.permission.POST_NOTIFICATIONS
   ```

3. **Check app settings:**
   - Settings → Apps → Floty → Notifications
   - Ensure notifications are enabled

### **FCM Token Not Generated**
1. **Check network permissions:**
   - Ensure `INTERNET` and `ACCESS_NETWORK_STATE` are granted
   - Check device internet connection

2. **Check notification permissions:**
   - Android 13+: Ensure `POST_NOTIFICATIONS` is granted
   - Use app's permission request UI

## ✅ Success Indicators

### **All Permissions Granted**
- ✅ App can request notification permissions
- ✅ FCM token is generated successfully
- ✅ Notifications appear on device
- ✅ Background notifications work

### **Ready for Production**
- ✅ All required permissions in manifest
- ✅ Runtime permission handling implemented
- ✅ User-friendly permission request UI
- ✅ Graceful fallback for denied permissions

## 📱 Platform-Specific Notes

### **Android 13+ (API 33+)**
- `POST_NOTIFICATIONS` permission is mandatory
- User must explicitly grant permission
- App cannot show notifications without this permission

### **Android 12 and Below**
- No `POST_NOTIFICATIONS` permission required
- Notifications work automatically
- All FCM permissions granted at install

---

**Status**: ✅ All required permissions added to manifest
