import { io, Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import socketConfig from '../config/socket.config';
import { getSocketUrl } from '../config/app.config';

export interface LiveTrackingData {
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
  lastUpdated?: string;
  // Additional properties from backend
  vehicleName?: string;
  licensePlate?: string;
  driverId?: number;
  driverName?: string;
  driverEmail?: string;
  status?: string;
}

export interface VehicleLiveData {
  id: string;
  licensePlate: string;
  driver?: {
    name: string;
    phone: string;
    photo?: string;
  };
  status: 'active' | 'idle' | 'inactive';
  location: {
    coordinates: [number, number];
    address: string;
  };
  speed: number;
  fuel: number;
  battery: number;
  lastUpdated: string;
  ignition?: string;
  movement?: string;
  altitude?: number;
  angle?: number;
  gsmSignal?: string;
  engineRpm?: number;
  coolantTemperature?: number;
}

export interface AlertNotification {
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  timestamp: string;
  vehicle?: {
    id: number;
    name: string;
    licensePlate: string;
  };
  driver?: {
    id: number;
    name: string;
  };
}

class SocketService {
  private socket: Socket | null = null;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = socketConfig.reconnection.maxAttempts;
  private reconnectDelay = socketConfig.reconnection.initialDelay;
  private listeners: Map<string, Set<(data: any) => void>> = new Map();
  private isInitialized = false;
  private reconnectTimeout: NodeJS.Timeout | null = null;

  constructor() {
    // Don't auto-connect in constructor
  }

  private async connect() {
    try {
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        console.warn('⚠️ No access token found for socket connection - will retry when token is available', {
          timestamp: new Date().toISOString(),
        });
        return;
      }

      // Use the socket configuration with platform-specific URL
      const socketUrl = getSocketUrl();
      
      console.log('🔌 Attempting socket connection', {
        socketUrl,
        hasToken: !!token,
        tokenPreview: token ? `***${token.slice(-4)}` : 'null',
        timestamp: new Date().toISOString(),
      });
      
      this.socket = io(`${socketUrl}${socketConfig.namespace}`, {
        auth: {
          token: token
        },
        ...socketConfig.connection
      });

      this.setupEventListeners();
    } catch (error) {
      console.error('❌ Failed to connect to socket', {
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      });
      if (error instanceof Error && !error.message.includes('access token')) {
        this.handleReconnect();
      }
    }
  }

  public initialize() {
    if (this.isInitialized) return;
    
    this.isInitialized = true;
    this.connect();
  }

  public async initializeWithToken(token: string) {
    // Store token and initialize
    await AsyncStorage.setItem('accessToken', token);
    this.initialize();
  }

  private setupEventListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ Socket connected successfully', {
        socketId: this.socket?.id,
        reconnectAttempts: this.reconnectAttempts,
        timestamp: new Date().toISOString(),
      });
      this.isConnected = true;
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected', {
        reason,
        socketId: this.socket?.id,
        timestamp: new Date().toISOString(),
      });
      this.isConnected = false;
      
      if (reason === 'io server disconnect') {
        // Server disconnected us, try to reconnect
        this.handleReconnect();
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Socket connection error', {
        error: error.message,
        errorName: error.name,
        timestamp: new Date().toISOString(),
      });
      this.isConnected = false;
      this.handleReconnect();
    });

    this.socket.on('updateCursor', (data: LiveTrackingData) => {
      console.log('Received live tracking update:', data);
      this.emit(socketConfig.events.liveTrackingUpdate, data);
    });

    this.socket.on(socketConfig.events.vehicleStatusUpdate, (data: any) => {
      console.log('Received vehicle status update:', data);
      this.emit(socketConfig.events.vehicleStatusUpdate, data);
    });

    this.socket.on(socketConfig.events.heartbeat, (data: any) => {
      console.log('Received heartbeat:', data);
      this.emit(socketConfig.events.heartbeat, data);
    });

    this.socket.on(socketConfig.events.heartbeatAck, (data: any) => {
      console.log('Heartbeat acknowledged:', data);
    });

    this.socket.on(socketConfig.events.alertNotification, (data: any) => {
      console.log('Received alert notification:', data);
      this.emit(socketConfig.events.alertNotification, data);
    });

    this.socket.on(socketConfig.events.ruleViolation, (data: any) => {
      console.log('Received rule violation:', data);
      this.emit(socketConfig.events.ruleViolation, data);
    });
  }

  private handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      console.log('Failed to reconnect to live tracking');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);
    
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }
    
    this.reconnectTimeout = setTimeout(() => {
      this.connect();
    }, delay);
  }

  public subscribe(event: string, callback: (data: any) => void) {
    // Initialize socket if not already done
    if (!this.isInitialized) {
      this.initialize();
    }

    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    // Return unsubscribe function
    return () => {
      const eventListeners = this.listeners.get(event);
      if (eventListeners) {
        eventListeners.delete(callback);
        if (eventListeners.size === 0) {
          this.listeners.delete(event);
        }
      }
    };
  }

  private emit(event: string, data: any) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in socket event listener for ${event}:`, error);
        }
      });
    }
  }

  public subscribeToVehicle(vehicleId: string) {
    // Initialize socket if not already done
    if (!this.isInitialized) {
      this.initialize();
    }

    if (!this.socket || !this.isConnected) {
      console.warn('Socket not connected, cannot subscribe to vehicle');
      return;
    }

    this.socket.emit(socketConfig.events.subscribe, { channel: `${socketConfig.channels.vehicle}${vehicleId}` });
    console.log(`Subscribed to vehicle: ${vehicleId}`);
  }

  public unsubscribeFromVehicle(vehicleId: string) {
    if (!this.socket || !this.isConnected) {
      return;
    }

    this.socket.emit(socketConfig.events.unsubscribe, { channel: `${socketConfig.channels.vehicle}${vehicleId}` });
    console.log(`Unsubscribed from vehicle: ${vehicleId}`);
  }

  public subscribeToClient(clientId: string) {
    // Initialize socket if not already done
    if (!this.isInitialized) {
      this.initialize();
    }

    if (!this.socket || !this.isConnected) {
      console.warn('⚠️ Socket not connected, cannot subscribe to client', {
        clientId,
        socketExists: !!this.socket,
        isConnected: this.isConnected,
        isInitialized: this.isInitialized,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    this.socket.emit(socketConfig.events.subscribe, { channel: `${socketConfig.channels.client}${clientId}` });
    console.log('✅ Subscribed to client', {
      clientId,
      channel: `${socketConfig.channels.client}${clientId}`,
      socketId: this.socket?.id,
      timestamp: new Date().toISOString(),
    });
  }

  public unsubscribeFromClient(clientId: string) {
    if (!this.socket || !this.isConnected) {
      return;
    }

    this.socket.emit(socketConfig.events.unsubscribe, { channel: `${socketConfig.channels.client}${clientId}` });
    console.log(`Unsubscribed from client: ${clientId}`);
  }

  public getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      socketId: this.socket?.id,
      reconnectAttempts: this.reconnectAttempts
    };
  }

  public disconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.listeners.clear();
      this.isInitialized = false;
    }
  }

  public reconnect() {
    this.disconnect();
    this.reconnectAttempts = 0;
    this.initialize();
  }
}

// Create singleton instance
export const socketService = new SocketService();

// Export for use in components
export default socketService; 