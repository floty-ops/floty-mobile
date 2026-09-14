import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api.service';
import Ionicons from 'react-native-vector-icons/Ionicons';

const { width } = Dimensions.get('window');

// Professional Icon Components
const CarIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="car" size={size} color={color} />
);

const UsersIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="people" size={size} color={color} />
);

const MapPinIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="location" size={size} color={color} />
);

const AlertTriangleIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="warning" size={size} color={color} />
);

const ActivityIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="bar-chart" size={size} color={color} />
);

const CheckCircleIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="checkmark-circle" size={size} color={color} />
);

const ClockIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="time" size={size} color={color} />
);

const TrendingUpIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="trending-up" size={size} color={color} />
);

const ShieldIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="shield" size={size} color={color} />
);

const BellIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="notifications" size={size} color={color} />
);

const SettingsIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="settings" size={size} color={color} />
);

const WifiIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="wifi" size={size} color={color} />
);

const WifiOffIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="wifi-outline" size={size} color={color} />
);

const PauseIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="pause" size={size} color={color} />
);

interface DashboardStats {
  totalVehicles: number;
  activeVehicles: number;
  totalUsers: number;
  activeUsers: number;
  totalGeofences: number;
  totalAlerts: number;
}

interface Vehicle {
  id: string | number;
  licensePlate: string;
  status: 'active' | 'inactive' | 'maintenance' | 'idle';
  driver?: {
    id: string | number;
    name: string;
    phone?: string;
    email: string;
  } | null;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'inactive' | 'suspended';
}

interface DashboardScreenProps {
  onViewLiveTracking?: () => void;
}

