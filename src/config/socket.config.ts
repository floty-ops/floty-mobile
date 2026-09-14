import Constants from 'expo-constants';

const EXPO_PUBLIC_SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL || Constants.expoConfig?.extra?.socketUrl;

export const socketConfig = {
  // Socket server URL - can be overridden by environment variables
  socketUrl: EXPO_PUBLIC_SOCKET_URL || 'http://localhost:3006',
  
  // Socket namespace
  namespace: '/socket',
  
  // Connection settings
  connection: {
    transports: ['websocket', 'polling'],
    timeout: 20000,
    forceNew: true,
    pingInterval: 25000,
    pingTimeout: 60000,
  },
  
  // Reconnection settings
  reconnection: {
    maxAttempts: 5,
    initialDelay: 1000,
    maxDelay: 30000,
  },
  
  // Event names for consistency
  events: {
    // Live tracking events
    liveTrackingUpdate: 'liveTrackingUpdate',
    vehicleStatusUpdate: 'vehicleStatusUpdate',
    
    // Connection events
    connect: 'connect',
    disconnect: 'disconnect',
    connectError: 'connect_error',
    
    // Heartbeat events
    heartbeat: 'heartbeat',
    heartbeatAck: 'heartbeat_ack',
    
    // Alert events
    alertNotification: 'alertNotification',
    ruleViolation: 'ruleViolation',
    
    // Subscription events
    subscribe: 'subscribe',
    unsubscribe: 'unsubscribe',
    subscribed: 'subscribed',
    unsubscribed: 'unsubscribed',
    
    // Authentication events
    connected: 'connected',
    authError: 'auth_error',
  },
  
  // Channel prefixes for subscriptions
  channels: {
    vehicle: 'vehicle:',
    client: 'client:',
  },
};

export default socketConfig; 
