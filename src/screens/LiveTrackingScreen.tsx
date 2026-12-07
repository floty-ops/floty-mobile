import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import Mapbox from '@rnmapbox/maps';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api.service';
import employeeService from '../services/employee.service';
import { initializeMapbox, mapboxConfig } from '../config/mapbox';
import { useLiveTracking } from '../hooks/useLiveTracking';
import socketService, { LiveTrackingData } from '../services/socket.service';
import socketConfig from '../config/socket.config';
import Ionicons from 'react-native-vector-icons/Ionicons';

const { width, height } = Dimensions.get('window');

// Professional Icon Components
const CarIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="car" size={size} color={color} />
);

const SearchIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="search" size={size} color={color} />
);

const MapPinIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="location" size={size} color={color} />
);

const NavigationIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="compass" size={size} color={color} />
);

const ClockIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="time" size={size} color={color} />
);

const UserIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="person" size={size} color={color} />
);

const PhoneIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="call" size={size} color={color} />
);

const WifiIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="wifi" size={size} color={color} />
);

const WifiOffIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="wifi-outline" size={size} color={color} />
);

const LayersIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="layers" size={size} color={color} />
);

const SatelliteIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="earth" size={size} color={color} />
);

const TrafficIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="car" size={size} color={color} />
);

const ZoomInIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="add" size={size} color={color} />
);

const ZoomOutIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="remove" size={size} color={color} />
);

const LocationIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="location" size={size} color={color} />
);

const SearchVehicleIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="locate" size={size} color={color} />
);

interface VehicleLiveData {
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

interface LiveTrackingScreenProps { assignedOnly?: boolean; }

const LiveTrackingScreen: React.FC<LiveTrackingScreenProps> = ({assignedOnly = false}) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const mapRef = useRef<Mapbox.MapView>(null);
  const hasAutoFittedRef = useRef(false);
  const defaultViewRef = useRef<{ center: [number, number]; zoom: number } | null>(null);

  const [vehicles, setVehicles] = useState<VehicleLiveData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  // Employees are only authorized to call /vehicles/live-tracking (which returns the
  // whole fleet) and /employees/my-vehicle - so we resolve their one assigned vehicle
  // here and scope the fleet-wide response down to just that vehicle client-side.
  const isEmployee = user?.role === 'employee';
  const [employeeVehicleId, setEmployeeVehicleId] = useState<number | null>(null);
  const [employeeVehicleResolved, setEmployeeVehicleResolved] = useState(!isEmployee);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const [mapStyle, setMapStyle] = useState<'streets' | 'satellite'>('streets');
  const [showTraffic, setShowTraffic] = useState(false);
  const [showMapControls, setShowMapControls] = useState(false);
  const [showVehicleDetails, setShowVehicleDetails] = useState(false);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [currentZoom, setCurrentZoom] = useState(5);
  const [centerCoordinate, setCenterCoordinate] = useState<[number, number]>([69.3451, 30.3753]);
  const [mapCenter, setMapCenter] = useState<[number, number]>([69.3451, 30.3753]);
  const [searchedVehicle, setSearchedVehicle] = useState<string | null>(null);

  // Request location permission and get user location
  const requestLocationPermission = async () => {
    try {
      if (Platform.OS === 'android') {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'This app needs access to your location to show you on the map.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } else if (Platform.OS === 'ios') {
        // For iOS, we'll check permission status and request if needed
        // iOS permissions are typically handled through Info.plist
        return true;
      }
      return true;
    } catch (err) {
      console.error('Error requesting location permission:', err);
      return false;
    }
  };