const DashboardScreen: React.FC<DashboardScreenProps> = ({onViewLiveTracking}) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalVehicles: 0,
    activeVehicles: 0,
    totalUsers: 0,
    activeUsers: 0,
    totalGeofences: 0,
    totalAlerts: 0,
  });
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [liveVehicles, setLiveVehicles] = useState<Vehicle[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [socketConnected, setSocketConnected] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [clientFeatures, setClientFeatures] = useState<{[key: string]: {enabled: boolean}}>({});

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // The backend scopes dashboard data from the authenticated user/token.
      // Match the web app and do not send clientId as a query parameter. The
      // users endpoint currently rejects query-string clientId values as 400.
      console.log('🔍 Loading dashboard data for authenticated user');
      console.log('🔍 User data:', user);
      
      // Use the same APIs and pagination as the web dashboard. The API uses the
      // authenticated user's client, so clientId is only supplied when present.
      const [vehiclesResult, liveVehiclesResult, usersResult, geofencesResult] = await Promise.allSettled([
        apiService.get('/vehicles', { page: 1, limit: 1000 }),
        apiService.get('/vehicles/live-tracking'),
        apiService.get('/users/management/list', { page: 1, limit: 1000 }),
        apiService.get('/geofences', { page: 1, limit: 1000 }),
      ]);

      const vehiclesPayload = vehiclesResult.status === 'fulfilled'
        ? vehiclesResult.value.data
        : null;
      const usersPayload = usersResult.status === 'fulfilled'
        ? usersResult.value.data
        : null;
      const liveVehiclesPayload = liveVehiclesResult.status === 'fulfilled'
        ? liveVehiclesResult.value.data
        : null;
      const geofencesPayload = geofencesResult.status === 'fulfilled'
        ? geofencesResult.value.data
        : null;

      const vehiclesData = Array.isArray(vehiclesPayload)
        ? vehiclesPayload
        : vehiclesPayload?.data || [];
      const usersData = Array.isArray(usersPayload)
        ? usersPayload
        : usersPayload?.data || [];
      const liveVehiclesData = Array.isArray(liveVehiclesPayload)
        ? liveVehiclesPayload
        : liveVehiclesPayload?.data || [];
      const geofencesData = Array.isArray(geofencesPayload)
        ? geofencesPayload
        : geofencesPayload?.data || [];

      if (vehiclesResult.status === 'rejected') {
        console.error('Failed to load dashboard vehicles:', vehiclesResult.reason);
      }
      if (usersResult.status === 'rejected') {
        console.error('Failed to load dashboard users:', usersResult.reason);
      }
      if (liveVehiclesResult.status === 'rejected') {
        console.error('Failed to load live tracking vehicles:', liveVehiclesResult.reason);
      }
      if (geofencesResult.status === 'rejected') {
        console.error('Failed to load dashboard geofences:', geofencesResult.reason);
      }

      setVehicles(vehiclesData);
      setLiveVehicles(liveVehiclesData);
      setUsers(usersData);

      // Prefer authoritative totals returned by paginated endpoints.
      const stats = {
        totalVehicles: vehiclesPayload?.total ?? vehiclesData.length,
        activeVehicles: vehiclesData.filter((v: Vehicle) => v.status === 'active').length,
        totalUsers: usersPayload?.total ?? usersData.length,
        activeUsers: usersData.filter((u: User) => u.status === 'active').length,
        totalGeofences: geofencesPayload?.total ?? geofencesData.length,
        totalAlerts: 0, // TODO: Implement alerts service
      };
      
      setStats(stats);
      setLastUpdate(new Date());
      
      // Set default features for demo (matching frontend structure)
      setClientFeatures({
        live_tracking: { enabled: true },
        geofencing: { enabled: false },
        alerts: { enabled: true },
        reports: { enabled: true },
        maintenance: { enabled: false },
        fuel_monitoring: { enabled: true },
        driver_management: { enabled: true },
        vehicle_management: { enabled: true },
        notifications: { enabled: true },
        analytics: { enabled: true },
        route_optimization: { enabled: false },
        driver_behavior: { enabled: true },
        fuel_efficiency: { enabled: true },
        maintenance_scheduling: { enabled: false },
        compliance: { enabled: true },
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  // Match the web dashboard: live status comes from /vehicles/live-tracking,
  // where the backend derives it from ignition and current speed.
  const getActiveVehicles = () => liveVehicles.filter(v => v.status === 'active');
  const getIdleVehicles = () => liveVehicles.filter(v => v.status === 'idle');
  const getInactiveVehicles = () => liveVehicles.filter(v => v.status === 'inactive');

  const StatCard: React.FC<{
    title: string;
    value: string | number;
    subtitle: string;
    icon: React.ReactNode;
    gradientColors: string[];
    textColor: string;
    subtitleColor: string;
  }> = ({ title, value, subtitle, icon, gradientColors, textColor, subtitleColor }) => (
    <View style={[styles.statCard, { 
      backgroundColor: colors.card,
      borderColor: gradientColors[0] + '40',
    }]}>
      <View style={styles.statHeader}>
        <Text style={[styles.statTitle, { color: textColor }]}>
          {title}
        </Text>
        <View style={[styles.statIcon, { backgroundColor: gradientColors[0] + '20' }]}>
          {icon}
        </View>
      </View>
      <Text style={[styles.statValue, { color: textColor }]}>
        {value}
      </Text>
      <Text style={[styles.statSubtitle, { color: subtitleColor }]}>
        {subtitle}
      </Text>
    </View>
  );

  const LiveTrackingWidget: React.FC = () => {
    const activeVehicles = getActiveVehicles();
    const idleVehicles = getIdleVehicles();
    const inactiveVehicles = getInactiveVehicles();

    return (
      <View style={[styles.liveTrackingCard, { 
        backgroundColor: colors.card,
        borderColor: '#0891b2' + '40',
      }]}>
        <View style={styles.liveTrackingHeader}>
          <Text style={[styles.liveTrackingTitle, { color: '#0e7490' }]}>
            Live Tracking
          </Text>
          <View style={styles.liveTrackingStatus}>
            {socketConnected ? (
              <WifiIcon color="#10b981" size={16} />
            ) : (
              <WifiOffIcon color="#ef4444" size={16} />
            )}
            <View style={[styles.statusBadge, { 
              backgroundColor: socketConnected ? '#10b981' : '#ef4444' 
            }]}>
              <Text style={styles.statusBadgeText}>
                {socketConnected ? 'Live' : 'Offline'}
              </Text>
            </View>
          </View>
        </View>
        
        <View style={styles.liveTrackingContent}>
          <View style={styles.liveTrackingStats}>
            <View style={styles.liveTrackingStat}>
              <View style={styles.liveTrackingStatHeader}>
                <CheckCircleIcon color="#10b981" size={16} />
                <Text style={[styles.liveTrackingStatValue, { color: '#0e7490' }]}>
                  {activeVehicles.length}
                </Text>
              </View>
              <Text style={[styles.liveTrackingStatLabel, { color: '#0891b2' }]}>
                Active
              </Text>
            </View>
            <View style={styles.liveTrackingStat}>
              <View style={styles.liveTrackingStatHeader}>
                <PauseIcon color="#f59e0b" size={16} />
                <Text style={[styles.liveTrackingStatValue, { color: '#0e7490' }]}>
                  {idleVehicles.length}
                </Text>
              </View>
              <Text style={[styles.liveTrackingStatLabel, { color: '#0891b2' }]}>
                Idle
              </Text>
            </View>
            <View style={styles.liveTrackingStat}>
              <View style={styles.liveTrackingStatHeader}>
                <AlertTriangleIcon color="#6b7280" size={16} />
                <Text style={[styles.liveTrackingStatValue, { color: '#0e7490' }]}>
                  {inactiveVehicles.length}
                </Text>
              </View>
              <Text style={[styles.liveTrackingStatLabel, { color: '#0891b2' }]}>
                Inactive
              </Text>
            </View>
          </View>

          <View style={styles.liveTrackingInfo}>
            <View style={styles.liveTrackingInfoRow}>
              <Text style={[styles.liveTrackingInfoLabel, { color: '#0891b2' }]}>
                Total Vehicles
              </Text>
              <Text style={[styles.liveTrackingInfoValue, { color: '#0e7490' }]}>
                {vehicles.length}
              </Text>
            </View>
            <View style={styles.liveTrackingInfoRow}>
              <Text style={[styles.liveTrackingInfoLabel, { color: '#0891b2' }]}>
                Last Update
              </Text>
              <Text style={[styles.liveTrackingInfoValue, { color: '#0e7490' }]}>
                {lastUpdate.toLocaleTimeString()}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.liveTrackingButton, { backgroundColor: '#911403' }]}
            onPress={onViewLiveTracking}
            disabled={!onViewLiveTracking}
            activeOpacity={0.8}>
            <ActivityIcon color="#ffffff" size={16} />
            <Text style={styles.liveTrackingButtonText}>
              View Live Tracking
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const QuickActionButton: React.FC<{
    title: string;
    icon: React.ReactNode;
    onPress: () => void;
  }> = ({ title, icon, onPress }) => (
    <TouchableOpacity
      style={[styles.quickActionButton, { backgroundColor: 'rgba(145, 20, 3, 0.1)' }]}
      onPress={onPress}
      activeOpacity={0.8}>
      <View style={styles.quickActionContent}>
        <View style={[styles.quickActionIcon, { backgroundColor: 'rgba(145, 20, 3, 0.2)' }]}>
          {icon}
        </View>
        <Text style={[styles.quickActionText, { color: '#911403' }]}>{title}</Text>
      </View>
    </TouchableOpacity>
  );

  const ActivityItem: React.FC<{
    title: string;
    time: string;
    type: 'success' | 'info' | 'warning';
  }> = ({ title, time, type }) => {
    const getTypeColor = () => {
      switch (type) {
        case 'success': return '#10b981';
        case 'info': return '#3b82f6';
        case 'warning': return '#f59e0b';
        default: return colors.mutedForeground;
      }
    };

    return (
      <View style={styles.activityItem}>
        <View style={[styles.activityDot, { backgroundColor: getTypeColor() }]} />
        <View style={styles.activityContent}>
          <Text style={[styles.activityTitle, { color: colors.foreground }]}>
            {title}
          </Text>
          <Text style={[styles.activityTime, { color: colors.mutedForeground }]}>
            {time}
          </Text>
        </View>
      </View>
    );
  };

  const FeatureStatusCard: React.FC = () => {
    return (
      <View style={[styles.featureStatusCard, { backgroundColor: colors.card }]}>
        <View style={styles.featureStatusHeader}>
          <View style={styles.featureStatusTitleRow}>
            <ShieldIcon color={colors.mutedForeground} size={20} />
            <Text style={[styles.featureStatusTitle, { color: colors.foreground }]}>
              Feature Status
            </Text>
          </View>
          <Text style={[styles.featureStatusSubtitle, { color: colors.mutedForeground }]}>
            Available features for your plan
          </Text>
        </View>
        
        <View style={styles.featureStatusGrid}>
          {Object.entries(clientFeatures).map(([featureId, feature]) => (
            <View 
              key={featureId}
              style={[
                styles.featureItem,
                {
                  backgroundColor: feature.enabled 
                    ? 'rgba(16, 185, 129, 0.1)' 
                    : 'rgba(245, 158, 11, 0.1)',
                  borderColor: feature.enabled ? '#10b981' : '#f59e0b',
                }
              ]}>
              <View style={styles.featureItemContent}>
              {feature.enabled ? (
                <CheckCircleIcon color="#10b981" size={16} />
              ) : (
                <AlertTriangleIcon color="#f59e0b" size={16} />
              )}
              <Text style={[
                styles.featureItemText,
                { 
                  color: feature.enabled ? '#047857' : '#b45309',
                  fontWeight: '600'
                }
                ]} numberOfLines={2}>
                {featureId.replace(/_/g, ' ')}
              </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#911403" />
        <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
          Loading dashboard...
        </Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.contentContainer}>
      
      {/* Header - Matching Frontend */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={[styles.headerSubtitle, { color: colors.mutedForeground }]}>
            Welcome back, {user?.name || 'User'}
          </Text>
        </View>
      </View>

      {/* Stats Cards - 4 Column Grid Matching Frontend */}
      <View style={styles.statsSection}>
        <View style={styles.statsGrid}>
          <StatCard
            title="Total Vehicles"
            value={stats.totalVehicles}
            subtitle={`${stats.activeVehicles} active`}
            icon={<CarIcon color="#3b82f6" size={20} />}
            gradientColors={['#3b82f6', '#1d4ed8']}
            textColor="#1e40af"
            subtitleColor="#1e40af"
          />
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            subtitle={`${stats.activeUsers} active`}
            icon={<UsersIcon color="#10b981" size={20} />}
            gradientColors={['#10b981', '#059669']}
            textColor="#047857"
            subtitleColor="#047857"
          />
          <StatCard
            title="Geofences"
            value={stats.totalGeofences}
            subtitle="0 remaining"
            icon={<MapPinIcon color="#8b5cf6" size={20} />}
            gradientColors={['#8b5cf6', '#7c3aed']}
            textColor="#6d28d9"
            subtitleColor="#6d28d9"
          />
          <LiveTrackingWidget />
        </View>
      </View>

      {/* Feature Status - Matching Frontend */}
      <View style={styles.mainSection}>
        <FeatureStatusCard />
      </View>

      {/* Quick Actions - Matching Frontend */}
      <View style={styles.mainSection}>
        <View style={[styles.quickActionsCard, { backgroundColor: colors.card }]}>
          <View style={styles.quickActionsHeader}>
            <View style={styles.quickActionsTitleRow}>
              <ActivityIcon color={colors.mutedForeground} size={20} />
              <Text style={[styles.quickActionsTitle, { color: colors.foreground }]}>
                Quick Actions
              </Text>
            </View>
            <Text style={[styles.quickActionsSubtitle, { color: colors.mutedForeground }]}>
              Common tasks and shortcuts
            </Text>
          </View>
          
          <View style={styles.quickActionsGrid}>
            <QuickActionButton
              title="Manage Vehicles"
              icon={<CarIcon color="#911403" size={20} />}
              onPress={() => {}}
            />
            <QuickActionButton
              title="Manage Drivers"
              icon={<UsersIcon color="#911403" size={20} />}
              onPress={() => {}}
            />
            <QuickActionButton
              title="Live Tracking"
              icon={<ActivityIcon color="#911403" size={20} />}
              onPress={() => {}}
            />
            <QuickActionButton
              title="View Reports"
              icon={<TrendingUpIcon color="#911403" size={20} />}
              onPress={() => {}}
            />
          </View>
        </View>
      </View>

      {/* Bottom Spacing */}
      <View style={styles.bottomSpacing} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 6,
  },
  headerButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  statsSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: (width - 48) / 2,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statTitle: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  statSubtitle: {
    fontSize: 12,
  },
  liveTrackingCard: {
    width: (width - 48) / 2,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  liveTrackingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  liveTrackingTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  liveTrackingStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  liveTrackingContent: {
    flex: 1,
  },
  liveTrackingStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  liveTrackingStat: {
    alignItems: 'center',
    flex: 1,
  },
  liveTrackingStatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  liveTrackingStatValue: {
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 4,
  },
  liveTrackingStatLabel: {
    fontSize: 10,
  },
  liveTrackingInfo: {
    marginBottom: 12,
  },
  liveTrackingInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  liveTrackingInfoLabel: {
    fontSize: 10,
  },
  liveTrackingInfoValue: {
    fontSize: 10,
    fontWeight: '600',
  },
  liveTrackingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 6,
    gap: 6,
  },
  liveTrackingButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  mainSection: {
    paddingHorizontal: 20,
    gap: 24,
  },
  activitySection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    marginBottom: 16,
  },
  activityCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  activityTime: {
    fontSize: 12,
  },
  quickActionsCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    marginTop: 24,
  },
  quickActionsHeader: {
    marginBottom: 16,
  },
  quickActionsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  quickActionsTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 8,
  },
  quickActionsSubtitle: {
    fontSize: 14,
    marginLeft: 28,
  },
  quickActionsGrid: {
    gap: 12,
  },
  quickActionButton: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(145, 20, 3, 0.3)',
  },
  quickActionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  quickActionText: {
    fontSize: 16,
    fontWeight: '600',
  },
  featureStatusCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  featureStatusHeader: {
    marginBottom: 16,
  },
  featureStatusTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  featureStatusTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 8,
  },
  featureStatusSubtitle: {
    fontSize: 14,
    marginLeft: 28,
  },
  featureStatusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureItem: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    width: (width - 64) / 2 - 8, // Account for gap between items
    marginBottom: 10,
    minHeight: 44,
  },
  featureItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  featureItemText: {
    fontSize: 12,
    textTransform: 'capitalize',
    fontWeight: '500',
    flex: 1,
    lineHeight: 16,
  },
  bottomSpacing: {
    height: 20,
  },
});

export default DashboardScreen;
