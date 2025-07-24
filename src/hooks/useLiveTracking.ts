import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api.service';
import socketService, { LiveTrackingData, VehicleLiveData } from '../services/socket.service';
import socketConfig from '../config/socket.config';

export function useLiveTracking(params?: {
  clientId?: string;
  limit?: number;
  autoRefresh?: boolean;
  refreshInterval?: number;
}) {
  const { user } = useAuth();
  
  const [vehicles, setVehicles] = useState<VehicleLiveData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const loadVehicles = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const clientId = params?.clientId || user?.clientId?.toString();
      if (!clientId) {
        throw new Error('No client ID available');
      }
      
      const response = await apiService.get('/vehicles/live-tracking', { clientId });
      const liveData = response.data as VehicleLiveData[];
      
      setVehicles(liveData);
      setLastUpdate(new Date());
    } catch (err: any) {
      console.error('Failed to load vehicles:', err);
      setError(err.message || 'Failed to load vehicle data');
    } finally {
      setLoading(false);
    }
  }, [params?.clientId, user?.clientId]);

  // Initialize socket connection and listeners
  useEffect(() => {
    if (!user) return;

    // Small delay to ensure component is mounted
    const timer = setTimeout(() => {
      // Subscribe to socket events
      const unsubscribeLiveTracking = socketService.subscribe(socketConfig.events.liveTrackingUpdate, (data: LiveTrackingData) => {
        console.log('Received live tracking update:', data);
        
        // Update vehicle data with real-time information
        setVehicles(prevVehicles => {
          return prevVehicles.map(vehicle => {
            // Find matching vehicle by device ID or coordinates
            if (data.vehicleId?.toString() === vehicle.id || 
                data.licensePlate === vehicle.licensePlate ||
                (data.coordinates && 
                 Math.abs(data.coordinates[0] - vehicle.location.coordinates[0]) < 0.001 &&
                 Math.abs(data.coordinates[1] - vehicle.location.coordinates[1]) < 0.001)) {
              
              return {
                ...vehicle,
                location: {
                  coordinates: data.coordinates || vehicle.location.coordinates,
                  address: data.address || vehicle.location.address
                },
                speed: data.speed || vehicle.speed,
                fuel: data.fuelLevel || vehicle.fuel,
                battery: data.batteryLevel || vehicle.battery,
                lastUpdated: 'Just now',
                ignition: data.ignition || vehicle.ignition,
                movement: data.movement || vehicle.movement,
                altitude: data.altitude || vehicle.altitude,
                angle: data.angle || vehicle.angle,
                gsmSignal: data.gsmSignal || vehicle.gsmSignal,
                engineRpm: data.engineRpm || vehicle.engineRpm,
                coolantTemperature: data.coolantTemperature || vehicle.coolantTemperature
              };
            }
            return vehicle;
          });
        });
        
        setLastUpdate(new Date());
      });

      const unsubscribeStatus = socketService.subscribe(socketConfig.events.vehicleStatusUpdate, (data: any) => {
        console.log('Received vehicle status update:', data);
        // Handle vehicle status updates
      });

      const unsubscribeHeartbeat = socketService.subscribe(socketConfig.events.heartbeat, (data: any) => {
        console.log('Received heartbeat:', data);
        setSocketConnected(true);
      });

      // Check socket connection status
      const checkConnection = () => {
        const status = socketService.getConnectionStatus();
        setSocketConnected(status.isConnected);
      };

      checkConnection();
      const connectionInterval = setInterval(checkConnection, 5000);

      // Subscribe to client updates if user has a client
      if (user?.clientId) {
        socketService.subscribeToClient(user.clientId.toString());
      }

      return () => {
        unsubscribeLiveTracking();
        unsubscribeStatus();
        unsubscribeHeartbeat();
        clearInterval(connectionInterval);
        
        if (user?.clientId) {
          socketService.unsubscribeFromClient(user.clientId.toString());
        }
      };
    }, 100); // 100ms delay

    return () => clearTimeout(timer);
  }, [user]);

  // Load initial data
  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  // Auto-refresh if enabled
  useEffect(() => {
    if (!params?.autoRefresh) return;

    const interval = setInterval(() => {
      loadVehicles();
    }, params.refreshInterval || 30000); // Default 30 seconds

    return () => clearInterval(interval);
  }, [loadVehicles, params?.autoRefresh, params?.refreshInterval]);

  const refresh = useCallback(() => {
    loadVehicles();
    console.log('Vehicle data refreshed');
  }, [loadVehicles]);

  const getVehicleById = useCallback((id: string) => {
    return vehicles.find(vehicle => vehicle.id === id);
  }, [vehicles]);

  const getVehiclesByStatus = useCallback((status: 'active' | 'idle' | 'inactive') => {
    return vehicles.filter(vehicle => vehicle.status === status);
  }, [vehicles]);

  const getActiveVehicles = useCallback(() => {
    return vehicles.filter(vehicle => vehicle.status === 'active');
  }, [vehicles]);

  const getIdleVehicles = useCallback(() => {
    return vehicles.filter(vehicle => vehicle.status === 'idle');
  }, [vehicles]);

  const getInactiveVehicles = useCallback(() => {
    return vehicles.filter(vehicle => vehicle.status === 'inactive');
  }, [vehicles]);

  return {
    vehicles,
    loading,
    error,
    socketConnected,
    lastUpdate,
    refresh,
    getVehicleById,
    getVehiclesByStatus,
    getActiveVehicles,
    getIdleVehicles,
    getInactiveVehicles,
  };
} 