  // Get user location
  const getUserLocation = async () => {
    try {
      console.log('📍 Getting user location...');
      setIsGettingLocation(true);
      
      const hasPermission = await requestLocationPermission();
      if (!hasPermission) {
        console.log('❌ Location permission denied');
        setIsGettingLocation(false);
        Alert.alert(
          'Location Permission Required',
          'Please enable location permissions in your device settings to use this feature.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Get actual device location using React Native Geolocation
      const defaultLocation: [number, number] = [69.3451, 30.3753]; // Pakistan
      
      Geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const actualLocation: [number, number] = [longitude, latitude];
          setUserLocation(actualLocation);
          setIsGettingLocation(false);
          console.log('✅ User location obtained:', actualLocation);
        },
        (error) => {
          // A cold high-accuracy GPS fix can time out on physical devices. Retry
          // with the network provider before falling back to the default map view.
          if (error.code === 3 || error.code === 2) {
            console.warn('📍 Precise location unavailable; trying network location');
            Geolocation.getCurrentPosition(
              (position) => {
                const fallbackLocation: [number, number] = [
                  position.coords.longitude,
                  position.coords.latitude,
                ];
                setUserLocation(fallbackLocation);
                setIsGettingLocation(false);
                console.log('✅ Network location obtained:', fallbackLocation);
              },
              (fallbackError) => {
                console.warn('📍 Device location unavailable; using default map center', fallbackError.code);
                setUserLocation(defaultLocation);
                setIsGettingLocation(false);
              },
              {
                enableHighAccuracy: false,
                timeout: 15000,
                maximumAge: 300000,
              },
            );
            return;
          }

          console.warn('📍 Unable to get current position:', error.code);
          setIsGettingLocation(false);
          setUserLocation(defaultLocation);

          if (error.code === 1) {
            Alert.alert('Location Permission Required', 'Please enable location access in your device settings.');
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 30000,
          maximumAge: 60000
        }
      );
    } catch (error) {
      console.error('❌ Error getting user location:', error);
      setIsGettingLocation(false);
      // Fallback to default location
      const defaultLocation: [number, number] = [69.3451, 30.3753]; // Pakistan
      setUserLocation(defaultLocation);
    }
  };

  // Initialize Mapbox
  useEffect(() => {
    try {
      console.log('🗺️ Initializing Mapbox and getting user location...');
      initializeMapbox();
      getUserLocation();
    } catch (error) {
      console.error('Failed to initialize Mapbox:', error);
      Alert.alert('Error', 'Failed to initialize map');
    }
  }, []);

  // Resolve the employee's own assigned vehicle once, before fetching the fleet-wide
  // live-tracking feed, so the first fetch can be scoped down immediately.
  useEffect(() => {
    if (!isEmployee) {
      setEmployeeVehicleResolved(true);
      return;
    }
    let cancelled = false;
    employeeService
      .getMyVehicle()
      .then(res => {
        if (!cancelled) setEmployeeVehicleId(res?.vehicle?.id ?? null);
      })
      .catch(() => {
        if (!cancelled) setEmployeeVehicleId(null);
      })
      .finally(() => {
        if (!cancelled) setEmployeeVehicleResolved(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isEmployee]);

  // Fetch live tracking data
  useEffect(() => {
    const fetchLiveTrackingData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Matches web's live-tracking page: super admins have no clientId of
        // their own, so fall back to client 3 (see app/live-tracking/page.tsx).
        const clientId = Number(user?.clientId) || 3;
        const response = await apiService.get('/vehicles/live-tracking', { clientId });
        const liveTrackingData = response.data as any[];

        console.log('Live tracking data received:', liveTrackingData);

        const transformedVehicles: VehicleLiveData[] = liveTrackingData.map((vehicle: any) => ({
          id: vehicle.id,
          licensePlate: vehicle.licensePlate,
          status: vehicle.status,
          location: vehicle.location,
          speed: vehicle.speed,
          fuel: vehicle.fuel,
          battery: vehicle.battery,
          lastUpdated: vehicle.lastUpdated,
          ignition: vehicle.ignition,
          movement: vehicle.movement,
          altitude: vehicle.altitude,
          angle: vehicle.angle,
          gsmSignal: vehicle.gsmSignal,
          engineRpm: vehicle.engineRpm,
          coolantTemperature: vehicle.coolantTemperature,
          driver: vehicle.driver,
        }));

        const scopedVehicles = isEmployee
          ? transformedVehicles.filter(v => String(v.id) === String(employeeVehicleId))
          : transformedVehicles;

        setVehicles(scopedVehicles);
        setLastUpdated(new Date().toLocaleTimeString());

        if (!hasAutoFittedRef.current) {
          fitAllVehicles(scopedVehicles);
          hasAutoFittedRef.current = true;
        }
      } catch (err: any) {
        console.error('Error fetching live tracking data:', err);
        setError(err.message || 'Failed to fetch live tracking data');
      } finally {
        setLoading(false);
      }
    };

    if (user && employeeVehicleResolved) {
      fetchLiveTrackingData();
    }
  }, [user, employeeVehicleResolved, employeeVehicleId, isEmployee, retryKey]);

  // Socket integration for real-time updates
  useEffect(() => {
    if (!user) return;

    // Initialize socket connection
    socketService.initialize();

    // Subscribe to live tracking updates
    const unsubscribeLiveTracking = socketService.subscribe(socketConfig.events.liveTrackingUpdate, (data: LiveTrackingData) => {
      console.log('Received live tracking update:', data);
      
      // Parse latlng if coordinates are not present
      let coordinates = data.coordinates;
      if ((!coordinates || coordinates.length !== 2) && data.latlng) {
        const [latStr, lngStr] = data.latlng.split(',');
        if (latStr && lngStr) {
          // Mapbox expects [lng, lat]
          coordinates = [parseFloat(lngStr), parseFloat(latStr)];
        }
      }

      setVehicles(prevVehicles => {
        return prevVehicles.map(vehicle => {
          // Match vehicle by vehicleId or license plate
          if (data.vehicleId?.toString() === vehicle.id || 
              data.licensePlate === vehicle.licensePlate ||
              (!assignedOnly && coordinates && vehicle.location?.coordinates &&
               Math.abs(coordinates[0] - vehicle.location.coordinates[0]) < 0.001 &&
               Math.abs(coordinates[1] - vehicle.location.coordinates[1]) < 0.001)) {
            
            return {
              ...vehicle,
              location: {
                coordinates: coordinates || vehicle.location?.coordinates || [0, 0],
                address: data.address || vehicle.location?.address || 'Unknown location'
              },
              speed: data.speed || vehicle.speed || 0,
              fuel: data.fuelLevel || vehicle.fuel || 0,
              battery: data.batteryLevel || vehicle.battery || 0,
              lastUpdated: 'Just now',
              ignition: data.ignition || vehicle.ignition || 'ignition_off',
              movement: data.movement || vehicle.movement || 'movement_off',
              altitude: data.altitude || vehicle.altitude || 0,
              angle: data.angle || vehicle.angle || 0,
              gsmSignal: data.gsmSignal || vehicle.gsmSignal || '',
              engineRpm: data.engineRpm || vehicle.engineRpm || 0,
              coolantTemperature: data.coolantTemperature || vehicle.coolantTemperature || 0
            };
          }
          return vehicle;
        });
      });
      
      setLastUpdated(new Date().toLocaleTimeString());
    });

    // Subscribe to vehicle status updates
    const unsubscribeStatus = socketService.subscribe(socketConfig.events.vehicleStatusUpdate, (data: any) => {
      console.log('Received vehicle status update:', data);
      // Handle vehicle status updates if needed
    });

    // Subscribe to heartbeat for connection status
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
  }, [user, assignedOnly]);

  // Fallback polling for data refresh (less frequent since we have real-time updates)
  useEffect(() => {
    const interval = setInterval(() => {
      if (user && !socketConnected) {
        // Only poll if socket is not connected
        const fetchData = async () => {
          try {
            const clientId = Number(user?.clientId) || 3;
            const response = await apiService.get('/vehicles/live-tracking', { clientId });
            const liveTrackingData = response.data as any[];
            
            const transformedVehicles: VehicleLiveData[] = liveTrackingData.map((vehicle: any) => ({
              id: vehicle.id,
              licensePlate: vehicle.licensePlate,
              status: vehicle.status,
              location: vehicle.location,
              speed: vehicle.speed,
              fuel: vehicle.fuel,
              battery: vehicle.battery,
              lastUpdated: vehicle.lastUpdated,
              ignition: vehicle.ignition,
              movement: vehicle.movement,
              altitude: vehicle.altitude,
              angle: vehicle.angle,
              gsmSignal: vehicle.gsmSignal,
              engineRpm: vehicle.engineRpm,
              coolantTemperature: vehicle.coolantTemperature,
              driver: vehicle.driver,
            }));
            
            const scopedVehicles = isEmployee
              ? transformedVehicles.filter(v => String(v.id) === String(employeeVehicleId))
              : transformedVehicles;

            setVehicles(scopedVehicles);
            setLastUpdated(new Date().toLocaleTimeString());
          } catch (err) {
            console.error('Error refreshing live tracking data:', err);
          }
        };

        fetchData();
      }
    }, 60000); // Poll every 60 seconds only if socket is disconnected

    return () => clearInterval(interval);
  }, [user, socketConnected, isEmployee, employeeVehicleId]);

  // Filter vehicles based on search query
  const filteredVehicles = vehicles.filter((vehicle) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    return vehicle.licensePlate.toLowerCase().includes(query);
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return '#10b981';
      case 'idle':
        return '#f59e0b';
      case 'inactive':
        return '#6b7280';
      default:
        return '#6b7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return 'Active';
      case 'idle':
        return 'Idle';
      case 'inactive':
        return 'Offline';
      default:
        return 'Unknown';
    }
  };

  // Compute a center + zoom level that fits every vehicle with a valid location
  const fitAllVehicles = (vehicleList: VehicleLiveData[]) => {
    const coords = vehicleList
      .map(v => v.location?.coordinates)
      .filter((c): c is [number, number] => Array.isArray(c) && c.length === 2 && !(c[0] === 0 && c[1] === 0));

    if (coords.length === 0) return;

    let minLng = coords[0][0], maxLng = coords[0][0];
    let minLat = coords[0][1], maxLat = coords[0][1];
    coords.forEach(([lng, lat]) => {
      minLng = Math.min(minLng, lng);
      maxLng = Math.max(maxLng, lng);
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
    });

    const center: [number, number] = [(minLng + maxLng) / 2, (minLat + maxLat) / 2];
    const maxDiff = Math.max(maxLng - minLng, maxLat - minLat);

    let zoom = 8;
    if (maxDiff > 16) zoom = 3;
    else if (maxDiff > 8) zoom = 4.5;
    else if (maxDiff > 4) zoom = 5.5;
    else if (maxDiff > 2) zoom = 6.5;
    else if (maxDiff > 1) zoom = 7.5;
    // Never zoom in tighter than an "overview" level for the default all-vehicles view,
    // even if every vehicle happens to be clustered close together.

    defaultViewRef.current = { center, zoom };
    setCenterCoordinate(center);
    setCurrentZoom(zoom);
  };

  // Restore the zoomed-out, all-vehicles view (used when a search is cleared)
  const resetToAllVehiclesView = () => {
    if (defaultViewRef.current) {
      setCenterCoordinate(defaultViewRef.current.center);
      setCurrentZoom(defaultViewRef.current.zoom);
    }
    setSearchedVehicle(null);
    setSelectedVehicle(null);
  };

  // Handle map region change to track current center
  const handleCameraChanged = (event: any) => {
    try {
      console.log('Camera changed:', JSON.stringify(event, null, 2));
      
      if (event.properties && event.properties.center) {
        const currentCenter: [number, number] = event.properties.center;
        setMapCenter(currentCenter);
        console.log('Map center updated from camera change:', currentCenter);
      }
    } catch (error) {
      console.log('Error in handleCameraChanged:', error);
    }
  };

  const handleMapIdle = (event: any) => {
    try {
      console.log('Map idle:', JSON.stringify(event, null, 2));
      
      // Update the center coordinate when map stops moving
      if (mapCenter) {
        setCenterCoordinate(mapCenter);
        console.log('Map center finalized:', mapCenter);
      }
    } catch (error) {
      console.log('Error in handleMapIdle:', error);
    }
  };

  // Get current map center
  const getCurrentMapCenter = () => {
    // Use the stored map center which is updated by region change events
    return mapCenter;
  };

  // Zoom functions - preserve current map center
  const zoomIn = () => {
    const newZoom = Math.min(currentZoom + 1, 20);
    setCurrentZoom(newZoom);
    // Use current map center instead of user location
    const currentCenter = getCurrentMapCenter();
    setCenterCoordinate(currentCenter);
    console.log('Zoom in - using center:', currentCenter);
  };

  const zoomOut = () => {
    const newZoom = Math.max(currentZoom - 1, 1);
    setCurrentZoom(newZoom);
    // Use current map center instead of user location
    const currentCenter = getCurrentMapCenter();
    setCenterCoordinate(currentCenter);
    console.log('Zoom out - using center:', currentCenter);
  };

  // Search and zoom to vehicle
  const searchAndZoomToVehicle = () => {
    if (!searchQuery.trim()) return;
    
    const vehicle = filteredVehicles.find(v => 
      v.licensePlate.toLowerCase().includes(searchQuery.toLowerCase())
    );
    
    if (vehicle && vehicle.location?.coordinates) {
      setSearchedVehicle(vehicle.id);
      setSelectedVehicle(vehicle.id);
      setCenterCoordinate(vehicle.location.coordinates);
      setCurrentZoom(15);
      Alert.alert('Vehicle Found', `Zoomed to ${vehicle.licensePlate}`);
    } else {
      Alert.alert('Vehicle Not Found', 'No vehicle found with that license plate');
    }
  };

  // Go to user location
  const goToUserLocation = () => {
    console.log('📍 Location button pressed, current userLocation:', userLocation);
    
    if (userLocation) {
      setCenterCoordinate(userLocation);
      setCurrentZoom(12);
      console.log('✅ Moving to user location:', userLocation);
    } else {
      console.log('❌ No user location available, getting location...');
      // If no location is available, try to get it
      getUserLocation();
    }
  };

  const ConnectionStatus: React.FC = () => (
    <View style={styles.connectionStatus}>
      <View style={styles.statusItem}>
        {socketConnected ? (
          <WifiIcon color="#10b981" size={14} />
        ) : (
          <WifiOffIcon color="#ef4444" size={14} />
        )}
        <Text style={[styles.statusText, { color: colors.mutedForeground }]}>
          {socketConnected ? 'Live' : 'Offline'}
        </Text>
      </View>
      <View style={styles.statusItem}>
        <ClockIcon color={colors.mutedForeground} size={14} />
        <Text style={[styles.statusText, { color: colors.mutedForeground }]}>
          {lastUpdated}
        </Text>
      </View>
    </View>
  );

  const MapControls: React.FC = () => (
    <View style={[styles.mapControls, { backgroundColor: colors.card }]}>
      <View style={styles.mapControlsHeader}>
        <Text style={[styles.mapControlsTitle, { color: colors.foreground }]}>
          Map Controls
        </Text>
        <TouchableOpacity
          style={styles.closeControlsButton}
          onPress={() => setShowMapControls(false)}>
          <Text style={[styles.closeControlsText, { color: colors.mutedForeground }]}>✕</Text>
        </TouchableOpacity>
      </View>
      
      {/* Map Style Controls */}
      <View style={styles.mapStyleControls}>
        <TouchableOpacity
          style={[
            styles.mapStyleButton,
            { 
              backgroundColor: mapStyle === 'streets' ? '#911403' : '#6b7280',
              borderColor: mapStyle === 'streets' ? '#911403' : 'transparent'
            }
          ]}
          onPress={() => {
            setMapStyle('streets');
            console.log('🗺️ Map style changed to: streets');
          }}>
          <LayersIcon color="#ffffff" size={16} />
          <Text style={styles.mapStyleButtonText}>Map</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.mapStyleButton,
            { 
              backgroundColor: mapStyle === 'satellite' ? '#911403' : '#6b7280',
              borderColor: mapStyle === 'satellite' ? '#911403' : 'transparent'
            }
          ]}
          onPress={() => {
            setMapStyle('satellite');
            console.log('🛰️ Map style changed to: satellite');
          }}>
          <SatelliteIcon color="#ffffff" size={16} />
          <Text style={styles.mapStyleButtonText}>Sat</Text>
        </TouchableOpacity>
      </View>

