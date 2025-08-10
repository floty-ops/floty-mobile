import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from 'react-native-vector-icons/Ionicons';
import { useNotifications } from '../contexts/NotificationContext';
import { useTheme } from '../contexts/ThemeContext';

interface NotificationSettingsProps {
  showTitle?: boolean;
  compact?: boolean;
}

const NotificationSettings: React.FC<NotificationSettingsProps> = ({
  showTitle = true,
  compact = false,
}) => {
  const { colors } = useTheme();
  const {
    fcmToken,
    permissionGranted,
    isLoading,
    requestPermission,
    refreshToken,
  } = useNotifications();

  const handleRequestPermission = async () => {
    await requestPermission();
  };

  const handleRefreshToken = async () => {
    await refreshToken();
    Alert.alert('Token Refreshed', 'FCM token has been refreshed successfully.');
  };

  const getStatusIcon = () => {
    if (isLoading) return 'hourglass-outline';
    return permissionGranted ? 'notifications' : 'notifications-off';
  };

  const getStatusColor = () => {
    if (isLoading) return colors.mutedForeground;
    return permissionGranted ? '#10b981' : '#ef4444';
  };

  const getStatusText = () => {
    if (isLoading) return 'Checking...';
    return permissionGranted ? 'Enabled' : 'Disabled';
  };

  if (compact) {
    return (
      <TouchableOpacity
        style={[
          styles.compactContainer,
          { backgroundColor: colors.card, borderColor: colors.border }
        ]}
        onPress={handleRequestPermission}
        disabled={isLoading}
      >
        <Ionicons
          name={getStatusIcon()}
          size={20}
          color={getStatusColor()}
        />
        <Text style={[styles.compactText, { color: colors.foreground }]}>
          {getStatusText()}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.card }]}>
      {showTitle && (
        <Text style={[styles.title, { color: colors.foreground }]}>
          Push Notifications
        </Text>
      )}
      
      <View style={styles.statusContainer}>
        <View style={styles.statusRow}>
          <Ionicons
            name={getStatusIcon()}
            size={24}
            color={getStatusColor()}
          />
          <View style={styles.statusTextContainer}>
            <Text style={[styles.statusText, { color: colors.foreground }]}>
              {getStatusText()}
            </Text>
            <Text style={[styles.statusDescription, { color: colors.mutedForeground }]}>
              {permissionGranted
                ? 'You will receive important updates about your fleet'
                : 'Enable to receive vehicle alerts and updates'}
            </Text>
          </View>
          {isLoading && <ActivityIndicator size="small" color={colors.primary} />}
        </View>
      </View>

      <View style={styles.actionsContainer}>
        {!permissionGranted && (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: '#911403' }]}
            onPress={handleRequestPermission}
            disabled={isLoading}
          >
            <Ionicons name="notifications" size={16} color="white" />
            <Text style={styles.buttonText}>Enable Notifications</Text>
          </TouchableOpacity>
        )}

        {permissionGranted && fcmToken && (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.border }]}
            onPress={handleRefreshToken}
            disabled={isLoading}
          >
            <Ionicons name="refresh" size={16} color={colors.foreground} />
            <Text style={[styles.buttonText, { color: colors.foreground }]}>
              Refresh Token
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {fcmToken && (
        <View style={styles.tokenContainer}>
          <Text style={[styles.tokenLabel, { color: colors.mutedForeground }]}>
            FCM Token:
          </Text>
          <Text style={[styles.tokenText, { color: colors.foreground }]} numberOfLines={2}>
            {fcmToken}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 12,
    marginVertical: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  statusContainer: {
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '500',
  },
  statusDescription: {
    fontSize: 14,
    marginTop: 2,
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'white',
  },
  tokenContainer: {
    marginTop: 12,
    padding: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 8,
  },
  tokenLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  tokenText: {
    fontSize: 12,
    fontFamily: 'monospace',
  },
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
  },
  compactText: {
    fontSize: 14,
    fontWeight: '500',
  },
});

export default NotificationSettings;
