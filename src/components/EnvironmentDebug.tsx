import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Constants from 'expo-constants';

const expoExtra = Constants.expoConfig?.extra;
const EXPO_PUBLIC_API_URL =
  process.env.EXPO_PUBLIC_API_URL || expoExtra?.apiUrl;
const EXPO_PUBLIC_SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL || expoExtra?.socketUrl;
const EXPO_PUBLIC_MAPBOX_TOKEN =
  process.env.EXPO_PUBLIC_MAPBOX_TOKEN || expoExtra?.mapboxToken;
const EXPO_PUBLIC_ENV =
  process.env.EXPO_PUBLIC_ENV || expoExtra?.environment;

interface EnvironmentDebugProps {
  visible?: boolean;
}

const EnvironmentDebug: React.FC<EnvironmentDebugProps> = ({ visible = false }) => {
  if (!visible) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔧 Environment Debug</Text>
      <Text style={styles.label}>API URL:</Text>
      <Text style={styles.value}>{EXPO_PUBLIC_API_URL || 'undefined'}</Text>
      
      <Text style={styles.label}>Socket URL:</Text>
      <Text style={styles.value}>{EXPO_PUBLIC_SOCKET_URL || 'undefined'}</Text>
      
      <Text style={styles.label}>Mapbox Token:</Text>
      <Text style={styles.value}>
        {EXPO_PUBLIC_MAPBOX_TOKEN 
          ? `***${EXPO_PUBLIC_MAPBOX_TOKEN.slice(-4)}` 
          : 'undefined'
        }
      </Text>
      
      <Text style={styles.label}>Environment:</Text>
      <Text style={styles.value}>{EXPO_PUBLIC_ENV || 'undefined'}</Text>
      
      <Text style={styles.timestamp}>
        Loaded at: {new Date().toLocaleTimeString()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 15,
    borderRadius: 8,
    zIndex: 1000,
  },
  title: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  label: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 5,
  },
  value: {
    color: '#00ff00',
    fontSize: 11,
    fontFamily: 'monospace',
    marginBottom: 5,
  },
  timestamp: {
    color: '#ccc',
    fontSize: 10,
    marginTop: 10,
    fontStyle: 'italic',
  },
});

export default EnvironmentDebug; 
