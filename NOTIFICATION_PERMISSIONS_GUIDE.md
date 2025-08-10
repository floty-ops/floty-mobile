# 🔔 Notification Permissions Guide

## 📱 Permission States

### **1. NOT_DETERMINED**
- **Status**: User hasn't been asked for permission yet
- **Action**: App should request permission
- **Result**: User will see permission dialog

### **2. AUTHORIZED**
- **Status**: User granted full notification permission
- **Action**: App can send all types of notifications
- **Result**: FCM token will be generated

### **3. DENIED**
- **Status**: User denied notification permission
- **Action**: App cannot send notifications
- **Result**: FCM token will be null

### **4. PROVISIONAL** (iOS only)
- **Status**: User granted limited notification permission
- **Action**: App can send quiet notifications
- **Result**: FCM token will be generated

## 🔧 How Permissions Work in Floty

### **Automatic Permission Request**
1. App starts → NotificationProvider initializes
2. Checks current permission status
3. If `NOT_DETERMINED` → Requests permission automatically
4. If `DENIED` → Shows permission request UI
5. If `AUTHORIZED` → Gets FCM token

### **Manual Permission Request**
- User can tap "Request Permission" button
- Shows system permission dialog
- Updates permission status in real-time

## 📋 Permission Flow

```
App Start
    ↓
Check Permission Status
    ↓
┌─────────────────┐
│ NOT_DETERMINED  │ → Request Permission → Show Dialog
└─────────────────┘
    ↓
┌─────────────────┐
│ AUTHORIZED      │ → Get FCM Token → Ready for Notifications
└─────────────────┘
    ↓
┌─────────────────┐
│ DENIED          │ → Show Permission UI → Manual Request
└─────────────────┘
```

## 🎯 Testing Permissions

### **1. Check Console Logs**
Look for these log messages:
```
🔔 Requesting notification permissions...
🔔 Notification permission result: { status: 1, granted: true, statusText: 'AUTHORIZED - Full notifications enabled' }
🔔 Current permission status: true
🔔 Getting FCM token...
```

### **2. Check App UI**
- Go to **Notifications** tab
- Look for **Notification Permission Handler** section
- Status should show "Notifications Enabled" with green checkmark

### **3. Check FCM Token**
- If permission granted → FCM token will be displayed
- If permission denied → "FCM Token Not Available"

## 🚨 Troubleshooting

### **Permission Denied**
1. **Check device settings:**
   - iOS: Settings → Floty → Notifications
   - Android: Settings → Apps → Floty → Notifications

2. **Reset permission:**
   - iOS: Delete app → Reinstall
   - Android: Clear app data → Reinstall

3. **Manual request:**
   - Tap "Request Permission" in app
   - Tap "Open Settings" to go to device settings

### **FCM Token Not Generated**
1. **Check permission status:**
   ```javascript
   console.log('Permission granted:', permissionGranted);
   ```

2. **Check Firebase config:**
   - Ensure `google-services.json` is real (not placeholder)
   - Verify package name matches: `com.floty`

3. **Check network:**
   - FCM token requires internet connection
   - Check if device can reach Firebase servers

## 📱 Platform Differences

### **iOS**
- Permission dialog appears automatically
- Can be denied permanently
- Requires manual settings change if denied
- Supports provisional permissions

### **Android**
- Permission dialog appears automatically
- Can be denied but easily re-requested
- Settings accessible from app
- No provisional permissions

## 🔍 Debug Commands

### **Check Permission Status**
```bash
# Monitor permission logs
adb logcat -s "ReactNativeJS" | grep -E "(permission|🔔)" --color=always
```

### **Check FCM Token**
```bash
# Monitor FCM token generation
adb logcat -s "ReactNativeJS" | grep -E "(FCM TOKEN|🔔)" --color=always
```

### **Reset Permissions (Android)**
```bash
# Reset notification permissions
adb shell pm reset-permissions com.floty
```

## ✅ Success Indicators

### **Permission Granted**
- ✅ Console shows: `AUTHORIZED - Full notifications enabled`
- ✅ App UI shows: "Notifications Enabled" (green)
- ✅ FCM token is generated and displayed
- ✅ Ready to receive push notifications

### **Ready for Testing**
- ✅ Permission status: `AUTHORIZED`
- ✅ FCM token: Available and copied
- ✅ Firebase config: Real configuration files
- ✅ App running: Connected to Firebase

## 🎯 Next Steps

1. **Get real Firebase config** (replace placeholders)
2. **Test permission flow** in app
3. **Copy FCM token** from console or UI
4. **Send test notification** from Firebase Console
5. **Verify notification** appears on device

---

**Status**: ✅ Ready for permission testing