      {/* Traffic Control */}
      <TouchableOpacity
        style={[
          styles.trafficButton,
          { 
            backgroundColor: showTraffic ? '#911403' : '#6b7280',
            borderColor: showTraffic ? '#911403' : 'transparent'
          }
        ]}
        onPress={() => {
          const newTrafficState = !showTraffic;
          setShowTraffic(newTrafficState);
          console.log('🚦 Traffic toggled:', newTrafficState ? 'ON' : 'OFF');
        }}>
        <TrafficIcon color="#ffffff" size={16} />
        <Text style={styles.trafficButtonText}>
          {showTraffic ? 'Hide' : 'Show'} Traffic
        </Text>
      </TouchableOpacity>

      {/* Vehicle Count */}
      <View style={styles.vehicleCountContainer}>
        <Text style={[styles.vehicleCountText, { color: colors.mutedForeground }]}>
          {filteredVehicles.length} vehicle{filteredVehicles.length !== 1 ? 's' : ''} on map
        </Text>
      </View>
    </View>
  );

  const VehicleDetailsModal: React.FC = () => {
    const selectedVehicleData = vehicles.find(v => v.id === selectedVehicle);
    
    return (
      <Modal
        visible={showVehicleDetails}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowVehicleDetails(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>
                Vehicle Details
              </Text>
              <TouchableOpacity
                onPress={() => setShowVehicleDetails(false)}
                style={styles.closeButton}>
                <Text style={[styles.closeButtonText, { color: colors.foreground }]}>✕</Text>
              </TouchableOpacity>
            </View>
            
            {selectedVehicleData && (
              <ScrollView style={styles.modalBody}>
                <Text style={[styles.detailLabel, { color: colors.foreground }]}>
                  License Plate: {selectedVehicleData.licensePlate}
                </Text>
                <Text style={[styles.detailLabel, { color: colors.foreground }]}>
                  Status: {getStatusText(selectedVehicleData.status)}
                </Text>
                {selectedVehicleData.driver && (
                  <>
                    <Text style={[styles.detailLabel, { color: colors.foreground }]}>
                      Driver: {selectedVehicleData.driver.name}
                    </Text>
                    <Text style={[styles.detailLabel, { color: colors.foreground }]}>
                      Phone: {selectedVehicleData.driver.phone}
                    </Text>
                  </>
                )}
                <Text style={[styles.detailLabel, { color: colors.foreground }]}>
                  Speed: {selectedVehicleData.speed} km/h
                </Text>
                <Text style={[styles.detailLabel, { color: colors.foreground }]}>
                  Fuel: {selectedVehicleData.fuel}%
                </Text>
                <Text style={[styles.detailLabel, { color: colors.foreground }]}>
                  Battery: {selectedVehicleData.battery}%
                </Text>
                {selectedVehicleData.location && (
                  <Text style={[styles.detailLabel, { color: colors.foreground }]}>
                    Location: {selectedVehicleData.location.address}
                  </Text>
                )}
                <Text style={[styles.detailLabel, { color: colors.foreground }]}>
                  Last Updated: {selectedVehicleData.lastUpdated}
                </Text>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Enhanced Header Section */}
      <View style={styles.enhancedHeader}>
        {/* Connection Status */}
        <View style={styles.connectionStatusContainer}>
          <ConnectionStatus />
        </View>

        {/* Search Box */}
        <View style={[styles.searchContainer, { backgroundColor: colors.card }]}>
          <View style={styles.searchInputContainer}>
            <SearchIcon color="#6b7280" size={18} />
            <TextInput
              style={[styles.searchInput, { color: colors.foreground }]}
              placeholder="Search vehicles by license plate..."
              placeholderTextColor={colors.mutedForeground}
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                if (!text.trim()) resetToAllVehiclesView();
              }}
              onSubmitEditing={searchAndZoomToVehicle}
              returnKeyType="search"
            />
            {searchQuery ? (
              <TouchableOpacity
                style={styles.clearButtonContainer}
                onPress={() => {
                  setSearchQuery('');
                  resetToAllVehiclesView();
                }}>
                <Text style={[styles.clearButton, { color: colors.mutedForeground }]}>✕</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity 
              style={[styles.searchButton, { backgroundColor: '#911403' }]}
              onPress={searchAndZoomToVehicle}>
              <SearchVehicleIcon color="#ffffff" size={16} />
            </TouchableOpacity>
          </View>
          {searchQuery ? (
            <View style={styles.searchResultsContainer}>
              <Text style={[styles.searchResults, { color: colors.mutedForeground }]}>
                Found {filteredVehicles.length} vehicle{filteredVehicles.length !== 1 ? 's' : ''}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Full Screen Map */}
      <View style={styles.fullScreenMapContainer}>
        <Mapbox.MapView
          ref={mapRef}
          style={styles.fullScreenMap}
          styleURL={mapStyle === 'satellite' ? Mapbox.StyleURL.Satellite : Mapbox.StyleURL.Street}
          onCameraChanged={handleCameraChanged}
          onMapIdle={handleMapIdle}
          onMapLoadingError={() => {
            console.error('Map error');
            Alert.alert('Map Error', 'Failed to load map');
          }}>
          
          {/* Traffic Layer - Render before camera so it appears below all markers */}
          {showTraffic && (
            <Mapbox.VectorSource
              id="traffic-source"
              url="mapbox://mapbox.mapbox-traffic-v1">
              <Mapbox.LineLayer
                id="traffic-layer"
                sourceLayerID="traffic"
                style={{
                  lineColor: [
                    'case',
                    ['==', ['get', 'congestion'], 'low'], '#10b981',
                    ['==', ['get', 'congestion'], 'moderate'], '#f59e0b',
                    ['==', ['get', 'congestion'], 'heavy'], '#ef4444',
                    ['==', ['get', 'congestion'], 'severe'], '#dc2626',
                    '#6b7280'
                  ],
                  lineWidth: 2,
                  lineOpacity: 0.8
                }}
              />
            </Mapbox.VectorSource>
          )}
          
          <Mapbox.Camera
            centerCoordinate={centerCoordinate}
            zoomLevel={currentZoom}
            animationDuration={1000}
          />

          {/* User Location Marker */}
          {userLocation && (
            <Mapbox.PointAnnotation
              id="user-location"
              coordinate={userLocation}
              onSelected={() => console.log('User location selected')}>
              <View style={[
                styles.userMarkerContainer,
                { 
                  backgroundColor: '#3b82f6',
                  borderColor: '#ffffff'
                }
              ]}>
                <View style={styles.userLocationDot} />
              </View>
              <Mapbox.Callout title="Your Location" />
            </Mapbox.PointAnnotation>
          )}

          {/* Vehicle Markers - Render after traffic layer so they appear on top */}
          {filteredVehicles.map((vehicle, index) => {
            if (!vehicle.location?.coordinates) return null;
            
            const statusColor = getStatusColor(vehicle.status);
            console.log(`🚗 Vehicle ${vehicle.licensePlate} - Status: ${vehicle.status}, Color: ${statusColor}`);
            
            return (
              <Mapbox.PointAnnotation
                key={`vehicle-${vehicle.id}-${index}`}
                id={`vehicle-${vehicle.id}-${index}`}
                coordinate={vehicle.location.coordinates}
                onSelected={() => setSelectedVehicle(vehicle.id)}>
                <View style={[
                  styles.markerContainer,
                  { 
                    backgroundColor: statusColor,
                    transform: [{ scale: selectedVehicle === vehicle.id ? 1.2 : 1 }]
                  }
                ]}>
                  <CarIcon color="#ffffff" size={20} />
                </View>
                <Mapbox.Callout title={vehicle.licensePlate} />
              </Mapbox.PointAnnotation>
            );
          })}
        </Mapbox.MapView>

        {/* Map Controls Overlay */}
        <TouchableOpacity
          style={styles.mapControlsToggle}
          onPress={() => setShowMapControls(!showMapControls)}>
          <LayersIcon color="#ffffff" size={20} />
        </TouchableOpacity>

        {showMapControls && <MapControls />}

        {/* Zoom Controls */}
        <View style={styles.zoomControls}>
          <TouchableOpacity
            style={[styles.zoomButton, { backgroundColor: colors.card }]}
            onPress={zoomIn}>
            <ZoomInIcon color="#9ca3af" size={20} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.zoomButton, { backgroundColor: colors.card }]}
            onPress={zoomOut}>
            <ZoomOutIcon color="#9ca3af" size={20} />
          </TouchableOpacity>
        </View>

        {/* User Location Button */}
        <TouchableOpacity
          style={[
            styles.locationButton, 
            { 
              backgroundColor: isGettingLocation ? colors.muted : colors.card,
              opacity: isGettingLocation ? 0.7 : 1
            }
          ]}
          onPress={goToUserLocation}
          disabled={isGettingLocation}
          accessibilityLabel="Go to my location"
          accessibilityHint="Centers the map on your current location">
          {isGettingLocation ? (
            <ActivityIndicator size="small" color="#9ca3af" />
          ) : (
            <LocationIcon color="#9ca3af" size={20} />
          )}
        </TouchableOpacity>

        {/* Loading Overlay */}
        {loading && (
          <View style={styles.mapLoadingOverlay}>
            <View style={styles.mapLoadingContent}>
              <ActivityIndicator size="large" color="#911403" />
              <Text style={[styles.mapLoadingText, { color: colors.foreground }]}>
                Loading vehicles...
              </Text>
            </View>
          </View>
        )}

        {/* Error Overlay */}
        {error && (
          <View style={styles.mapErrorOverlay}>
            <View style={styles.mapErrorContent}>
              <Text style={[styles.mapErrorText, { color: colors.destructive }]}>
                {error}
              </Text>
              <TouchableOpacity
                style={[styles.mapRetryButton, { backgroundColor: '#911403' }]}
                onPress={() => {
                  setError(null);
                  setRetryKey(key => key + 1);
                }}>
                <Text style={[styles.mapRetryButtonText, { color: '#ffffff' }]}>
                  Retry
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Empty State Overlay */}
        {!loading && !error && filteredVehicles.length === 0 && (
          <View style={styles.mapEmptyOverlay}>
            <View style={styles.mapEmptyContent}>
              <CarIcon color="#6b7280" size={48} />
              <Text style={[styles.mapEmptyText, { color: colors.foreground }]}>
                {isEmployee && !searchQuery ? 'No vehicle assigned' : 'No vehicles found'}
              </Text>
              <Text style={[styles.mapEmptySubtext, { color: colors.mutedForeground }]}>
                {searchQuery
                  ? 'Try a different search term'
                  : isEmployee
                    ? 'Your administrator has not assigned a vehicle to you yet.'
                    : 'Check your connection or try again later'}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Vehicle Details Modal */}
      <VehicleDetailsModal />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  enhancedHeader: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  connectionStatusContainer: {
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 4,
  },
  connectionStatus: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 12,
    marginLeft: 4,
  },
  searchContainer: {
    marginHorizontal: 0,
    marginBottom: 0,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 8,
    paddingVertical: 4,
  },
  clearButtonContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  searchResultsContainer: {
    marginTop: 8,
    paddingHorizontal: 4,
  },
  searchResults: {
    fontSize: 12,
    fontWeight: '500',
  },
  searchButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  fullScreenMapContainer: {
    flex: 1,
    position: 'relative',
  },
  fullScreenMap: {
    flex: 1,
  },
  markerContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 12,
    zIndex: 2000,
  },
  userMarkerContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
    zIndex: 1500,
  },
  userLocationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ffffff',
  },
  mapControlsToggle: {
    position: 'absolute',
    bottom: 80,
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#911403',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  zoomControls: {
    position: 'absolute',
    top: 60,
    right: 12,
    flexDirection: 'column',
    gap: 8,
    zIndex: 1000,
  },
  zoomButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  locationButton: {
    position: 'absolute',
    bottom: 80,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  mapControls: {
    position: 'absolute',
    bottom: 80,
    left: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
    minWidth: 140,
    zIndex: 999,
  },
  mapControlsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  mapControlsTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  closeControlsButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeControlsText: {
    fontSize: 12,
    fontWeight: '600',
  },
  mapStyleControls: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 8,
  },
  mapStyleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 4,
    gap: 2,
    minWidth: 60,
  },
  mapStyleButtonText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '500',
  },
  trafficButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 4,
    gap: 4,
  },
  trafficButtonText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '500',
  },
  vehicleCountContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  vehicleCountText: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  mapLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  mapLoadingContent: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  mapLoadingText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '500',
  },
  mapErrorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  mapErrorContent: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    maxWidth: width * 0.8,
  },
  mapErrorText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
    fontWeight: '500',
  },
  mapRetryButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  mapRetryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  mapEmptyOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  mapEmptyContent: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    maxWidth: width * 0.8,
  },
  mapEmptyText: {
    fontSize: 16,
    marginTop: 12,
    marginBottom: 4,
    fontWeight: '600',
  },
  mapEmptySubtext: {
    fontSize: 12,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width * 0.9,
    maxHeight: height * 0.8,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalBody: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 20,
  },
});

export default LiveTrackingScreen;
