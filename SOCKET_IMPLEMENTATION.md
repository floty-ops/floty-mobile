# Socket Implementation for Live Tracking - FlotyMobile

## Overview

This document describes the implementation of real-time socket communication for live vehicle tracking in the FlotyMobile app, mirroring the functionality of the frontend live-tracking page.

## Architecture

### 1. Socket Configuration (`src/config/socket.config.ts`)

Centralized configuration for all socket-related settings:

```typescript
export const socketConfig = {
  socketUrl: process.env.EXPO_PUBLIC_SOCKET_URL || 'http://localhost:3006',
  namespace: '/socket',
  connection: {
    transports: ['websocket', 'polling'],
    timeout: 20000,
    forceNew: true,
    pingInterval: 25000,
    pingTimeout: 60000,
  },
  reconnection: {
    maxAttempts: 5,
    initialDelay: 1000,
    maxDelay: 30000,
  },
  events: {
    liveTrackingUpdate: 'liveTrackingUpdate',
    vehicleStatusUpdate: 'vehicleStatusUpdate',
    heartbeat: 'heartbeat',
    // ... more events
  },
  channels: {
    vehicle: 'vehicle:',
    client: 'client:',
  },
};
```

### 2. Socket Service (`src/services/socket.service.ts`)

Core socket management service with the following features:

#### Key Features:
- **Authentication**: JWT token-based authentication
- **Auto-reconnection**: Exponential backoff with configurable attempts
- **Event Management**: Centralized event subscription and emission
- **Connection Monitoring**: Real-time connection status tracking
- **Channel Subscriptions**: Support for vehicle and client-specific channels

#### Main Methods:
```typescript
// Initialize socket connection
socketService.initialize()

// Subscribe to events
const unsubscribe = socketService.subscribe('liveTrackingUpdate', callback)

// Subscribe to specific channels
socketService.subscribeToClient(clientId)
socketService.subscribeToVehicle(vehicleId)

// Get connection status
const status = socketService.getConnectionStatus()
```

### 3. Live Tracking Screen (`src/screens/LiveTrackingScreen.tsx`)

Enhanced with real-time socket integration:

#### Socket Integration:
```typescript
// Socket integration for real-time updates
useEffect(() => {
  if (!user) return;

  // Initialize socket connection
  socketService.initialize();

  // Subscribe to live tracking updates
  const unsubscribeLiveTracking = socketService.subscribe(
    socketConfig.events.liveTrackingUpdate, 
    (data: LiveTrackingData) => {
      // Update vehicle data with real-time information
      setVehicles(prevVehicles => {
        return prevVehicles.map(vehicle => {
          // Match and update vehicle data
          if (data.vehicleId?.toString() === vehicle.id || 
              data.licensePlate === vehicle.licensePlate) {
            return {
              ...vehicle,
              location: { coordinates: data.coordinates, address: data.address },
              speed: data.speed,
              fuel: data.fuelLevel,
              battery: data.batteryLevel,
              lastUpdated: 'Just now',
              // ... other updates
            };
          }
          return vehicle;
        });
      });
      
      setLastUpdated(new Date().toLocaleTimeString());
    }
  );

  // Subscribe to client updates
  if (user?.clientId) {
    socketService.subscribeToClient(user.clientId.toString());
  }

  return () => {
    unsubscribeLiveTracking();
    // ... cleanup
  };
}, [user]);
```

#### Fallback Polling:
- Only polls when socket is disconnected
- Reduced frequency (60 seconds vs 30 seconds)
- Ensures data availability even without real-time connection

### 4. Live Tracking Hook (`src/hooks/useLiveTracking.ts`)

Reusable hook for live tracking functionality:

```typescript
export function useLiveTracking(params?: {
  clientId?: string;
  limit?: number;
  autoRefresh?: boolean;
  refreshInterval?: number;
}) {
  // Socket integration with real-time updates
  // Fallback polling when socket is disconnected
  // Vehicle filtering and status management
}
```

## Real-Time Events

### 1. Live Tracking Updates (`updateCursor`)

Emitted by backend when vehicle telemetry data is received:

```typescript
interface LiveTrackingData {
  latlng: string;
  speed: number;
  ts: number;
  vehicleId?: number;
  deviceId?: number;
  coordinates?: [number, number];
  address?: string;
  fuelLevel?: number;
  batteryLevel?: number;
  ignition?: string;
  movement?: string;
  altitude?: number;
  angle?: number;
  gsmSignal?: string;
  engineRpm?: number;
  coolantTemperature?: number;
  vehicleName?: string;
  licensePlate?: string;
  driverId?: number;
  driverName?: string;
  driverEmail?: string;
  status?: string;
}
```

