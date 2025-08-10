import messaging from '@react-native-firebase/messaging';
import { Platform, Alert } from 'react-native';

export interface NotificationData {
  title: string;
  body: string;
  data?: Record<string, string>;
  type?: string;
  vehicleId?: string;
  eventId?: string;
}

export interface NotificationPermission {
  granted: boolean;
  status: 'authorized' | 'denied' | 'not-determined' | 'provisional';
}

class FirebaseService {
  private fcmToken: string | null = null;
  private notificationListeners: Array<() => void> = [];

  /**
   * Request notification permissions
   */
  async requestPermission(): Promise<NotificationPermission> {
    try {
      console.log('🔔 Requesting notification permissions...');
      
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      console.log('🔔 Notification permission result:', {
        status: authStatus,
        granted: enabled,
        statusText: this.getPermissionStatusText(authStatus)
      });
      
      return {
        granted: enabled,
        status: authStatus as any
      };
    } catch (error) {
      console.error('❌ Error requesting notification permission:', error);
      return {
        granted: false,
        status: 'denied'
      };
    }
  }

  /**
   * Get permission status text
   */
  private getPermissionStatusText(status: any): string {
    switch (status) {
      case messaging.AuthorizationStatus.AUTHORIZED:
        return 'AUTHORIZED - Full notifications enabled';
      case messaging.AuthorizationStatus.DENIED:
        return 'DENIED - Notifications blocked';
      case messaging.AuthorizationStatus.NOT_DETERMINED:
        return 'NOT_DETERMINED - User not asked yet';
      case messaging.AuthorizationStatus.PROVISIONAL:
        return 'PROVISIONAL - Limited notifications (iOS)';
      default:
        return 'UNKNOWN';
    }
  }

  /**
   * Get FCM token for the device
   */
  async getFCMToken(): Promise<string | null> {
    try {
      if (this.fcmToken) {
        console.log('🔔 Using cached FCM Token:', this.fcmToken);
        return this.fcmToken;
      }

      // Check if we have permission first
      const hasPermission = await messaging().hasPermission();
      console.log('🔔 Current permission status:', hasPermission);

      if (!hasPermission) {
        console.log('⚠️ No notification permission - requesting...');
        const permission = await this.requestPermission();
        if (!permission.granted) {
          console.log('❌ Permission denied - cannot get FCM token');
          return null;
        }
      }

      console.log('🔔 Getting FCM token...');
      const token = await messaging().getToken();
      this.fcmToken = token;
      
      // Log the token prominently
      console.log('='.repeat(60));
      console.log('🔔 FCM TOKEN FOR TESTING 🔔');
      console.log('='.repeat(60));
      console.log(token);
      console.log('='.repeat(60));
      console.log('📋 Copy this token to test push notifications');
      console.log('='.repeat(60));
      
      return token;
    } catch (error) {
      console.error('❌ Error getting FCM token:', error);
      return null;
    }
  }

  /**
   * Refresh FCM token
   */
  async refreshFCMToken(): Promise<string | null> {
    try {
      // Clear cached token to force refresh
      this.fcmToken = null;
      console.log('🔄 Refreshing FCM token...');
      
      // Get new token
      const token = await this.getFCMToken();
      console.log('🔄 FCM Token refreshed:', token);
      return token;
    } catch (error) {
      console.error('❌ Error refreshing FCM token:', error);
      return null;
    }
  }

  /**
   * Setup notification handlers
   */
  setupNotificationHandlers() {
    // Handle background messages
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      console.log('🔔 Background message received:', remoteMessage);
      this.handleNotification(remoteMessage);
    });

    // Handle foreground messages
    const unsubscribe = messaging().onMessage(async (remoteMessage) => {
      console.log('🔔 Foreground message received:', remoteMessage);
      this.handleNotification(remoteMessage);
    });

    // Handle notification open
    messaging().onNotificationOpenedApp((remoteMessage) => {
      console.log('🔔 Notification opened app:', remoteMessage);
      this.handleNotificationOpen(remoteMessage);
    });

    // Handle initial notification
    messaging()
      .getInitialNotification()
      .then((remoteMessage) => {
        if (remoteMessage) {
          console.log('🔔 Initial notification:', remoteMessage);
          this.handleNotificationOpen(remoteMessage);
        }
      });

    // Handle token refresh
    messaging().onTokenRefresh((token) => {
      console.log('🔄 Token refreshed:', token);
      this.fcmToken = token;
    });

    this.notificationListeners.push(unsubscribe);
  }

  /**
   * Handle incoming notification
   */
  private handleNotification(remoteMessage: any) {
    const { notification, data } = remoteMessage;
    
    if (notification) {
      // Show local notification for foreground messages
      if (Platform.OS === 'ios') {
        // iOS handles this automatically
        console.log('📱 iOS notification handled');
      } else {
        // For Android, you might want to show a custom alert
        Alert.alert(
          notification.title || 'Floty Notification',
          notification.body || 'You have a new notification',
          [
            {
              text: 'OK',
              onPress: () => this.handleNotificationOpen(remoteMessage)
            }
          ]
        );
      }
    }

    // Process notification data
    this.processNotificationData(data);
  }

  /**
   * Handle notification open
   */
  private handleNotificationOpen(remoteMessage: any) {
    const { data } = remoteMessage;
    
    if (data) {
      this.processNotificationData(data);
    }
  }

  /**
   * Process notification data and navigate accordingly
   */
  private processNotificationData(data: any) {
    console.log('📊 Processing notification data:', data);
    
    // Handle different notification types
    switch (data.type) {
      case 'vehicle_alert':
        // Navigate to vehicle details or alerts
        console.log('🚗 Vehicle alert:', data.vehicleId);
        break;
      case 'route_update':
        // Navigate to route playback
        console.log('🗺️ Route update:', data.vehicleId);
        break;
      case 'maintenance_reminder':
        // Navigate to maintenance
        console.log('🔧 Maintenance reminder:', data.vehicleId);
        break;
      case 'driver_message':
        // Navigate to messages
        console.log('💬 Driver message:', data.driverId);
        break;
      default:
        console.log('📱 General notification');
    }
  }

  /**
   * Cleanup notification listeners
   */
  cleanup() {
    this.notificationListeners.forEach(unsubscribe => unsubscribe());
    this.notificationListeners = [];
  }

  /**
   * Get current FCM token
   */
  getCurrentToken(): string | null {
    return this.fcmToken;
  }

  /**
   * Check if notifications are enabled
   */
  async isNotificationsEnabled(): Promise<boolean> {
    try {
      const authStatus = await messaging().hasPermission();
      return authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
             authStatus === messaging.AuthorizationStatus.PROVISIONAL;
    } catch (error) {
      console.error('❌ Error checking notification status:', error);
      return false;
    }
  }
}

export const firebaseService = new FirebaseService();
export default firebaseService;
