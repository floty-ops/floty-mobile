import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useNotifications } from '../contexts/NotificationContext';
import { useTheme } from '../contexts/ThemeContext';
import Ionicons from 'react-native-vector-icons/Ionicons';

const NotificationPermissionHandler: React.FC = () => {
  const { fcmToken, permissionGranted, requestPermission, isLoading } = useNotifications();
  const { colors } = useTheme();
  const [permissionStatus, setPermissionStatus] = useState<string>('checking');

  useEffect(() => {
    if (permissionGranted) {
      setPermissionStatus('granted');
    } else {
      setPermissionStatus('denied');
    }
  }, [permissionGranted]);

  const handleRequestPermission = async () => {
    try {
      setPermissionStatus('requesting');
      await requestPermission();
    } catch (error) {
      console.error('Error requesting permission:', error);
      setPermissionStatus('error');
    }
  };

  const openSettings = () => {
    Alert.alert(
      'Notification Permission Required',
      'To receive push notifications, please enable notifications for Floty in your device settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => {
          // This would typically open device settings
          console.log('Should open device settings');
        }}
      ]
    );
  };

  const getStatusIcon = () => {
    switch (permissionStatus) {
      case 'granted':
        return <Ionicons name="checkmark-circle" size={24} color="#10b981" />;
      case 'denied':
        return <Ionicons name="close-circle" size={24} color="#ef4444" />;
      case 'requesting':
        return <Ionicons name="time" size={24} color="#f59e0b" />;
      default:
        return <Ionicons name="help-circle" size={24} color="#6b7280" />;
    }
  };

  const getStatusText = () => {
    switch (permissionStatus) {
      case 'granted':
        return 'Notifications Enabled';
      case 'denied':
        return 'Notifications Disabled';
      case 'requesting':
        return 'Requesting Permission...';
      default:
        return 'Checking Permission...';
    }
  };

  const getStatusColor = () => {
    switch (permissionStatus) {
      case 'granted':
        return '#10b981';
      case 'denied':
        return '#ef4444';
      case 'requesting':
        return '#f59e0b';
      default:
        return '#6b7280';
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.card }]}>
      <View style={styles.header}>
        <Ionicons name="notifications" size={20} color={colors.primary} />
        <Text style={[styles.title, { color: colors.foreground }]}>
          Notification Permissions
        </Text>
      </View>

      <View style={styles.statusContainer}>
        <View style={styles.statusRow}>
          {getStatusIcon()}
          <Text style={[styles.statusText, { color: getStatusColor() }]}>
            {getStatusText()}
          </Text>
        </View>

        {fcmToken && (
          <View style={styles.tokenContainer}>
            <Text style={[styles.tokenLabel, { color: colors.mutedForeground }]}>
              FCM Token Available
            </Text>
            <Ionicons name="checkmark-circle" size={16} color="#10b981" />
          </View>
        )}

        {!fcmToken && permissionStatus === 'denied' && (
          <View style={styles.tokenContainer}>
            <Text style={[styles.tokenLabel, { color: colors.mutedForeground }]}>
              FCM Token Not Available
            </Text>
            <Ionicons name="close-circle" size={16} color="#ef4444" />
          </View>
        )}
      </View>

      {permissionStatus === 'denied' && (
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary }]}
            onPress={handleRequestPermission}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Requesting...' : 'Request Permission'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryButton, { borderColor: colors.border }]}
            onPress={openSettings}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.foreground }]}>
              Open Settings
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {permissionStatus === 'granted' && fcmToken && (
        <View style={styles.successContainer}>
          <Text style={[styles.successText, { color: colors.mutedForeground }]}>
            ✅ Ready to receive push notifications!
          </Text>
        </View>
      )}

      <View style={styles.infoContainer}>
        <Text style={[styles.infoTitle, { color: colors.foreground }]}>
          Permission States:
        </Text>
        <Text style={[styles.infoText, { color: colors.mutedForeground }]}>
          • <Text style={{ color: '#10b981' }}>AUTHORIZED</Text> - Full notifications enabled{'\n'}
          • <Text style={{ color: '#ef4444' }}>DENIED</Text> - Notifications blocked{'\n'}
          • <Text style={{ color: '#f59e0b' }}>NOT_DETERMINED</Text> - User not asked yet{'\n'}
          • <Text style={{ color: '#6b7280' }}>PROVISIONAL</Text> - Limited notifications (iOS)
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    margin: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  statusContainer: {
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  tokenContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  tokenLabel: {
    fontSize: 12,
  },
  actionsContainer: {
    gap: 8,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontWeight: '500',
    fontSize: 14,
  },
  successContainer: {
    paddingVertical: 8,
  },
  successText: {
    fontSize: 14,
    textAlign: 'center',
  },
  infoContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 12,
    lineHeight: 18,
  },
});

export default NotificationPermissionHandler;
