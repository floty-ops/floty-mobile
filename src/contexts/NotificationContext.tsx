import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Alert, Platform } from 'react-native';
import firebaseService, { NotificationPermission } from '../services/firebase.service';

interface NotificationContextType {
  fcmToken: string | null;
  permissionGranted: boolean;
  isLoading: boolean;
  requestPermission: () => Promise<void>;
  refreshToken: () => Promise<void>;
  isNotificationsEnabled: () => Promise<boolean>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

interface NotificationProviderProps {
  children: ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeNotifications();
    return () => {
      firebaseService.cleanup();
    };
  }, []);

  const initializeNotifications = async () => {
    try {
      setIsLoading(true);
      
      // Setup notification handlers
      firebaseService.setupNotificationHandlers();
      
      // Check if notifications are enabled
      const isEnabled = await firebaseService.isNotificationsEnabled();
      setPermissionGranted(isEnabled);
      
      if (isEnabled) {
        // Get FCM token
        const token = await firebaseService.getFCMToken();
        setFcmToken(token);
        
        // Log token in context
        if (token) {
          console.log('🎯 NOTIFICATION CONTEXT - FCM Token:', token);
          console.log('🎯 Use this token in Firebase Console for testing');
        }
      }
      
      console.log('🔔 Notifications initialized:', { isEnabled, token: fcmToken });
    } catch (error) {
      console.error('❌ Error initializing notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const requestPermission = async () => {
    try {
      setIsLoading(true);
      
      const permission: NotificationPermission = await firebaseService.requestPermission();
      setPermissionGranted(permission.granted);
      
      if (permission.granted) {
        const token = await firebaseService.getFCMToken();
        setFcmToken(token);
        
        if (Platform.OS === 'ios') {
          Alert.alert(
            'Notifications Enabled',
            'You will now receive push notifications from Floty.',
            [{ text: 'OK' }]
          );
        }
      } else {
        Alert.alert(
          'Notifications Disabled',
          'To receive important updates about your fleet, please enable notifications in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Settings', onPress: () => {
              // You can add navigation to settings here
              console.log('Navigate to settings');
            }}
          ]
        );
      }
    } catch (error) {
      console.error('❌ Error requesting notification permission:', error);
      Alert.alert('Error', 'Failed to request notification permission. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const refreshToken = async () => {
    try {
      const token = await firebaseService.refreshFCMToken();
      setFcmToken(token);
      console.log('🔄 FCM token refreshed');
    } catch (error) {
      console.error('❌ Error refreshing FCM token:', error);
    }
  };

  const isNotificationsEnabled = async (): Promise<boolean> => {
    const enabled = await firebaseService.isNotificationsEnabled();
    setPermissionGranted(enabled);
    return enabled;
  };

  const value: NotificationContextType = {
    fcmToken,
    permissionGranted,
    isLoading,
    requestPermission,
    refreshToken,
    isNotificationsEnabled,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = (): NotificationContextType => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export default NotificationContext;
