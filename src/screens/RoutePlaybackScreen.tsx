import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Dimensions,
  Modal,
  Animated,
  TextInput,
  Platform,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { 
  vehicleService, 
  Vehicle,
  TimePeriod,
  CustomDateRange
} from '../services/vehicle.service';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Mapbox from '@rnmapbox/maps';

const { width, height } = Dimensions.get('window');

// Types
interface RouteEvent {
  id: string;
  type: string;
  time: string;
  timestamp: number;
  endTime?: string;
  endTimestamp?: number;
  description: string;
  location: string;
  coordinates: [number, number];
  endCoordinates?: [number, number];
  duration?: number;
  color: string;
  speed: number;
}

interface RoutePlaybackData {
  vehicle: {
    id: number;
    name: string;
    licensePlate: string;
    fuelEfficiency?: number;
    driver: {
      name: string;
      phone: string;
      email: string;
    } | null;
  };
  routePath: [number, number][];
  events: RouteEvent[];
  summary: {
    totalDistance: number;
    totalDuration: number;
    averageSpeed: number;
    maxSpeed: number;
    fuelConsumed: number;
    calculatedFuelConsumed?: number;
    startTime: Date;
    endTime: Date;
    totalRecords: number;
    distanceSource?: string;
    odometerStart?: number;
    odometerEnd?: number;
  };
}

interface PlaybackFilters {
  selectedVehicleId: string | null;
  startDateTime: string;
  endDateTime: string;
  compression: 'none' | 'medium' | 'high';
}

interface RoutePlaybackScreenProps {
  onBack: () => void;
  showFilter?: boolean;
  onFilterClose?: () => void;
}