### 2. Vehicle Status Updates (`vehicleStatusUpdate`)

For vehicle status changes (active, idle, inactive).

### 3. Heartbeat (`heartbeat`)

Connection monitoring and status updates.

### 4. Alert Notifications (`alertNotification`)

Real-time alerts and notifications.

### 5. Rule Violations (`ruleViolation`)

Traffic rule violations and alerts.

## Connection Management

### Authentication Flow:
1. User logs in and receives JWT token
2. Token stored in AsyncStorage
3. Socket service initializes with token
4. Backend validates token and establishes connection
5. User joins client-specific room for updates

### Reconnection Strategy:
1. **Exponential Backoff**: Starts with 1s delay, doubles each attempt
2. **Max Attempts**: 5 attempts before giving up
3. **Token Refresh**: Automatically retries with stored token
4. **Graceful Degradation**: Falls back to polling if socket fails

### Connection Status:
- **Live**: Socket connected, real-time updates active
- **Offline**: Socket disconnected, using polling fallback
- **Connecting**: Attempting to establish connection

## Environment Configuration

### Required Environment Variables:
```bash
# Socket server URL
EXPO_PUBLIC_SOCKET_URL=http://localhost:3006

# API base URL
EXPO_PUBLIC_API_URL=http://localhost:3006

# Mapbox token
EXPO_PUBLIC_MAPBOX_TOKEN=your_mapbox_token
```

## Performance Optimizations

### 1. Efficient Updates:
- Only updates vehicles that match the incoming data
- Batches multiple updates when possible
- Uses coordinate proximity for vehicle matching

### 2. Memory Management:
- Proper cleanup of event listeners
- Unsubscribe from channels on component unmount
- Clear intervals and timeouts

### 3. Network Optimization:
- WebSocket as primary transport
- Polling fallback only when needed
- Configurable timeouts and intervals

## Error Handling

### 1. Connection Errors:
- Automatic reconnection with exponential backoff
- User-friendly error messages
- Graceful degradation to polling

### 2. Authentication Errors:
- Token validation on connection
- Automatic token refresh when possible
- Clear error messages for auth failures

### 3. Data Errors:
- Validation of incoming data
- Fallback to previous values
- Error logging for debugging

## Testing

### 1. Socket Connection:
```typescript
// Test socket connection
const status = socketService.getConnectionStatus();
console.log('Socket connected:', status.isConnected);
```

### 2. Event Subscription:
```typescript
// Test live tracking updates
socketService.subscribe('liveTrackingUpdate', (data) => {
  console.log('Received update:', data);
});
```

### 3. Channel Subscription:
```typescript
// Test client subscription
socketService.subscribeToClient('123');
```

## Comparison with Frontend

| Feature | Frontend | Mobile |
|---------|----------|--------|
| Socket Library | Socket.IO Client | Socket.IO Client |
| Authentication | JWT Token | JWT Token |
| Real-time Updates | ✅ | ✅ |
| Auto-reconnection | ✅ | ✅ |
| Channel Subscriptions | ✅ | ✅ |
| Heartbeat Monitoring | ✅ | ✅ |
| Fallback Polling | ❌ | ✅ |
| Connection Status UI | ✅ | ✅ |
| Error Handling | ✅ | ✅ |

## Future Enhancements

1. **Offline Support**: Cache vehicle data for offline viewing
2. **Push Notifications**: Integrate with push notification service
3. **Background Updates**: Keep socket alive in background
4. **Data Compression**: Compress socket payloads for better performance
5. **Multi-client Support**: Support for multiple client subscriptions

## Troubleshooting

### Common Issues:

1. **Socket Not Connecting**:
   - Check `EXPO_PUBLIC_SOCKET_URL` environment variable
   - Verify backend socket server is running
   - Check authentication token validity

2. **No Real-time Updates**:
   - Verify socket connection status
   - Check client subscription
   - Ensure backend is emitting events

3. **High Battery Usage**:
   - Reduce polling frequency
   - Optimize socket reconnection intervals
   - Implement background mode handling

### Debug Commands:
```typescript
// Enable debug logging
socketService.getConnectionStatus(); // Check connection
console.log('Socket events:', socketService.listeners); // Check subscriptions
``` 