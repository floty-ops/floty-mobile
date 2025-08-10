import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useNotifications } from '../contexts/NotificationContext';

const FCMTokenDisplay: React.FC = () => {
  const { fcmToken, requestPermission } = useNotifications();
  const [isLoading, setIsLoading] = useState(false);

  // Log FCM token when it changes
  useEffect(() => {
    if (fcmToken) {
      console.log('📱 FCM TOKEN DISPLAY - Token:', fcmToken);
      console.log('📱 Copy this token to test push notifications');
    }
  }, [fcmToken]);

  const handleRequestPermission = async () => {
    setIsLoading(true);
    try {
      await requestPermission();
    } catch (error) {
      console.error('Error requesting permission:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (fcmToken) {
      // For React Native, you might need to use a clipboard library
      // For now, we'll show an alert with the token
      Alert.alert(
        'FCM Token',
        fcmToken,
        [
          { text: 'Copy', onPress: () => console.log('Token copied:', fcmToken) },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>FCM Token for Testing</Text>
      
      {!fcmToken ? (
        <View style={styles.noTokenContainer}>
          <Text style={styles.noTokenText}>
            No FCM token available. Please enable notifications.
          </Text>
          <TouchableOpacity
            style={styles.button}
            onPress={handleRequestPermission}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'Requesting...' : 'Enable Notifications'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.tokenContainer}>
          <Text style={styles.tokenLabel}>Your FCM Token:</Text>
          <Text style={styles.tokenText} numberOfLines={3}>
            {fcmToken}
          </Text>
          <TouchableOpacity style={styles.copyButton} onPress={copyToClipboard}>
            <Text style={styles.copyButtonText}>Copy Token</Text>
          </TouchableOpacity>
        </View>
      )}
      
      <View style={styles.instructions}>
        <Text style={styles.instructionsTitle}>How to test notifications:</Text>
        <Text style={styles.instructionText}>
          1. Copy the FCM token above{'\n'}
          2. Go to Firebase Console → Cloud Messaging{'\n'}
          3. Send a test message to this token{'\n'}
          4. Check your device for the notification
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    margin: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  noTokenContainer: {
    alignItems: 'center',
    padding: 20,
  },
  noTokenText: {
    textAlign: 'center',
    marginBottom: 15,
    color: '#666',
  },
  button: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  tokenContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  tokenLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  tokenText: {
    fontSize: 12,
    fontFamily: 'monospace',
    backgroundColor: '#f0f0f0',
    padding: 10,
    borderRadius: 4,
    marginBottom: 10,
  },
  copyButton: {
    backgroundColor: '#34C759',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  copyButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  instructions: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
  },
  instructionsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  instructionText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#666',
  },
});

export default FCMTokenDisplay;