// ==== Helper Functions ====
function haversine(a: [number, number], b: [number, number]): number {
  const R = 6371; // Earth's radius in km
  const toR = (d: number) => (d * Math.PI) / 180;
  const [lng1, lat1] = a, [lng2, lat2] = b;
  const φ1 = toR(lat1), φ2 = toR(lat2);
  const Δφ = toR(lat2 - lat1), Δλ = toR(lng2 - lng1);
  const h = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function calculateRouteDistance(coordinates: [number, number][]): number {
  if (coordinates.length < 2) return 0;
  let totalDistance = 0;
  for (let i = 1; i < coordinates.length; i++) {
    totalDistance += haversine(coordinates[i - 1], coordinates[i]);
  }
  return totalDistance;
}

function getEventColor(eventType: string): string {
  const colorMap: { [key: string]: string } = {
    // Critical/Danger Events - Red variants
    'SPEEDING': '#DC2626',           // Bright red
    'OVERSPEED': '#DC2626',          // Bright red
    'HARSH_BRAKING': '#B91C1C',      // Dark red
    'HARSH_ACCELERATION': '#EF4444', // Medium red
    'PANIC': '#7F1D1D',              // Very dark red
    'SOS': '#7F1D1D',                // Very dark red
    'ACCIDENT': '#991B1B',           // Dark red
    
    // Warning Events - Orange/Amber variants
    'GEOFENCE_ENTRY': '#EA580C',     // Orange
    'GEOFENCE_EXIT': '#DC2626',      // Red (more critical)
    'LOW_BATTERY': '#F59E0B',        // Amber
    'GPS_SIGNAL_LOST': '#D97706',    // Dark amber
    'MAINTENANCE_DUE': '#F97316',    // Orange
    'FUEL_LOW': '#F59E0B',           // Amber
    
    // Movement Events - Green variants
    'MOVEMENT': '#16A34A',           // Green
    'ENGINE_ON': '#15803D',          // Dark green
    'JOURNEY_START': '#22C55E',      // Light green
    'JOURNEY_END': '#16A34A',        // Green
    
    // Idle/Stop Events - Gray/Blue variants
    'IDLE': '#6B7280',               // Gray
    'ENGINE_OFF': '#4B5563',         // Dark gray
    'BREAK': '#3B82F6',              // Blue
    'STOP': '#1E40AF',               // Dark blue
    'PARKING': '#6366F1',            // Indigo
    'REST': '#8B5CF6',               // Purple
    
    // Traffic Events - Yellow variants
    'TRAFFIC_JAM': '#EAB308',        // Yellow
    'ROUTE_DEVIATION': '#CA8A04',    // Dark yellow
    
    // Maintenance Events - Purple variants
    'MAINTENANCE': '#A855F7',        // Purple
    'SERVICE_DUE': '#9333EA',        // Dark purple
    
    // Default fallback
    'DEFAULT': '#6B7280'             // Gray
  };
  
  return colorMap[eventType] || colorMap['DEFAULT'];
}

function getEventIcon(eventType: string): string {
  const iconMap: { [key: string]: string } = {
    // Critical/Danger Events
    'SPEEDING': 'warning',
    'OVERSPEED': 'warning',
    'HARSH_BRAKING': 'stop-circle',
    'HARSH_ACCELERATION': 'flash',
    'PANIC': 'shield',
    'SOS': 'shield',
    'ACCIDENT': 'warning',
    
    // Warning Events
    'GEOFENCE_ENTRY': 'navigate',
    'GEOFENCE_EXIT': 'navigate',
    'LOW_BATTERY': 'battery-half',
    'GPS_SIGNAL_LOST': 'location',
    'MAINTENANCE_DUE': 'construct',
    'FUEL_LOW': 'water',
    
    // Movement Events
    'MOVEMENT': 'car',
    'ENGINE_ON': 'power',
    'JOURNEY_START': 'play',
    'JOURNEY_END': 'stop',
    
    // Idle/Stop Events
    'IDLE': 'pause',
    'ENGINE_OFF': 'power',
    'BREAK': 'time',
    'STOP': 'square',
    'PARKING': 'car',
    'REST': 'bed',
    
    // Traffic Events
    'TRAFFIC_JAM': 'time',
    'ROUTE_DEVIATION': 'navigate',
    
    // Maintenance Events
    'MAINTENANCE': 'construct',
    'SERVICE_DUE': 'construct',
    
    // Default fallback
    'DEFAULT': 'alert-circle'
  };
  
  return iconMap[eventType] || iconMap['DEFAULT'];
}

// Summary and Events Tab Component
const SummaryAndEventsTab = ({ 
  playbackData, 
  colors, 
  showFilterPanel, 
  hasAppliedFilters 
}: {
  playbackData: RoutePlaybackData | null;
  colors: any;
  showFilterPanel: () => void;
  hasAppliedFilters: boolean;
}) => {
  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  if (!playbackData) {
    return (
      <View style={styles.tabPlaceholder}>
        <Ionicons name="list" size={64} color={colors.mutedForeground} />
        <Text style={[styles.tabPlaceholderTitle, { color: colors.foreground }]}>
          No Route Data Available
        </Text>
        <Text style={[styles.tabPlaceholderSubtitle, { color: colors.mutedForeground }]}>
          Select a vehicle and time period to view route summary and events
        </Text>
        {!hasAppliedFilters && (
          <TouchableOpacity 
            style={[styles.applyFiltersButton, { backgroundColor: '#911403', marginTop: 20 }]}
            onPress={showFilterPanel}
          >
            <Text style={styles.applyFiltersButtonText}>Apply Filters</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Journey Summary */}
      <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Journey Summary</Text>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Distance</Text>
            <Text style={[styles.summaryValue, { color: '#911403' }]}>
              {(playbackData.summary.totalDistance * 0.8).toFixed(2)} km
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Duration</Text>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>
              {formatDuration(playbackData.summary.totalDuration)}
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Avg Speed</Text>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>
              {playbackData.summary.averageSpeed.toFixed(1)} km/h
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Max Speed</Text>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>
              {playbackData.summary.maxSpeed.toFixed(1)} km/h
            </Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Fuel Used</Text>
            <Text style={[styles.summaryValue, { color: colors.foreground }]}>
              {playbackData.summary.fuelConsumed.toFixed(1)} L
            </Text>
          </View>
          {playbackData.events && playbackData.events.length > 0 && (
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Events</Text>
              <Text style={[styles.summaryValue, { color: colors.foreground }]}>
                {playbackData.events.length}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Vehicle Info */}
      <View style={[styles.infoCard, { backgroundColor: colors.card }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Vehicle Information</Text>
        <View style={styles.vehicleInfo}>
          <View style={styles.vehicleInfoItem}>
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Vehicle</Text>
            <Text style={[styles.infoValue, { color: colors.foreground }]}>
              {playbackData.vehicle.licensePlate}
            </Text>
          </View>
          {playbackData.vehicle.name && (
            <View style={styles.vehicleInfoItem}>
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Name</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>
                {playbackData.vehicle.name}
              </Text>
            </View>
          )}
          {playbackData.vehicle.driver && (
            <View style={styles.vehicleInfoItem}>
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>Driver</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>
                {playbackData.vehicle.driver.name}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Events List */}
      {playbackData.events && playbackData.events.length > 0 && (
        <View style={[styles.eventsCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Route Events</Text>
          <View style={styles.eventsList}>
            {playbackData.events.map((event, index) => (
              <View key={event.id || index} style={styles.eventItem}>
                <View style={[styles.eventIcon, { backgroundColor: event.color }]}>
                  <Ionicons name={getEventIcon(event.type) as any} size={16} color="white" />
                </View>
                <View style={styles.eventContent}>
                  <Text style={[styles.eventTitle, { color: colors.foreground }]}>
                    {event.type.replace(/_/g, ' ')}
                  </Text>
                  <Text style={[styles.eventDescription, { color: colors.mutedForeground }]}>
                    {event.description}
                  </Text>
                  <Text style={[styles.eventTime, { color: colors.mutedForeground }]}>
                    {new Date(event.time).toLocaleString()}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </ScrollView>
  );
};

// Map and Playback Tab Component
const MapAndPlaybackTab = ({ 
  playbackData, 
  colors, 
  isPlaying,
  currentPosition,
  currentTime,
  totalDuration,
  playbackSpeed,
  isAtEnd,
  is3DMode,
  cameraPosition,
  cameraBearing,
  zoomLevel,
  onPlay,
  onPause,
  onStop,
  onSeek,
  onSpeedChange,
  on3DModeToggle,
  onZoomIn,
  onZoomOut,
  showFilterPanel,
  hasAppliedFilters
}: {
  playbackData: RoutePlaybackData | null;
  colors: any;
  isPlaying: boolean;
  currentPosition: number;
  currentTime: number;
  totalDuration: number;
  playbackSpeed: number;
  isAtEnd: boolean;
  is3DMode: boolean;
  cameraPosition: [number, number] | null;
  cameraBearing: number;
  zoomLevel: number;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onSeek: (position: number) => void;
  onSpeedChange: (speed: number) => void;
  on3DModeToggle: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  showFilterPanel: () => void;
  hasAppliedFilters: boolean;
}) => {
  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!playbackData) {
    return (
      <View style={styles.tabPlaceholder}>
        <Ionicons name="map" size={64} color={colors.mutedForeground} />
        <Text style={[styles.tabPlaceholderTitle, { color: colors.foreground }]}>
          No Route Data Available
        </Text>
        <Text style={[styles.tabPlaceholderSubtitle, { color: colors.mutedForeground }]}>
          Select a vehicle and time period to view route playback
        </Text>
        {!hasAppliedFilters && (
          <TouchableOpacity 
            style={[styles.applyFiltersButton, { backgroundColor: '#911403', marginTop: 20 }]}
            onPress={showFilterPanel}
          >
            <Text style={styles.applyFiltersButtonText}>Apply Filters</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <View style={styles.mapTabContainer}>
      {/* Map Container */}
      <View style={styles.mapContainer}>
        {playbackData.routePath && playbackData.routePath.length > 0 ? (
          <Mapbox.MapView
            style={styles.map}
            styleURL={Mapbox.StyleURL.Street}
          >
            <Mapbox.Camera
              zoomLevel={is3DMode ? 16 : 14}
              centerCoordinate={cameraPosition || playbackData.routePath[0]}
              heading={is3DMode ? cameraBearing : 0}
              pitch={is3DMode ? 60 : 0}
              animationDuration={1000}
              minZoomLevel={10}
              maxZoomLevel={20}
            />
            
            {/* Route Line */}
            <Mapbox.ShapeSource
              id="routeSource"
              shape={{
                type: 'Feature',
                properties: {},
                geometry: {
                  type: 'LineString',
                  coordinates: playbackData.routePath
                }
              }}
            >
              <Mapbox.LineLayer
                id="routeLine"
                style={{
                  lineColor: '#911403',
                  lineWidth: 6,
                  lineOpacity: 0.9,
                  lineJoin: 'round',
                  lineCap: 'round',
                }}
              />
            </Mapbox.ShapeSource>

            {/* Vehicle Marker */}
            {playbackData.routePath.length > 0 && (
              <Mapbox.PointAnnotation
                id="vehicleMarker"
                coordinate={playbackData.routePath[Math.floor((currentPosition / 100) * (playbackData.routePath.length - 1))]}
              >
                <View style={styles.vehicleMarker}>
                  <Ionicons name="car" size={24} color="#ffffff" />
                </View>
              </Mapbox.PointAnnotation>
            )}

            {/* Event Markers */}
            {playbackData.events && playbackData.events.map((event, index) => (
              <Mapbox.PointAnnotation
                key={`event-${index}`}
                id={`event-${index}`}
                coordinate={event.coordinates}
              >
                <View style={[styles.eventMarker, { backgroundColor: event.color }]}>
                  <Ionicons name={getEventIcon(event.type) as any} size={14} color="#ffffff" />
                </View>
              </Mapbox.PointAnnotation>
            ))}
          </Mapbox.MapView>
        ) : (
          <View style={styles.mapPlaceholder}>
            <Ionicons name="map" size={64} color={colors.mutedForeground} />
            <Text style={[styles.mapPlaceholderTitle, { color: colors.foreground }]}>
              No Route Data Available
            </Text>
            <Text style={[styles.mapPlaceholderSubtitle, { color: colors.mutedForeground }]}>
              Select a vehicle and time period to view route playback
            </Text>
            {!hasAppliedFilters && (
              <TouchableOpacity 
                style={[styles.applyFiltersButton, { backgroundColor: '#911403', marginTop: 20 }]}
                onPress={showFilterPanel}
              >
                <Text style={styles.applyFiltersButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Zoom Controls */}
        {playbackData.routePath && playbackData.routePath.length > 0 && (
          <View style={styles.zoomControls}>
            <TouchableOpacity
              style={[styles.zoomButton, { backgroundColor: colors.card }]}
              onPress={onZoomIn}
            >
              <Ionicons name="add-circle" size={24} color={colors.foreground} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.zoomButton, { backgroundColor: colors.card }]}
              onPress={onZoomOut}
            >
              <Ionicons name="remove-circle" size={24} color={colors.foreground} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.zoomButton, { backgroundColor: is3DMode ? '#911403' : colors.card }]}
              onPress={on3DModeToggle}
            >
              <Ionicons 
                name={is3DMode ? "eye" : "eye-off"} 
                size={24} 
                color={is3DMode ? "white" : colors.foreground} 
              />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Playback Controls */}
      {playbackData.routePath && playbackData.routePath.length > 0 && (
        <View style={[styles.controlsContainer, { backgroundColor: colors.card }]}>
          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <Text style={[styles.timeText, { color: colors.foreground }]}>
              {formatTime(currentTime)}
            </Text>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { 
                    width: `${currentPosition}%`,
                    backgroundColor: '#911403'
                  }
                ]} 
              />
              <TouchableOpacity
                style={styles.progressThumb}
                onPress={(event) => {
                  const { locationX } = event.nativeEvent;
                  const progress = (locationX / width) * 100;
                  onSeek(progress);
                }}
              />
            </View>
            <Text style={[styles.timeText, { color: colors.foreground }]}>
              {formatTime(totalDuration)}
            </Text>
          </View>

          {/* Control Buttons */}
          <View style={styles.controlButtons}>
            <TouchableOpacity
              style={[styles.controlButton, { backgroundColor: '#911403' }]}
              onPress={onStop}
            >
              <Ionicons name="square" size={20} color="white" />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.controlButton, { backgroundColor: '#911403' }]}
              onPress={() => onSeek(Math.max(0, currentPosition - 10))}
            >
              <Ionicons name="chevron-back" size={20} color="white" />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.playButton, { backgroundColor: '#911403' }]}
              onPress={isPlaying ? onPause : onPlay}
            >
              <Ionicons 
                name={isPlaying ? "pause" : "play"} 
                size={24} 
                color="white" 
              />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.controlButton, { backgroundColor: '#911403' }]}
              onPress={() => onSeek(Math.min(100, currentPosition + 10))}
            >
              <Ionicons name="chevron-forward" size={20} color="white" />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.controlButton, { backgroundColor: '#911403' }]}
              onPress={() => onSpeedChange(playbackSpeed === 1 ? 2 : 1)}
            >
              <Text style={[styles.speedText, { color: "white" }]}>
                {playbackSpeed}x
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

export default function RoutePlaybackScreen({ onBack, showFilter, onFilterClose }: RoutePlaybackScreenProps) {
  // Debug: Log when showFilter prop changes
  console.log('🔍 RoutePlaybackScreen - showFilter prop:', showFilter);
  const { colors } = useTheme();
  const { user } = useAuth();
  
  // State
  const [playbackData, setPlaybackData] = useState<RoutePlaybackData | null>(null);
  const [loading, setLoading] = useState(false); // Changed to false - no loading on first load
  const [error, setError] = useState<string | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [activeTab, setActiveTab] = useState<'summary' | 'map'>('summary');
  const [filters, setFilters] = useState<PlaybackFilters>({
    selectedVehicleId: null,
    startDateTime: '',
    endDateTime: '',
    compression: 'medium'
  });
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [isVehicleDropdownOpen, setIsVehicleDropdownOpen] = useState(false);
  const [vehicleSearchQuery, setVehicleSearchQuery] = useState('');
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(false);
  
  // Date/Time Picker States
  const [isStartDatePickerOpen, setIsStartDatePickerOpen] = useState(false);
  const [isEndDatePickerOpen, setIsEndDatePickerOpen] = useState(false);
  const [selectedStartDate, setSelectedStartDate] = useState<Date>(new Date());
  const [selectedEndDate, setSelectedEndDate] = useState<Date>(new Date());
  
  // Custom Date/Time Picker States
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false);
  const [customPickerMode, setCustomPickerMode] = useState<'date' | 'time'>('date');
  const [customPickerTarget, setCustomPickerTarget] = useState<'start' | 'end'>('start');
  const [tempDate, setTempDate] = useState<Date>(new Date());
  
  // Refs for scrolling to current values
  const yearScrollViewRef = useRef<ScrollView>(null);
  const monthScrollViewRef = useRef<ScrollView>(null);
  const dayScrollViewRef = useRef<ScrollView>(null);
  const hourScrollViewRef = useRef<ScrollView>(null);
  const minuteScrollViewRef = useRef<ScrollView>(null);
  const ampmScrollViewRef = useRef<ScrollView>(null);
  
  // Selection state for quick options
  const isTodaySelected = useMemo(() => {
    if (!filters.startDateTime) return false;
    const selected = new Date(filters.startDateTime);
    const today = new Date();
    return selected.getDate() === today.getDate() && 
           selected.getMonth() === today.getMonth() && 
           selected.getFullYear() === today.getFullYear() &&
           selected.getHours() === 0 && selected.getMinutes() === 0;
  }, [filters.startDateTime]);

  const isYesterdaySelected = useMemo(() => {
    if (!filters.startDateTime) return false;
    const selected = new Date(filters.startDateTime);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return selected.getDate() === yesterday.getDate() && 
           selected.getMonth() === yesterday.getMonth() && 
           selected.getFullYear() === yesterday.getFullYear() &&
           selected.getHours() === 0 && selected.getMinutes() === 0;
  }, [filters.startDateTime]);

  const isLastWeekSelected = useMemo(() => {
    if (!filters.startDateTime) return false;
    const selected = new Date(filters.startDateTime);
    const lastWeek = new Date();
    lastWeek.setDate(lastWeek.getDate() - 7);
    return selected.getDate() === lastWeek.getDate() && 
           selected.getMonth() === lastWeek.getMonth() && 
           selected.getFullYear() === lastWeek.getFullYear() &&
           selected.getHours() === 0 && selected.getMinutes() === 0;
  }, [filters.startDateTime]);

  // End date selection states
  const isEndNowSelected = useMemo(() => {
    if (!filters.endDateTime) return false;
    const selected = new Date(filters.endDateTime);
    const now = new Date();
    return Math.abs(selected.getTime() - now.getTime()) < 60000; // Within 1 minute
  }, [filters.endDateTime]);

  const isEndTodaySelected = useMemo(() => {
    if (!filters.endDateTime) return false;
    const selected = new Date(filters.endDateTime);
    const today = new Date();
    return selected.getDate() === today.getDate() && 
           selected.getMonth() === today.getMonth() && 
           selected.getFullYear() === today.getFullYear() &&
           selected.getHours() === 23 && selected.getMinutes() === 59;
  }, [filters.endDateTime]);

  const isEndYesterdaySelected = useMemo(() => {
    if (!filters.endDateTime) return false;
    const selected = new Date(filters.endDateTime);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return selected.getDate() === yesterday.getDate() && 
           selected.getMonth() === yesterday.getMonth() && 
           selected.getFullYear() === yesterday.getFullYear() &&
           selected.getHours() === 23 && selected.getMinutes() === 59;
  }, [filters.endDateTime]);
  const [fetchProgress, setFetchProgress] = useState({
    currentPage: 0,
    totalPages: 0,
    recordsFetched: 0,
    isFetching: false
  });
  const [hasAppliedFilters, setHasAppliedFilters] = useState(false); // Track if filters have been applied
  
  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPosition, setCurrentPosition] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isAtEnd, setIsAtEnd] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(12);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [currentDistance, setCurrentDistance] = useState(0);
  const [is3DMode, setIs3DMode] = useState(true);
  const [cameraPosition, setCameraPosition] = useState<[number, number] | null>(null);
  const [cameraBearing, setCameraBearing] = useState(0);
  const [routeDistance, setRouteDistance] = useState(0);
  const [mapRouteDistance, setMapRouteDistance] = useState(0);
  
  // Animation refs
  const animationRef = useRef<NodeJS.Timeout | null>(null);
  
  // Animation values
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Load vehicles on mount
  useEffect(() => {
    loadVehicles();
  }, []);

  // Handle filter show from main header
  // useEffect(() => {
  //   if (showFilter) {
  //     showFilterPanel();
  //     onFilterClose?.();
  //   }
  // }, [showFilter, onFilterClose]);

  // Filter vehicles based on search query
  const filteredVehicles = useMemo(() => {
    if (!vehicleSearchQuery.trim()) {
      return vehicles;
    }
    return vehicles.filter(vehicle => 
      vehicle.licensePlate.toLowerCase().includes(vehicleSearchQuery.toLowerCase()) ||
      (vehicle.name && vehicle.name.toLowerCase().includes(vehicleSearchQuery.toLowerCase()))
    );
  }, [vehicles, vehicleSearchQuery]);

  const loadVehicles = async () => {
    try {
      if (!user?.clientId) {
        console.error('No client ID available');
        return;
      }
      setIsLoadingVehicles(true);
      console.log('Loading vehicles for client ID:', user.clientId);
      const clientVehicles = await vehicleService.getClientVehicles(Number(user.clientId));
      console.log('Loaded vehicles:', clientVehicles.length, clientVehicles);
      
      // If no vehicles from API, add some test vehicles for debugging
      if (!clientVehicles || clientVehicles.length === 0) {
        console.log('No vehicles from API, adding test vehicles');
        const testVehicles: Vehicle[] = [
          {
            id: '1',
            licensePlate: 'ABC-123',
            name: 'Test Vehicle 1',
            status: 'active' as const,
            type: 'car'
          },
          {
            id: '2',
            licensePlate: 'XYZ-789',
            name: 'Test Vehicle 2',
            status: 'active' as const,
            type: 'truck'
          }
        ];
        setVehicles(testVehicles);
      } else {
        setVehicles(clientVehicles);
      }
    } catch (error) {
      console.error('Error loading vehicles:', error);
      // Add test vehicles on error for debugging
      const testVehicles: Vehicle[] = [
        {
          id: '1',
          licensePlate: 'ABC-123',
          name: 'Test Vehicle 1',
          status: 'active' as const,
          type: 'car'
        },
        {
          id: '2',
          licensePlate: 'XYZ-789',
          name: 'Test Vehicle 2',
          status: 'active' as const,
          type: 'truck'
        }
      ];
      setVehicles(testVehicles);
    } finally {
      setIsLoadingVehicles(false);
    }
  };

  // Fetch all playback pages like frontend does
  const fetchAllPlaybackPages = async (
    vehicleId: string,
    params: Record<string, any>,
    onProgress?: (currentPage: number, totalPages: number, recordsFetched: number) => void
  ): Promise<{ allSensorData: any[], allEvents: RouteEvent[], summary: any, firstPageData: any }> => {
    let page = 1;
    let allSensorData: any[] = [];
    let allEvents: RouteEvent[] = [];
    let totalPages = 1;
    let summary = null;
    let firstPageData = null;

    while (page <= totalPages && page <= 30) {
      const { page: _, limit: __, ...cleanParams } = params;
      const apiParams = { 
        ...cleanParams, 
        page, 
        limit: 1000, 
        compression: params.compression || 'medium' 
      };

      console.log(`🔍 Fetching page ${page} with params:`, apiParams);

      const data = await vehicleService.getOptimizedRoutePlaybackData(vehicleId, {
        startDate: cleanParams.startDate,
        endDate: cleanParams.endDate,
        includeEvents: cleanParams.includeEvents,
        compression: apiParams.compression,
        page: apiParams.page,
        limit: apiParams.limit
      });
      
      if (!data) {
        throw new Error(`No data for page ${page}`);
      }

      if (!firstPageData) {
        firstPageData = data;
        summary = data.summary;
      }

      if (data.sensorData) {
        allSensorData = allSensorData.concat(data.sensorData);
      }

      if (data.events) {
        allEvents = allEvents.concat(data.events.map((e: any, idx: number) => ({
          ...e,
          id: e.id || `event_${page}_${idx}_${e.type.toLowerCase()}_${e.timestamp}`
        })));
      }

      if (data.pagination) {
        totalPages = data.pagination.totalPages || 1;
        page = (data.pagination.page || page) + 1;
        onProgress && onProgress(data.pagination.page, totalPages, allSensorData.length + allEvents.length);
      } else {
        break;
      }

      // Small delay between requests like frontend
      await new Promise(resolve => setTimeout(resolve, 80));
    }

    return { allSensorData, allEvents, summary, firstPageData };
  };

  // Generate event coordinates like frontend
  const generateEventCoordinates = (
    events: RouteEvent[],
    routePath: [number, number][],
    startTime: number,
    endTime: number
  ): RouteEvent[] => {
    return events.map((event) => {
      const eventTime = event.timestamp;
      const totalDuration = endTime - startTime;
      const eventProgress = (eventTime - startTime) / totalDuration;
      const routeIndex = Math.floor(eventProgress * (routePath.length - 1));
      const coordinates = routePath[routeIndex] || routePath[0] || [0, 0];

      return { ...event, coordinates };
    });
  };

  // Fetch route playback data with complete frontend pattern
  const fetchPlaybackData = async () => {
    if (!filters.selectedVehicleId || !filters.startDateTime || !filters.endDateTime) {
      Alert.alert('Missing Filters', 'Please select a vehicle and date range before loading data.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setFetchProgress({ currentPage: 0, totalPages: 0, recordsFetched: 0, isFetching: true });

      const params = {
        startDate: filters.startDateTime + ":00",
        endDate: filters.endDateTime + ":00",
        includeEvents: true,
        compression: filters.compression,
        page: 1,
        limit: 1000
      };

      console.log('🔍 Debug - Date formats being sent to API:');
      console.log('filters.startDateTime:', filters.startDateTime);
      console.log('filters.endDateTime:', filters.endDateTime);
      console.log('params.startDate:', params.startDate);
      console.log('params.endDate:', params.endDate);

      if (!filters.selectedVehicleId) {
        throw new Error('Vehicle ID is required');
      }

      // Fetch all pages like frontend
      const { allSensorData, allEvents, summary, firstPageData } = await fetchAllPlaybackPages(
        filters.selectedVehicleId!,
        params,
        (currentPage, totalPages, recordsFetched) => {
          setFetchProgress({ currentPage, totalPages, recordsFetched, isFetching: true });
        }
      );

      console.log('🔍 Raw API Response - All Pages:', {
        sensorDataCount: allSensorData.length,
        eventsCount: allEvents.length,
        summary: summary
      });

      if (firstPageData) {
        // Process sensor data like frontend does
        const allCoordinates = allSensorData
          ?.map(data => data.location?.coordinates)
          .filter(coord => 
            Array.isArray(coord) && 
            coord.length === 2 && 
            typeof coord[0] === "number" && 
            typeof coord[1] === "number"
          ) || [];

        console.log('🔍 Processed coordinates:', {
          totalCoordinates: allCoordinates.length,
          firstCoordinate: allCoordinates[0],
          lastCoordinate: allCoordinates[allCoordinates.length - 1]
        });

        // Calculate fuel consumption based on vehicle fuel efficiency
        let calculatedFuelConsumed = undefined;
        let vehicleFuelEfficiency = undefined;
        
        try {
          const vehicleData = await vehicleService.getVehicleById(Number(filters.selectedVehicleId!));
          const fuelEfficiency = (vehicleData as any).fuelEfficiency;
          vehicleFuelEfficiency = fuelEfficiency;
          
          if (fuelEfficiency && fuelEfficiency > 0) {
            const routeDistance = calculateRouteDistance(allCoordinates);
            calculatedFuelConsumed = routeDistance / fuelEfficiency;
            console.log('🔋 Fuel consumption calculation:', {
              routeDistance: routeDistance.toFixed(2),
              fuelEfficiency: fuelEfficiency,
              calculatedFuelConsumed: calculatedFuelConsumed.toFixed(2)
            });
          }
        } catch (error) {
          console.log('⚠️ Could not fetch vehicle fuel efficiency:', error);
        }

        // Generate event coordinates like frontend
        const startTime = summary?.startTime ? new Date(summary.startTime).getTime() : Date.now();
        const endTime = summary?.endTime ? new Date(summary.endTime).getTime() : Date.now();
        const eventsWithCoords = generateEventCoordinates(allEvents, allCoordinates, startTime, endTime);

        setPlaybackData({
          ...firstPageData,
          vehicle: {
            ...firstPageData.vehicle,
            fuelEfficiency: vehicleFuelEfficiency
          },
          routePath: allCoordinates,
          events: eventsWithCoords,
          summary: {
            ...summary,
            calculatedFuelConsumed
          }
        });

        setRouteDistance(calculateRouteDistance(allCoordinates));
        setMapRouteDistance(calculateRouteDistance(allCoordinates));

        const duration = summary?.totalDuration || 0;
        console.log('⏱️ Setting total duration', {
          summaryDuration: summary?.totalDuration,
          finalDuration: duration,
          summaryExists: !!summary
        });
        setTotalDuration(duration);
        setLoading(false);
        setFetchProgress(f => ({ ...f, isFetching: false }));
      }
    } catch (error) {
      console.error('❌ Error fetching playback data:', error);
      setError("Unable to load journey data. Please try again or check your filters.");
      setLoading(false);
      setFetchProgress(f => ({ ...f, isFetching: false }));
    }
  };

  // Playback controls
  const play = () => {
    console.log('🎮 Play button pressed');
    console.log('📊 Current state:', {
      hasRouteData: !!playbackData?.routePath?.length,
      routeLength: playbackData?.routePath?.length || 0,
      isPlaying,
      currentPosition,
      isAtEnd,
      totalDuration
    });

    if (!playbackData?.routePath?.length) {
      console.log('❌ Cannot play - no route data');
      return;
    }

    if (isAtEnd) {
      console.log('🔄 Resetting from end position');
      setCurrentPosition(0);
      setCurrentTime(0);
      setIsAtEnd(false);
    }

    if (animationRef.current) {
      clearTimeout(animationRef.current);
      animationRef.current = null;
    }

    console.log('▶️ Starting playback');
    setIsPlaying(true);
    animateVehicle();
  };

  const pause = () => {
    console.log('⏸️ Pause button pressed');
    setIsPlaying(false);
    if (animationRef.current) {
      clearTimeout(animationRef.current);
      animationRef.current = null;
    }
  };

  const stop = () => {
    console.log('⏹️ Stop button pressed');
    setIsPlaying(false);
    setCurrentPosition(0);
    setCurrentTime(0);
    setIsAtEnd(false);
    if (animationRef.current) {
      clearTimeout(animationRef.current);
      animationRef.current = null;
    }
  };

  const seek = (position: number) => {
    const newPosition = Math.max(0, Math.min(100, position));
    console.log('🎯 Seeking to position:', newPosition);
    setCurrentPosition(newPosition);
    
    // Update camera position
    updateCamera(newPosition);
    
    if (playbackData?.routePath?.length) {
      const index = Math.floor((newPosition / 100) * (playbackData.routePath.length - 1));
      const coordinates = playbackData.routePath[index];
      console.log('📍 Updated marker position:', coordinates);
    }
  };

  const animateVehicle = () => {
    if (!playbackData?.routePath?.length) {
      console.log('❌ No route data for animation');
      return;
    }

    if (isAtEnd) {
      console.log('🏁 Animation stopped - reached end');
      return;
    }

    const animate = () => {
      if (!isPlaying) {
        console.log('⏸️ Animation paused');
        return;
      }

      if (isAtEnd) {
        console.log('🏁 Animation stopped - reached end');
        return;
      }

      setCurrentPosition(prev => {
        const newPosition = prev + (playbackSpeed * 0.2); // Slower animation
        console.log('📈 Position update:', { prev, newPosition, playbackSpeed });
        
        if (newPosition >= 100) {
          console.log('🏁 Reached end of route');
          setIsAtEnd(true);
          setIsPlaying(false);
          return 100;
        }
        
        // Update camera position
        updateCamera(newPosition);
        
        return newPosition;
      });

      animationRef.current = setTimeout(animate, 100); // Slower updates
    };

    console.log('🎬 Starting animation loop');
    animate();
  };

  const zoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 1, 20));
  };

  const zoomOut = () => {
    setZoomLevel(prev => Math.max(prev - 1, 8));
  };

  // Calculate bearing between two points
  const calculateBearing = (start: [number, number], end: [number, number]): number => {
    const toRad = (deg: number) => deg * Math.PI / 180;
    const toDeg = (rad: number) => rad * 180 / Math.PI;
    
    const startLng = toRad(start[0]);
    const startLat = toRad(start[1]);
    const endLng = toRad(end[0]);
    const endLat = toRad(end[1]);
    
    const dLng = endLng - startLng;
    const y = Math.sin(dLng) * Math.cos(endLat);
    const x = Math.cos(startLat) * Math.sin(endLat) - Math.sin(startLat) * Math.cos(endLat) * Math.cos(dLng);
    
    let bearing = toDeg(Math.atan2(y, x));
    return (bearing + 360) % 360;
  };

  // Update camera position and bearing
  const updateCamera = (position: number) => {
    if (!playbackData?.routePath?.length) return;
    
    const totalPoints = playbackData.routePath.length;
    const currentIndex = Math.floor((position / 100) * (totalPoints - 1));
    const clampedIndex = Math.min(Math.max(currentIndex, 0), totalPoints - 1);
    
    const currentCoord = playbackData.routePath[clampedIndex];
    setCameraPosition(currentCoord);
    
    // Calculate bearing to next point for smooth camera movement
    if (clampedIndex < totalPoints - 1) {
      const nextCoord = playbackData.routePath[clampedIndex + 1];
      const bearing = calculateBearing(currentCoord, nextCoord);
      setCameraBearing(bearing);
    }
  };

  // Format time
  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Format duration
  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  // Filter panel animation - bottom modal
  const showFilterPanel = () => {
    setIsFilterPanelOpen(true);
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const openVehicleDropdown = () => {
    // Load vehicles if not already loaded
    if (vehicles.length === 0) {
      loadVehicles();
    }
    setIsVehicleDropdownOpen(true);
    setVehicleSearchQuery(''); // Clear search when opening
  };

  const closeVehicleDropdown = () => {
    setIsVehicleDropdownOpen(false);
    setVehicleSearchQuery(''); // Clear search when closing
  };

  // Date/Time Picker Functions
  const openStartDatePicker = () => {
    setIsStartDatePickerOpen(true);
  };

  const closeStartDatePicker = () => {
    setIsStartDatePickerOpen(false);
  };

  const openEndDatePicker = () => {
    setIsEndDatePickerOpen(true);
  };

  const closeEndDatePicker = () => {
    setIsEndDatePickerOpen(false);
  };

  // Custom Date/Time Picker Functions
  const openCustomDatePicker = (target: 'start' | 'end', mode: 'date' | 'time') => {
    setCustomPickerTarget(target);
    setCustomPickerMode(mode);
    
    // Set default to current date/time if no selection exists
    const currentDate = new Date();
    const existingDate = target === 'start' ? selectedStartDate : selectedEndDate;
    
    // If no date is selected or it's a new selection, use current date/time
    if (!filters[target === 'start' ? 'startDateTime' : 'endDateTime'] || 
        (existingDate.getTime() === new Date(0).getTime())) {
      setTempDate(currentDate);
    } else {
      setTempDate(existingDate);
    }
    
    setShowCustomDatePicker(true);
  };

  const closeCustomDatePicker = () => {
    setShowCustomDatePicker(false);
  };

  const handleCustomDateChange = (newDate: Date) => {
    setTempDate(newDate);
  };

  const confirmCustomDateChange = () => {
    if (customPickerTarget === 'start') {
      handleStartDateChange(tempDate);
    } else {
      handleEndDateChange(tempDate);
    }
    closeCustomDatePicker();
  };

  const handleStartDateChange = (date: Date) => {
    setSelectedStartDate(date);
    const formattedDate = date.toISOString().slice(0, 16);
    console.log('🔍 Debug - handleStartDateChange:');
    console.log('Original date:', date.toISOString());
    console.log('Formatted date:', formattedDate);
    setFilters(prev => ({
      ...prev,
      startDateTime: formattedDate
    }));
  };

  const handleEndDateChange = (date: Date) => {
    setSelectedEndDate(date);
    const formattedDate = date.toISOString().slice(0, 16);
    console.log('🔍 Debug - handleEndDateChange:');
    console.log('Original date:', date.toISOString());
    console.log('Formatted date:', formattedDate);
    setFilters(prev => ({
      ...prev,
      endDateTime: formattedDate
    }));
  };

  const formatDateTime = (date: Date) => {
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTimeOnly = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const closeNativePickers = () => {
    setShowCustomDatePicker(false);
  };

  const hideFilterPanel = () => {
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setIsFilterPanelOpen(false);
      onFilterClose?.();
    });
  };

  // Apply filters
  const applyFilters = () => {
    console.log('🔍 applyFilters called with filters:', filters);
    hideFilterPanel();
    fetchPlaybackData(); // Only call API when user explicitly applies filters
  };

  // Handle showFilter prop from parent component
  useEffect(() => {
    if (showFilter) {
      console.log('🔍 showFilter prop is true, opening filter panel');
      showFilterPanel();
    } else if (isFilterPanelOpen) {
      console.log('🔍 showFilter prop is false, closing filter panel');
      hideFilterPanel();
    }
  }, [showFilter]);

  // Hide filter panel when data is loaded
  useEffect(() => {
    if (playbackData && isFilterPanelOpen) {
      console.log('🔍 Hiding filter panel after data loaded');
      hideFilterPanel();
    }
  }, [playbackData]);

  // Load vehicles when filter panel opens
  useEffect(() => {
    if (isFilterPanelOpen && vehicles.length === 0) {
      console.log('🔍 Loading vehicles for filter panel');
      loadVehicles();
    }
  }, [isFilterPanelOpen]);

  // Start animation when isPlaying becomes true
  useEffect(() => {
    if (isPlaying && playbackData?.routePath?.length && !isAtEnd) {
      console.log('🎬 Starting animation from useEffect');
      animateVehicle();
    }
  }, [isPlaying]);

  // Update current time when position changes
  useEffect(() => {
    if (totalDuration > 0 && playbackData?.routePath?.length) {
      const newTime = (currentPosition / 100) * totalDuration;
      const clampedTime = Math.min(Math.max(newTime, 0), totalDuration);
      console.log('⏰ Time update:', { currentPosition, totalDuration, newTime, clampedTime });
      setCurrentTime(clampedTime);
    }
  }, [currentPosition, totalDuration, playbackData?.routePath?.length]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
      }
    };
  }, []);

  // Remove automatic API call - only call when user applies filters
  // useEffect(() => {
  //   if (filters.selectedVehicleId && filters.startDateTime && filters.endDateTime) {
  //     fetchPlaybackData();
  //   }
  // }, [filters]);

  if (loading && !playbackData) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#911403" />
        <Text style={[styles.loadingText, { color: colors.foreground }]}>
          Loading route playback...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Tab Navigation */}
      {playbackData && (
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'summary' && { backgroundColor: '#911403' }
            ]}
            onPress={() => setActiveTab('summary')}
          >
            <Ionicons 
              name="list" 
              size={20} 
              color={activeTab === 'summary' ? 'white' : colors.foreground} 
            />
            <Text style={[
              styles.tabText,
              { color: activeTab === 'summary' ? 'white' : colors.foreground }
            ]}>
              Summary & Events
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'map' && { backgroundColor: '#911403' }
            ]}
            onPress={() => setActiveTab('map')}
          >
            <Ionicons 
              name="map" 
              size={20} 
              color={activeTab === 'map' ? 'white' : colors.foreground} 
            />
            <Text style={[
              styles.tabText,
              { color: activeTab === 'map' ? 'white' : colors.foreground }
            ]}>
              Map & Playback
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Tab Content */}
      {activeTab === 'summary' ? (
        <SummaryAndEventsTab 
          playbackData={playbackData}
          colors={colors}
          showFilterPanel={showFilterPanel}
          hasAppliedFilters={hasAppliedFilters}
        />
      ) : (
        <MapAndPlaybackTab 
          playbackData={playbackData}
          colors={colors}
          isPlaying={isPlaying}
          currentPosition={currentPosition}
          currentTime={currentTime}
          totalDuration={totalDuration}
          playbackSpeed={playbackSpeed}
          isAtEnd={isAtEnd}
          is3DMode={is3DMode}
          cameraPosition={cameraPosition}
          cameraBearing={cameraBearing}
          zoomLevel={zoomLevel}
          onPlay={play}
          onPause={pause}
          onStop={stop}
          onSeek={seek}
          onSpeedChange={setPlaybackSpeed}
          on3DModeToggle={() => setIs3DMode(!is3DMode)}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          showFilterPanel={showFilterPanel}
          hasAppliedFilters={hasAppliedFilters}
        />
      )}

      {/* Loading Overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#911403" />
          <Text style={[styles.loadingText, { color: colors.foreground }]}>
            Loading route data...
          </Text>
        </View>
      )}

      {/* Filter Panel Modal - Bottom Sheet */}
      <Modal
        visible={isFilterPanelOpen}
        transparent={true}
        animationType="slide"
        onRequestClose={hideFilterPanel}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.filterPanel,
              {
                transform: [{
                  translateY: slideAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [height, 0],
                  }),
                }],
                backgroundColor: colors.card,
              },
            ]}
          >
            {/* Filter Panel Header */}
            <View style={[styles.filterPanelHeader, { backgroundColor: '#911403' }]}>
              <View style={styles.filterPanelTitleRow}>
                <Ionicons name="filter" size={20} color="#ffffff" />
                <Text style={styles.filterPanelTitle}>Route Playback Filters</Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={hideFilterPanel}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Filter Panel Content */}
            <ScrollView style={styles.filterPanelContent} showsVerticalScrollIndicator={false}>

              {/* Vehicle Selection */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: colors.foreground }]}>
                  Vehicle
                </Text>
                <TouchableOpacity
                  style={[styles.dropdownContainer, { backgroundColor: colors.background, borderColor: colors.border }]}
                  onPress={openVehicleDropdown}
                >
                  <View style={styles.dropdownContent}>
                    <View style={styles.dropdownLeftContent}>
                      <Ionicons name="car" size={16} color={colors.mutedForeground} />
                      <Text style={[styles.dropdownText, { color: filters.selectedVehicleId ? colors.foreground : colors.mutedForeground }]}>
                        {filters.selectedVehicleId 
                          ? vehicles.find(v => v.id.toString() === filters.selectedVehicleId)?.licensePlate || 'Select Vehicle'
                          : 'Select Vehicle'
                        }
                      </Text>
                    </View>
                    <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
                  </View>
                </TouchableOpacity>
              </View>

              {/* Date Range */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: colors.foreground }]}>
                  Date & Time Range
                </Text>
                <View style={styles.dateInputContainer}>
                  <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>
                    Start Date & Time
                  </Text>
                  <TouchableOpacity
                    style={[styles.dateInput, { 
                      backgroundColor: colors.background, 
                      borderColor: colors.border,
                      shadowColor: colors.foreground,
                    }]}
                    onPress={openStartDatePicker}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="calendar" size={16} color={colors.mutedForeground} />
                    <Text style={[styles.dateInputText, { color: filters.startDateTime ? colors.foreground : colors.mutedForeground }]}>
                      {filters.startDateTime 
                        ? formatDateTime(new Date(filters.startDateTime))
                        : 'Select start date & time'
                      }
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} style={{ marginLeft: 'auto' }} />
                  </TouchableOpacity>
                </View>
                <View style={styles.dateInputContainer}>
                  <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>
                    End Date & Time
                  </Text>
                  <TouchableOpacity
                    style={[styles.dateInput, { 
                      backgroundColor: colors.background, 
                      borderColor: colors.border,
                      shadowColor: colors.foreground,
                    }]}
                    onPress={openEndDatePicker}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="calendar" size={16} color={colors.mutedForeground} />
                    <Text style={[styles.dateInputText, { color: filters.endDateTime ? colors.foreground : colors.mutedForeground }]}>
                      {filters.endDateTime 
                        ? formatDateTime(new Date(filters.endDateTime))
                        : 'Select end date & time'
                      }
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} style={{ marginLeft: 'auto' }} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Compression */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: colors.foreground }]}>
                  Data Compression
                </Text>
                {[
                  { value: 'none', label: 'None', description: 'Full data (slowest)' },
                  { value: 'medium', label: 'Medium', description: 'Balanced (recommended)' },
                  { value: 'high', label: 'High', description: 'Maximum compression (fastest)' }
                ].map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.compressionOption,
                      {
                        backgroundColor: filters.compression === option.value 
                          ? '#911403' 
                          : colors.card
                      }
                    ]}
                    onPress={() => setFilters(prev => ({
                      ...prev,
                      compression: option.value as 'none' | 'medium' | 'high'
                    }))}
                  >
                    <View style={styles.compressionOptionContent}>
                      <Text style={[
                        styles.compressionOptionLabel,
                        { 
                          color: filters.compression === option.value ? 'white' : colors.foreground 
                        }
                      ]}>
                        {option.label}
                      </Text>
                      <Text style={[
                        styles.compressionOptionDescription,
                        { 
                          color: filters.compression === option.value ? 'rgba(255,255,255,0.8)' : colors.mutedForeground 
                        }
                      ]}>
                        {option.description}
                      </Text>
                    </View>
                    {filters.compression === option.value && (
                      <Ionicons name="checkmark" size={20} color="white" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Filter Actions */}
            <View style={[styles.filterActions, { backgroundColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.filterActionButton, { backgroundColor: colors.background }]}
                onPress={() => {
                  const now = new Date();
                  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                  const startDate = yesterday.toISOString().slice(0, 16);
                  const endDate = now.toISOString().slice(0, 16);
                  console.log('�� Debug - Reset to 24h:');
                  console.log('Yesterday original:', yesterday.toISOString());
                  console.log('Yesterday formatted:', startDate);
                  console.log('Now original:', now.toISOString());
                  console.log('Now formatted:', endDate);
                  setFilters({
                    selectedVehicleId: filters.selectedVehicleId,
                    startDateTime: startDate,
                    endDateTime: endDate,
                    compression: 'medium'
                  });
                }}
              >
                <Text style={[styles.filterActionButtonText, { color: colors.foreground }]}>
                  Reset to 24h
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterActionButton, { backgroundColor: '#911403' }]}
                onPress={applyFilters}
              >
                <Text style={styles.applyButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* Vehicle Selection Dropdown Modal */}
      <Modal
        visible={isVehicleDropdownOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsVehicleDropdownOpen(false)}
      >
        <TouchableOpacity
          style={styles.vehicleDropdownOverlay}
          activeOpacity={1}
          onPress={closeVehicleDropdown}
        >
          <View style={[styles.vehicleDropdownContainer, { backgroundColor: colors.card }]}>
            {/* Header */}
            <View style={[styles.vehicleDropdownHeader, { backgroundColor: '#911403' }]}>
              <View style={styles.vehicleDropdownTitleRow}>
                <Ionicons name="car" size={20} color="#ffffff" />
                <Text style={styles.vehicleDropdownTitle}>Select Vehicle</Text>
              </View>
              <TouchableOpacity
                style={styles.vehicleDropdownCloseButton}
                onPress={closeVehicleDropdown}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View style={[styles.vehicleDropdownSearchContainer, { borderBottomColor: colors.border }]}>
              <View style={[styles.vehicleDropdownSearchInput, { backgroundColor: colors.background }]}>
                <Ionicons name="search" size={16} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.vehicleDropdownSearchText, { color: colors.foreground }]}
                  placeholder="Search vehicles..."
                  placeholderTextColor={colors.mutedForeground}
                  value={vehicleSearchQuery}
                  onChangeText={setVehicleSearchQuery}
                />
                {vehicleSearchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setVehicleSearchQuery('')}
                    style={styles.vehicleDropdownSearchClear}
                  >
                    <Ionicons name="close-circle" size={16} color={colors.mutedForeground} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Vehicle List */}
            <ScrollView style={styles.vehicleDropdownContent} showsVerticalScrollIndicator={false}>
              {/* Debug Info - Only show if no vehicles */}
              {vehicles.length === 0 && (
                <View style={styles.debugInfo}>
                  <Text style={[styles.debugText, { color: colors.mutedForeground }]}>
                    Total vehicles: {vehicles.length}
                  </Text>
                  <Text style={[styles.debugText, { color: colors.mutedForeground }]}>
                    Filtered vehicles: {filteredVehicles.length}
                  </Text>
                  <Text style={[styles.debugText, { color: colors.mutedForeground }]}>
                    Search query: "{vehicleSearchQuery}"
                  </Text>
                </View>
              )}
              
              {filteredVehicles.length === 0 ? (
                <View style={styles.vehicleDropdownEmpty}>
                  <Ionicons name="car-outline" size={48} color={colors.mutedForeground} />
                  <Text style={[styles.vehicleDropdownEmptyText, { color: colors.mutedForeground }]}>
                    {vehicleSearchQuery ? 'No vehicles found' : 'No vehicles available'}
                  </Text>
                  {vehicleSearchQuery && (
                    <Text style={[styles.vehicleDropdownEmptySubtext, { color: colors.mutedForeground }]}>
                      Try a different search term
                    </Text>
                  )}
                  {isLoadingVehicles && (
                    <View style={styles.vehicleDropdownLoading}>
                      <ActivityIndicator size="small" color="#911403" />
                      <Text style={[styles.vehicleDropdownEmptySubtext, { color: colors.mutedForeground }]}>
                        Loading vehicles...
                      </Text>
                    </View>
                  )}
                  {!isLoadingVehicles && !vehicleSearchQuery && vehicles.length === 0 && (
                    <Text style={[styles.vehicleDropdownEmptySubtext, { color: colors.mutedForeground }]}>
                      No vehicles available
                    </Text>
                  )}
                </View>
              ) : (
                filteredVehicles.map((vehicle) => (
                  <TouchableOpacity
                    key={vehicle.id}
                    style={[
                      styles.vehicleDropdownItem,
                      {
                        backgroundColor: filters.selectedVehicleId === vehicle.id.toString() 
                          ? '#911403' + '20' 
                          : 'transparent'
                      }
                    ]}
                                         onPress={() => {
                       setFilters(prev => ({
                         ...prev,
                         selectedVehicleId: vehicle.id.toString()
                       }));
                       closeVehicleDropdown();
                     }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.vehicleDropdownItemContent}>
                      <View style={styles.vehicleDropdownItemLeft}>
                        <View style={[styles.vehicleDropdownItemIcon, { backgroundColor: '#911403' + '20' }]}>
                          <Ionicons name="car" size={20} color="#911403" />
                        </View>
                        <View style={styles.vehicleDropdownItemInfo}>
                          <Text style={[styles.vehicleDropdownItemTitle, { color: colors.foreground }]}>
                            {vehicle.licensePlate}
                          </Text>
                          {vehicle.name && (
                            <Text style={[styles.vehicleDropdownItemSubtitle, { color: colors.mutedForeground }]}>
                              {vehicle.name}
                            </Text>
                          )}
                          <Text style={[styles.vehicleDropdownItemStatus, { color: colors.mutedForeground }]}>
                            {vehicle.status.charAt(0).toUpperCase() + vehicle.status.slice(1)}
                          </Text>
                        </View>
                      </View>
                      {filters.selectedVehicleId === vehicle.id.toString() && (
                        <View style={styles.vehicleDropdownItemCheck}>
                          <Ionicons name="checkmark-circle" size={24} color="#911403" />
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Start Date/Time Picker Modal */}
      <Modal
        visible={isStartDatePickerOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={closeStartDatePicker}
      >
        <TouchableOpacity
          style={styles.datePickerOverlay}
          activeOpacity={1}
          onPress={closeStartDatePicker}
        >
          <View style={[styles.datePickerContainer, { backgroundColor: colors.card }]}>
            {/* Header */}
            <View style={[styles.datePickerHeader, { backgroundColor: '#911403' }]}>
              <View style={styles.datePickerTitleRow}>
                <Ionicons name="calendar" size={20} color="#ffffff" />
                <Text style={styles.datePickerTitle}>Select Start Date & Time</Text>
              </View>
              <TouchableOpacity
                style={styles.datePickerCloseButton}
                onPress={closeStartDatePicker}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Quick Options */}
            <View style={styles.datePickerQuickOptions}>
              <TouchableOpacity
                style={[
                  styles.quickOptionButton, 
                  { 
                    backgroundColor: isTodaySelected ? '#911403' + '20' : colors.card,
                    borderWidth: isTodaySelected ? 1 : 0,
                    borderColor: isTodaySelected ? '#911403' : 'transparent'
                  }
                ]}
                onPress={() => {
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  handleStartDateChange(today);
                  closeStartDatePicker();
                }}
              >
                <Text style={[
                  styles.quickOptionText, 
                  { color: isTodaySelected ? '#911403' : colors.foreground }
                ]}>Today</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.quickOptionButton, 
                  { 
                    backgroundColor: isYesterdaySelected ? '#911403' + '20' : colors.card,
                    borderWidth: isYesterdaySelected ? 1 : 0,
                    borderColor: isYesterdaySelected ? '#911403' : 'transparent'
                  }
                ]}
                onPress={() => {
                  const yesterday = new Date();
                  yesterday.setDate(yesterday.getDate() - 1);
                  yesterday.setHours(0, 0, 0, 0);
                  handleStartDateChange(yesterday);
                  closeStartDatePicker();
                }}
              >
                <Text style={[
                  styles.quickOptionText, 
                  { color: isYesterdaySelected ? '#911403' : colors.foreground }
                ]}>Yesterday</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.quickOptionButton, 
                  { 
                    backgroundColor: isLastWeekSelected ? '#911403' + '20' : colors.card,
                    borderWidth: isLastWeekSelected ? 1 : 0,
                    borderColor: isLastWeekSelected ? '#911403' : 'transparent'
                  }
                ]}
                onPress={() => {
                  const lastWeek = new Date();
                  lastWeek.setDate(lastWeek.getDate() - 7);
                  lastWeek.setHours(0, 0, 0, 0);
                  handleStartDateChange(lastWeek);
                  closeStartDatePicker();
                }}
              >
                <Text style={[
                  styles.quickOptionText, 
                  { color: isLastWeekSelected ? '#911403' : colors.foreground }
                ]}>Last 7 Days</Text>
              </TouchableOpacity>
            </View>

            {/* Custom Date/Time Selection */}
            <View style={[styles.datePickerCustomSection, { borderTopColor: colors.border }]}>
              <Text style={[styles.datePickerSectionTitle, { color: colors.foreground }]}>
                Custom Date & Time
              </Text>
              <View style={styles.datePickerInputs}>
                <View style={styles.datePickerInputRow}>
                  <Text style={[styles.datePickerInputLabel, { color: colors.mutedForeground }]}>Date:</Text>
                  <TouchableOpacity
                    style={[styles.datePickerInput, { backgroundColor: colors.background, borderColor: colors.border }]}
                    onPress={() => openCustomDatePicker('start', 'date')}
                  >
                    <Text style={[styles.datePickerInputText, { color: colors.foreground }]}>
                      {formatDate(selectedStartDate)}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
                  </TouchableOpacity>
                </View>
                <View style={styles.datePickerInputRow}>
                  <Text style={[styles.datePickerInputLabel, { color: colors.mutedForeground }]}>Time:</Text>
                  <TouchableOpacity
                    style={[styles.datePickerInput, { backgroundColor: colors.background, borderColor: colors.border }]}
                    onPress={() => openCustomDatePicker('start', 'time')}
                  >
                    <Text style={[styles.datePickerInputText, { color: colors.foreground }]}>
                      {formatTimeOnly(selectedStartDate)}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Actions */}
            <View style={[styles.datePickerActions, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.datePickerActionButton, { backgroundColor: colors.card }]}
                onPress={() => {
                  closeStartDatePicker();
                  closeNativePickers();
                }}
              >
                <Text style={[styles.datePickerActionText, { color: colors.foreground }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.datePickerActionButton, { backgroundColor: '#911403' }]}
                onPress={() => {
                  handleStartDateChange(selectedStartDate);
                  closeStartDatePicker();
                  closeNativePickers();
                }}
              >
                <Text style={[styles.datePickerActionText, { color: 'white' }]}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* End Date/Time Picker Modal */}
      <Modal
        visible={isEndDatePickerOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={closeEndDatePicker}
      >
        <TouchableOpacity
          style={styles.datePickerOverlay}
          activeOpacity={1}
          onPress={closeEndDatePicker}
        >
          <View style={[styles.datePickerContainer, { backgroundColor: colors.card }]}>
            {/* Header */}
            <View style={[styles.datePickerHeader, { backgroundColor: '#911403' }]}>
              <View style={styles.datePickerTitleRow}>
                <Ionicons name="calendar" size={20} color="#ffffff" />
                <Text style={styles.datePickerTitle}>Select End Date & Time</Text>
              </View>
              <TouchableOpacity
                style={styles.datePickerCloseButton}
                onPress={closeEndDatePicker}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Quick Options */}
            <View style={styles.datePickerQuickOptions}>
              <TouchableOpacity
                style={[
                  styles.quickOptionButton, 
                  { 
                    backgroundColor: isEndNowSelected ? '#911403' + '20' : colors.card,
                    borderWidth: isEndNowSelected ? 1 : 0,
                    borderColor: isEndNowSelected ? '#911403' : 'transparent'
                  }
                ]}
                onPress={() => {
                  const now = new Date();
                  handleEndDateChange(now);
                  closeEndDatePicker();
                }}
              >
                <Text style={[
                  styles.quickOptionText, 
                  { color: isEndNowSelected ? '#911403' : colors.foreground }
                ]}>Now</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.quickOptionButton, 
                  { 
                    backgroundColor: isEndTodaySelected ? '#911403' + '20' : colors.card,
                    borderWidth: isEndTodaySelected ? 1 : 0,
                    borderColor: isEndTodaySelected ? '#911403' : 'transparent'
                  }
                ]}
                onPress={() => {
                  const today = new Date();
                  today.setHours(23, 59, 59, 999);
                  handleEndDateChange(today);
                  closeEndDatePicker();
                }}
              >
                <Text style={[
                  styles.quickOptionText, 
                  { color: isEndTodaySelected ? '#911403' : colors.foreground }
                ]}>Today</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.quickOptionButton, 
                  { 
                    backgroundColor: isEndYesterdaySelected ? '#911403' + '20' : colors.card,
                    borderWidth: isEndYesterdaySelected ? 1 : 0,
                    borderColor: isEndYesterdaySelected ? '#911403' : 'transparent'
                  }
                ]}
                onPress={() => {
                  const yesterday = new Date();
                  yesterday.setDate(yesterday.getDate() - 1);
                  yesterday.setHours(23, 59, 59, 999);
                  handleEndDateChange(yesterday);
                  closeEndDatePicker();
                }}
              >
                <Text style={[
                  styles.quickOptionText, 
                  { color: isEndYesterdaySelected ? '#911403' : colors.foreground }
                ]}>Yesterday</Text>
              </TouchableOpacity>
            </View>

            {/* Custom Date/Time Selection */}
            <View style={[styles.datePickerCustomSection, { borderTopColor: colors.border }]}>
              <Text style={[styles.datePickerSectionTitle, { color: colors.foreground }]}>
                Custom Date & Time
              </Text>
              <View style={styles.datePickerInputs}>
                <View style={styles.datePickerInputRow}>
                  <Text style={[styles.datePickerInputLabel, { color: colors.mutedForeground }]}>Date:</Text>
                  <TouchableOpacity
                    style={[styles.datePickerInput, { backgroundColor: colors.background, borderColor: colors.border }]}
                    onPress={() => openCustomDatePicker('end', 'date')}
                  >
                    <Text style={[styles.datePickerInputText, { color: colors.foreground }]}>
                      {formatDate(selectedEndDate)}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
                  </TouchableOpacity>
                </View>
                <View style={styles.datePickerInputRow}>
                  <Text style={[styles.datePickerInputLabel, { color: colors.mutedForeground }]}>Time:</Text>
                  <TouchableOpacity
                    style={[styles.datePickerInput, { backgroundColor: colors.background, borderColor: colors.border }]}
                    onPress={() => openCustomDatePicker('end', 'time')}
                  >
                    <Text style={[styles.datePickerInputText, { color: colors.foreground }]}>
                      {formatTimeOnly(selectedEndDate)}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={colors.mutedForeground} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Actions */}
            <View style={[styles.datePickerActions, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.datePickerActionButton, { backgroundColor: colors.card }]}
                onPress={() => {
                  closeEndDatePicker();
                  closeNativePickers();
                }}
              >
                <Text style={[styles.datePickerActionText, { color: colors.foreground }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.datePickerActionButton, { backgroundColor: '#911403' }]}
                onPress={() => {
                  handleEndDateChange(selectedEndDate);
                  closeEndDatePicker();
                  closeNativePickers();
                }}
              >
                <Text style={[styles.datePickerActionText, { color: 'white' }]}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Custom Date/Time Picker Modal */}
      <Modal
        visible={showCustomDatePicker}
        transparent={true}
        animationType="fade"
        onRequestClose={closeCustomDatePicker}
      >
        <TouchableOpacity
          style={styles.datePickerOverlay}
          activeOpacity={1}
          onPress={closeCustomDatePicker}
        >
          <View style={[styles.datePickerContainer, { backgroundColor: colors.card }]}>
            {/* Header */}
            <View style={[styles.datePickerHeader, { backgroundColor: '#911403' }]}>
              <View style={styles.datePickerTitleRow}>
                <Ionicons name="calendar" size={20} color="#ffffff" />
                <Text style={styles.datePickerTitle}>
                  Select {customPickerTarget === 'start' ? 'Start' : 'End'} {customPickerMode === 'date' ? 'Date' : 'Time'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.datePickerCloseButton}
                onPress={closeCustomDatePicker}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Custom Picker Content */}
            <View style={styles.customPickerContent}>
              {customPickerMode === 'date' ? (
                <View style={styles.datePickerGrid}>
                  {/* Year */}
                  <View style={styles.pickerSection}>
                    <Text style={[styles.pickerSectionTitle, { color: colors.foreground }]}>Year</Text>
                    <ScrollView 
                      ref={yearScrollViewRef}
                      style={styles.pickerScrollView} 
                      showsVerticalScrollIndicator={false}
                      onLayout={() => {
                        // Scroll to current year
                        const currentYear = tempDate.getFullYear();
                        const yearIndex = currentYear - (new Date().getFullYear() - 2);
                        if (yearIndex >= 0 && yearIndex < 5) {
                          yearScrollViewRef.current?.scrollTo({
                            y: yearIndex * 48, // 48 = pickerOption height (12 + 12 + 4 + 20)
                            animated: true
                          });
                        }
                      }}
                    >
                      {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map((year) => (
                        <TouchableOpacity
                          key={year}
                          style={[
                            styles.pickerOption,
                            { backgroundColor: tempDate.getFullYear() === year ? '#911403' + '20' : colors.background }
                          ]}
                          onPress={() => {
                            const newDate = new Date(tempDate);
                            newDate.setFullYear(year);
                            handleCustomDateChange(newDate);
                          }}
                        >
                          <Text style={[
                            styles.pickerOptionText,
                            { color: tempDate.getFullYear() === year ? '#911403' : colors.foreground }
                          ]}>
                            {year}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>

                  {/* Month */}
                  <View style={styles.pickerSection}>
                    <Text style={[styles.pickerSectionTitle, { color: colors.foreground }]}>Month</Text>
                    <ScrollView 
                      ref={monthScrollViewRef}
                      style={styles.pickerScrollView} 
                      showsVerticalScrollIndicator={false}
                      onLayout={() => {
                        // Scroll to current month
                        const currentMonth = tempDate.getMonth();
                        monthScrollViewRef.current?.scrollTo({
                          y: currentMonth * 48,
                          animated: true
                        });
                      }}
                    >
                      {[
                        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
                      ].map((month, index) => (
                        <TouchableOpacity
                          key={month}
                          style={[
                            styles.pickerOption,
                            { backgroundColor: tempDate.getMonth() === index ? '#911403' + '20' : colors.background }
                          ]}
                          onPress={() => {
                            const newDate = new Date(tempDate);
                            newDate.setMonth(index);
                            handleCustomDateChange(newDate);
                          }}
                        >
                          <Text style={[
                            styles.pickerOptionText,
                            { color: tempDate.getMonth() === index ? '#911403' : colors.foreground }
                          ]}>
                            {month}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>

                  {/* Day */}
                  <View style={styles.pickerSection}>
                    <Text style={[styles.pickerSectionTitle, { color: colors.foreground }]}>Day</Text>
                    <ScrollView 
                      ref={dayScrollViewRef}
                      style={styles.pickerScrollView} 
                      showsVerticalScrollIndicator={false}
                      onLayout={() => {
                        // Scroll to current day
                        const currentDay = tempDate.getDate();
                        dayScrollViewRef.current?.scrollTo({
                          y: (currentDay - 1) * 48,
                          animated: true
                        });
                      }}
                    >
                      {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                        <TouchableOpacity
                          key={day}
                          style={[
                            styles.pickerOption,
                            { backgroundColor: tempDate.getDate() === day ? '#911403' + '20' : colors.background }
                          ]}
                          onPress={() => {
                            const newDate = new Date(tempDate);
                            newDate.setDate(day);
                            handleCustomDateChange(newDate);
                          }}
                        >
                          <Text style={[
                            styles.pickerOptionText,
                            { color: tempDate.getDate() === day ? '#911403' : colors.foreground }
                          ]}>
                            {day}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                </View>
              ) : (
                <View style={styles.datePickerGrid}>
                  {/* Hour */}
                  <View style={styles.pickerSection}>
                    <Text style={[styles.pickerSectionTitle, { color: colors.foreground }]}>Hour</Text>
                    <ScrollView 
                      ref={hourScrollViewRef}
                      style={styles.pickerScrollView} 
                      showsVerticalScrollIndicator={false}
                      onLayout={() => {
                        // Scroll to current hour (12-hour format)
                        const currentHour = tempDate.getHours();
                        const hour12 = currentHour === 0 ? 12 : currentHour > 12 ? currentHour - 12 : currentHour;
                        hourScrollViewRef.current?.scrollTo({
                          y: (hour12 - 1) * 48,
                          animated: true
                        });
                      }}
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((hour) => (
                        <TouchableOpacity
                          key={hour}
                          style={[
                            styles.pickerOption,
                            { backgroundColor: (tempDate.getHours() === 0 ? 12 : tempDate.getHours() > 12 ? tempDate.getHours() - 12 : tempDate.getHours()) === hour ? '#911403' + '20' : colors.background }
                          ]}
                          onPress={() => {
                            const newDate = new Date(tempDate);
                            const currentHour24 = newDate.getHours();
                            const isPM = currentHour24 >= 12;
                            const newHour24 = hour === 12 ? (isPM ? 12 : 0) : (isPM ? hour + 12 : hour);
                            newDate.setHours(newHour24);
                            handleCustomDateChange(newDate);
                          }}
                        >
                          <Text style={[
                            styles.pickerOptionText,
                            { color: (tempDate.getHours() === 0 ? 12 : tempDate.getHours() > 12 ? tempDate.getHours() - 12 : tempDate.getHours()) === hour ? '#911403' : colors.foreground }
                          ]}>
                            {hour.toString().padStart(2, '0')}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>

                  {/* Minute */}
                  <View style={styles.pickerSection}>
                    <Text style={[styles.pickerSectionTitle, { color: colors.foreground }]}>Minute</Text>
                    <ScrollView 
                      ref={minuteScrollViewRef}
                      style={styles.pickerScrollView} 
                      showsVerticalScrollIndicator={false}
                      onLayout={() => {
                        // Scroll to current minute
                        const currentMinute = tempDate.getMinutes();
                        minuteScrollViewRef.current?.scrollTo({
                          y: currentMinute * 48,
                          animated: true
                        });
                      }}
                    >
                      {Array.from({ length: 60 }, (_, i) => i).map((minute) => (
                        <TouchableOpacity
                          key={minute}
                          style={[
                            styles.pickerOption,
                            { backgroundColor: tempDate.getMinutes() === minute ? '#911403' + '20' : colors.background }
                          ]}
                          onPress={() => {
                            const newDate = new Date(tempDate);
                            newDate.setMinutes(minute);
                            handleCustomDateChange(newDate);
                          }}
                        >
                          <Text style={[styles.pickerOptionText, { color: tempDate.getMinutes() === minute ? '#911403' : colors.foreground }]}>
                            {minute.toString().padStart(2, '0')}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>

                  {/* AM/PM */}
                  <View style={styles.pickerSection}>
                    <Text style={[styles.pickerSectionTitle, { color: colors.foreground }]}>AM/PM</Text>
                    <ScrollView 
                      ref={ampmScrollViewRef}
                      style={styles.pickerScrollView} 
                      showsVerticalScrollIndicator={false}
                      onLayout={() => {
                        // Scroll to current AM/PM
                        const isPM = tempDate.getHours() >= 12;
                        ampmScrollViewRef.current?.scrollTo({
                          y: isPM ? 48 : 0,
                          animated: true
                        });
                      }}
                    >
                      {['AM', 'PM'].map((period) => (
                        <TouchableOpacity
                          key={period}
                          style={[
                            styles.pickerOption,
                            { backgroundColor: (tempDate.getHours() >= 12) === (period === 'PM') ? '#911403' + '20' : colors.background }
                          ]}
                          onPress={() => {
                            const newDate = new Date(tempDate);
                            const currentHour = newDate.getHours();
                            const isCurrentlyPM = currentHour >= 12;
                            const isNewPM = period === 'PM';
                            
                            if (isCurrentlyPM !== isNewPM) {
                              // Toggle AM/PM
                              if (isNewPM) {
                                // Convert AM to PM
                                newDate.setHours(currentHour + 12);
                              } else {
                                // Convert PM to AM
                                newDate.setHours(currentHour - 12);
                              }
                            }
                            handleCustomDateChange(newDate);
                          }}
                        >
                          <Text style={[
                            styles.pickerOptionText,
                            { color: (tempDate.getHours() >= 12) === (period === 'PM') ? '#911403' : colors.foreground }
                          ]}>
                            {period}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                </View>
              )}
            </View>

            {/* Actions */}
            <View style={[styles.datePickerActions, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.datePickerActionButton, { backgroundColor: colors.card }]}
                onPress={closeCustomDatePicker}
              >
                <Text style={[styles.datePickerActionText, { color: colors.foreground }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.datePickerActionButton, { backgroundColor: '#911403' }]}
                onPress={confirmCustomDateChange}
              >
                <Text style={[styles.datePickerActionText, { color: 'white' }]}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingBottom: 20, // Add bottom margin to avoid global bottom tab
  },
  // Tab Styles
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  tabPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  tabPlaceholderTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  tabPlaceholderSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  mapTabContainer: {
    flex: 1,
  },
  // Summary Tab Styles
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  infoCard: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  vehicleInfo: {
    gap: 12,
  },
  vehicleInfoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  eventsCard: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  eventsList: {
    gap: 12,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  eventIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventContent: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  eventDescription: {
    fontSize: 12,
    marginBottom: 2,
  },
  eventTime: {
    fontSize: 11,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  summaryCard: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 16,
  },
  summaryItem: {
    flex: 1,
    minWidth: '30%',
    alignItems: 'center',
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  mapContainer: {
    flex: 1,
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#f8f9fa',
  },
  mapPlaceholderTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  mapPlaceholderSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  noDataOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  noDataTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  noDataSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 32,
  },
  applyFiltersButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  applyFiltersButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  controlsContainer: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '600',
    minWidth: 50,
  },
  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
    marginHorizontal: 12,
    position: 'relative',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  progressThumb: {
    position: 'absolute',
    top: -4,
    width: 12,
    height: 12,
    backgroundColor: '#911403',
    borderRadius: 6,
    left: 0,
  },
  controlButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  controlButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  speedText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filterPanel: {
    height: height * 0.8,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
  },
  filterPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  filterPanelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  filterPanelTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  closeButton: {
    padding: 4,
  },
  filterPanelContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  filterContent: {
    flex: 1,
    padding: 16,
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  filterTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  filterSection: {
    marginBottom: 24,
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  dropdownContainer: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dropdownContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownLeftContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  dropdownText: {
    fontSize: 14,
    flex: 1,
  },
  // Vehicle Dropdown Modal Styles
  vehicleDropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  vehicleDropdownContainer: {
    width: '100%',
    maxWidth: 400,
    height: height * 0.8, // Fixed height instead of maxHeight
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  vehicleDropdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  vehicleDropdownTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  vehicleDropdownTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  vehicleDropdownCloseButton: {
    padding: 4,
  },
  vehicleDropdownContent: {
    flex: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    minHeight: 200, // Ensure minimum height for content
  },
  vehicleDropdownEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  vehicleDropdownEmptyText: {
    fontSize: 16,
    marginTop: 12,
  },
  vehicleDropdownItem: {
    marginHorizontal: 8,
    marginVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  vehicleDropdownItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  vehicleDropdownItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  vehicleDropdownItemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleDropdownItemInfo: {
    flex: 1,
  },
  vehicleDropdownItemTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  vehicleDropdownItemSubtitle: {
    fontSize: 14,
    marginBottom: 2,
  },
  vehicleDropdownItemStatus: {
    fontSize: 12,
  },
  vehicleDropdownItemCheck: {
    marginLeft: 8,
  },
  // Vehicle Dropdown Search Styles
  vehicleDropdownSearchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  vehicleDropdownSearchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  vehicleDropdownSearchText: {
    flex: 1,
    fontSize: 14,
    marginLeft: 8,
  },
  vehicleDropdownSearchClear: {
    padding: 4,
  },
  vehicleDropdownEmptySubtext: {
    fontSize: 14,
    marginTop: 4,
  },
  // Debug Styles
  debugInfo: {
    padding: 8,
    backgroundColor: '#f0f0f0',
    margin: 8,
    borderRadius: 4,
  },
  debugText: {
    fontSize: 12,
    marginBottom: 2,
  },
  vehicleDropdownLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  dateInputContainer: {
    marginBottom: 16,
  },
  dateLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 10,
    gap: 12,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
    minHeight: 48,
  },
  dateInputText: {
    fontSize: 14,
    flex: 1,
  },
  compressionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  compressionOptionContent: {
    flex: 1,
  },
  compressionOptionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  compressionOptionDescription: {
    fontSize: 12,
    marginTop: 2,
  },
  filterActions: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  filterActionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  filterActionButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  applyButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  // Date Picker Styles
  datePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  datePickerContainer: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  datePickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  datePickerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  datePickerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  datePickerCloseButton: {
    padding: 4,
  },
  datePickerQuickOptions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 8,
  },
  quickOptionButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  quickOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  datePickerCustomSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
  },
  datePickerSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
  },
  datePickerInputs: {
    gap: 16,
  },
  datePickerInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  datePickerInputLabel: {
    fontSize: 14,
    fontWeight: '500',
    minWidth: 60,
  },
  datePickerInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  datePickerInputText: {
    fontSize: 14,
  },
  datePickerActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
    borderTopWidth: 1,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  datePickerActionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  datePickerActionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Custom Picker Styles
  customPickerContent: {
    padding: 20,
    minHeight: 300,
  },
  datePickerGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  pickerSection: {
    flex: 1,
  },
  pickerSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  pickerScrollView: {
    maxHeight: 200,
  },
  pickerOption: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 4,
    alignItems: 'center',
  },
  pickerOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  vehicleMarker: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#911403',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
    borderWidth: 3,
    borderColor: 'white',
  },
  eventMarker: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 2,
    borderColor: 'white',
  },
  map: {
    flex: 1,
    borderRadius: 16,
  },
  noRouteMessage: {
    padding: 16,
    backgroundColor: '#fff3cd',
    borderRadius: 8,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#ffeaa7',
  },
  noRouteText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  zoomControls: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'column',
    gap: 8,
  },
  zoomButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  // Tab Styles
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  tabPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  tabPlaceholderTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  tabPlaceholderSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  mapTabContainer: {
    flex: 1,
  },
  // Summary Tab Styles
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  infoCard: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  vehicleInfo: {
    gap: 12,
  },
  vehicleInfoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  eventsCard: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  eventsList: {
    gap: 12,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  eventIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventContent: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  eventDescription: {
    fontSize: 12,
    marginBottom: 2,
  },
  eventTime: {
    fontSize: 11,
  },
}); 