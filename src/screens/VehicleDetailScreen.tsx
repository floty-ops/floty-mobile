import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { 
  vehicleService, 
  VehicleDetailResponse,
  PerformanceDataResponse,
  ViolationsDataResponse,
  DriverAnalyticsResponse,
  DistanceChartResponse,
  FuelChartResponse,
  TimePeriod,
  CustomDateRange
} from '../services/vehicle.service';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { LineChart, BarChart } from 'react-native-chart-kit';

const { width, height } = Dimensions.get('window');

type TabType = 'overview' | 'performance' | 'driver';

interface VehicleDetailScreenProps {
  vehicleId: number;
  onBack: () => void;
  showFilter?: boolean;
  onFilterClose?: () => void;
}

export default function VehicleDetailScreen({ vehicleId, onBack, showFilter, onFilterClose }: VehicleDetailScreenProps) {
  const { colors } = useTheme();
  const { user } = useAuth();
  
  const [vehicle, setVehicle] = useState<VehicleDetailResponse | null>(null);
  const [performanceData, setPerformanceData] = useState<PerformanceDataResponse | null>(null);
  const [violationsData, setViolationsData] = useState<ViolationsDataResponse | null>(null);
  const [driverAnalytics, setDriverAnalytics] = useState<DriverAnalyticsResponse | null>(null);
  const [distanceChartData, setDistanceChartData] = useState<DistanceChartResponse | null>(null);
  const [fuelChartData, setFuelChartData] = useState<FuelChartResponse | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>('today');
  const [customDateRange, setCustomDateRange] = useState<CustomDateRange>({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  const loadAllVehicleData = async () => {
    try {
      setLoading(true);
      
      const range = selectedPeriod === 'custom' ? customDateRange : undefined;
      
      console.log('🔄 Loading vehicle data for ID:', vehicleId);
      console.log('📅 Selected period:', selectedPeriod);
      console.log('📅 Custom range:', range);
      
      // Load vehicle detail first
      const vehicleDetail = await vehicleService.getVehicleDetail(vehicleId);
      console.log('✅ Vehicle detail loaded:', vehicleDetail);
      setVehicle(vehicleDetail);
      
      // Load performance data
      try {
        const performance = await vehicleService.getVehiclePerformance(vehicleId, selectedPeriod, range);
        console.log('✅ Performance data loaded:', performance);
        setPerformanceData(performance);
      } catch (error) {
        console.error('❌ Error loading performance data:', error);
        setPerformanceData(null);
      }
      
      // Load violations data
      try {
        const violations = await vehicleService.getVehicleViolations(vehicleId, selectedPeriod, range);
        console.log('✅ Violations data loaded:', violations);
        setViolationsData(violations);
      } catch (error) {
        console.error('❌ Error loading violations data:', error);
        setViolationsData(null);
      }
      
      // Load driver analytics
      try {
        const driverAnalytics = await vehicleService.getVehicleDriverAnalytics(vehicleId, selectedPeriod, range);
        console.log('✅ Driver analytics loaded:', driverAnalytics);
        setDriverAnalytics(driverAnalytics);
      } catch (error) {
        console.error('❌ Error loading driver analytics:', error);
        setDriverAnalytics(null);
      }
      
      // Load distance chart
      try {
        const distanceChart = await vehicleService.getVehicleDistanceChart(vehicleId, selectedPeriod, range);
        console.log('✅ Distance chart loaded:', distanceChart);
        setDistanceChartData(distanceChart);
      } catch (error) {
        console.error('❌ Error loading distance chart:', error);
        setDistanceChartData(null);
      }
      
      // Load fuel chart
      try {
        const fuelChart = await vehicleService.getVehicleFuelChart(vehicleId, selectedPeriod, range);
        console.log('✅ Fuel chart loaded:', fuelChart);
        setFuelChartData(fuelChart);
      } catch (error) {
        console.error('❌ Error loading fuel chart:', error);
        setFuelChartData(null);
      }
      
    } catch (error) {
      console.error('Error loading vehicle data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllVehicleData();
    setRefreshing(false);
  };

  useEffect(() => {
    loadAllVehicleData();
  }, [vehicleId, selectedPeriod, customDateRange]);

  const handlePeriodChange = (period: TimePeriod) => {
    setSelectedPeriod(period);
  };

  const handleCustomDateRangeChange = (range: CustomDateRange) => {
    setCustomDateRange(range);
  };

  const getPeriodDisplayText = () => {
    const periods = {
      today: 'Today',
      week: 'Last Week',
      month: 'Last Month',
      sixMonths: 'Last 6 Months',
      year: 'Last Year',
      custom: 'Custom Range'
    };
    
    if (selectedPeriod === 'custom') {
      const start = new Date(customDateRange.startDate).toLocaleDateString();
      const end = new Date(customDateRange.endDate).toLocaleDateString();
      return `${start} - ${end}`;
    }
    return periods[selectedPeriod] || 'Select Period';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#10b981';
      case 'inactive': return '#6b7280';
      case 'maintenance': return '#f59e0b';
      case 'idle': return '#3b82f6';
      default: return '#6b7280';
    }
  };

  const getTypeIcon = (type?: string) => {
    if (!type) return 'car';
    
    switch (type.toLowerCase()) {
      case 'car':
      case 'sedan':
      case 'hatchback':
        return 'car';
      case 'suv':
        return 'car-sport';
      case 'truck':
        return 'car-sport';
      case 'bus':
        return 'bus';
      case 'motorcycle':
        return 'bicycle';
      default:
        return 'car';
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const renderOverviewTab = () => (
    <View style={styles.tabContent}>
      {/* Vehicle Information Section */}
      <View style={[styles.vehicleInfoSection, { backgroundColor: colors.card }]}>
        <View style={styles.vehicleInfoHeader}>
          <Ionicons name="car" size={20} color="#911403" />
          <Text style={[styles.vehicleInfoSectionTitle, { color: colors.foreground }]}>Vehicle Information</Text>
        </View>
        <View style={styles.vehicleInfoGrid}>
          <View style={styles.vehicleInfoRow}>
            <View style={styles.vehicleInfoItem}>
              <Text style={[styles.vehicleInfoLabel, { color: colors.mutedForeground }]}>VIN</Text>
              <Text style={[styles.vehicleInfoValue, { color: colors.foreground }]}>
                {vehicle?.vin || 'N/A'}
              </Text>
            </View>
            <View style={styles.vehicleInfoItem}>
              <Text style={[styles.vehicleInfoLabel, { color: colors.mutedForeground }]}>Color</Text>
              <Text style={[styles.vehicleInfoValue, { color: colors.foreground }]}>
                {vehicle?.color || 'N/A'}
              </Text>
            </View>
          </View>
          <View style={styles.vehicleInfoRow}>
            <View style={styles.vehicleInfoItem}>
              <Text style={[styles.vehicleInfoLabel, { color: colors.mutedForeground }]}>Type</Text>
              <Text style={[styles.vehicleInfoValue, { color: colors.foreground }]}>
                {vehicle?.type || 'N/A'}
              </Text>
            </View>
            <View style={styles.vehicleInfoItem}>
              <Text style={[styles.vehicleInfoLabel, { color: colors.mutedForeground }]}>Fuel Type</Text>
              <Text style={[styles.vehicleInfoValue, { color: colors.foreground }]}>
                {vehicle?.fuelType || 'N/A'}
              </Text>
            </View>
          </View>
          <View style={styles.vehicleInfoRow}>
            <View style={styles.vehicleInfoItem}>
              <Text style={[styles.vehicleInfoLabel, { color: colors.mutedForeground }]}>Year</Text>
              <Text style={[styles.vehicleInfoValue, { color: colors.foreground }]}>
                {vehicle?.year || 'N/A'}
              </Text>
            </View>
            <View style={styles.vehicleInfoItem}>
              <Text style={[styles.vehicleInfoLabel, { color: colors.mutedForeground }]}>Model</Text>
              <Text style={[styles.vehicleInfoValue, { color: colors.foreground }]}>
                {vehicle?.model || 'N/A'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.quickStatsContainer}>
        {/* Distance Traveled */}
        <View style={[styles.quickStatCard, { backgroundColor: colors.card }]}>
          <View style={styles.quickStatHeader}>
            <Text style={[styles.quickStatTitle, { color: colors.foreground }]}>Distance Traveled</Text>
          </View>
          <View style={styles.quickStatContent}>
            <Text style={[styles.quickStatValue, { color: '#911403' }]}>
              {performanceData?.totalDistance ? `${performanceData.totalDistance.toLocaleString()} km` : 'Loading...'}
            </Text>
            <Text style={[styles.quickStatSubtext, { color: colors.mutedForeground }]}>
              {getPeriodDisplayText()}
            </Text>
          </View>
        </View>

        {/* Fuel Consumption */}
        <View style={[styles.quickStatCard, { backgroundColor: colors.card }]}>
          <View style={styles.quickStatHeader}>
            <Text style={[styles.quickStatTitle, { color: colors.foreground }]}>Fuel Consumption</Text>
          </View>
          <View style={styles.quickStatContent}>
            <Text style={[styles.quickStatValue, { color: '#911403' }]}>
              {performanceData?.fuelConsumption ? `${performanceData.fuelConsumption} L` : 'Loading...'}
            </Text>
            <Text style={[styles.quickStatSubtext, { color: colors.mutedForeground }]}>
              {performanceData?.fuelEfficiency ? `${performanceData.fuelEfficiency} km/L efficiency` : '0 km/L efficiency'}
            </Text>
          </View>
        </View>

        {/* Total Violations */}
        <View style={[styles.quickStatCard, { backgroundColor: colors.card }]}>
          <View style={styles.quickStatHeader}>
            <Text style={[styles.quickStatTitle, { color: colors.foreground }]}>Total Violations</Text>
          </View>
          <View style={styles.quickStatContent}>
            <Text style={[styles.quickStatValue, { color: '#911403' }]}>
              {violationsData ? 
                (violationsData.speedViolations + violationsData.geofenceViolations + violationsData.harshBraking + violationsData.rapidAcceleration) : 
                'Loading...'
              }
            </Text>
            <Text style={[styles.quickStatSubtext, { color: colors.mutedForeground }]}>
              Safety incidents
            </Text>
          </View>
        </View>
      </View>



    </View>
  );

  const renderPerformanceTab = () => (
    <View style={styles.tabContent}>
      {/* Performance Metrics Summary */}
      <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="bar-chart" size={18} color="#911403" />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Performance Summary</Text>
        </View>
        
        <View style={styles.performanceGrid}>
          <View style={styles.performanceItem}>
            <View style={styles.performanceIcon}>
              <Ionicons name="map" size={20} color="#911403" />
            </View>
            <Text style={[styles.performanceValue, { color: colors.foreground }]}>
              {performanceData?.totalDistance ? `${performanceData.totalDistance.toLocaleString()} km` : '0 km'}
            </Text>
            <Text style={[styles.performanceLabel, { color: colors.mutedForeground }]}>Total Distance</Text>
          </View>
          <View style={styles.performanceItem}>
            <View style={styles.performanceIcon}>
              <Ionicons name="speedometer" size={20} color="#911403" />
            </View>
            <Text style={[styles.performanceValue, { color: colors.foreground }]}>
              {performanceData?.averageSpeed ? `${performanceData.averageSpeed} km/h` : '0 km/h'}
            </Text>
            <Text style={[styles.performanceLabel, { color: colors.mutedForeground }]}>Avg Speed</Text>
          </View>
          <View style={styles.performanceItem}>
            <View style={styles.performanceIcon}>
              <Ionicons name="water" size={20} color="#911403" />
            </View>
            <Text style={[styles.performanceValue, { color: colors.foreground }]}>
              {performanceData?.fuelConsumption ? `${performanceData.fuelConsumption} L` : '0 L'}
            </Text>
            <Text style={[styles.performanceLabel, { color: colors.mutedForeground }]}>Fuel Used</Text>
          </View>
          <View style={styles.performanceItem}>
            <View style={styles.performanceIcon}>
              <Ionicons name="time" size={20} color="#911403" />
            </View>
            <Text style={[styles.performanceValue, { color: colors.foreground }]}>
              {performanceData?.drivingTime ? `${performanceData.drivingTime}h` : '0h'}
            </Text>
            <Text style={[styles.performanceLabel, { color: colors.mutedForeground }]}>Drive Time</Text>
          </View>
        </View>
      </View>

      {/* Distance Chart */}
      {distanceChartData && distanceChartData.data && distanceChartData.data.length > 0 && (
        <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="trending-up" size={18} color="#911403" />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Distance Over Time</Text>
          </View>
          <View style={styles.chartContainer}>
            <LineChart
              data={{
                labels: distanceChartData.data.map((item: any) => {
                  const date = new Date(item.date);
                  return date.toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric' 
                  });
                }),
                datasets: [{
                  data: distanceChartData.data.map((item: any) => item.value)
                }]
              }}
              width={width - 32}
              height={220}
              chartConfig={{
                backgroundColor: colors.card,
                backgroundGradientFrom: colors.card,
                backgroundGradientTo: colors.card,
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(145, 20, 3, ${opacity})`,
                labelColor: (opacity = 1) => colors.foreground,
                style: {
                  borderRadius: 16
                },
                propsForDots: {
                  r: "6",
                  strokeWidth: "2",
                  stroke: "#911403"
                }
              }}
              bezier
              style={styles.chart}
              withVerticalLabels={true}
              withHorizontalLabels={true}
              withVerticalLines={false}
              withHorizontalLines={true}
              segments={4}
            />
          </View>
        </View>
      )}

      {/* Fuel Consumption Chart */}
      {fuelChartData && fuelChartData.data && fuelChartData.data.length > 0 && (
        <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="water" size={18} color="#911403" />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Fuel Consumption</Text>
          </View>
          <View style={styles.chartContainer}>
            <BarChart
              data={{
                labels: fuelChartData.data.map((item: any) => {
                  const date = new Date(item.date);
                  return date.toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric' 
                  });
                }),
                datasets: [{
                  data: fuelChartData.data.map((item: any) => item.value)
                }]
              }}
              width={width - 32}
              height={220}
              yAxisLabel=""
              yAxisSuffix=""
              chartConfig={{
                backgroundColor: colors.card,
                backgroundGradientFrom: colors.card,
                backgroundGradientTo: colors.card,
                decimalPlaces: 1,
                color: (opacity = 1) => `rgba(145, 20, 3, ${opacity})`,
                labelColor: (opacity = 1) => colors.foreground,
                style: {
                  borderRadius: 16
                }
              }}
              style={styles.chart}
              withVerticalLabels={true}
              withHorizontalLabels={true}
              segments={4}
            />
          </View>
        </View>
      )}



      {/* Violations Summary */}
      {violationsData && (
        <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="warning" size={18} color="#911403" />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Safety Violations</Text>
          </View>
          
          <View style={styles.violationsGrid}>
            <View style={styles.violationItem}>
              <View style={styles.violationIcon}>
                <Ionicons name="speedometer" size={16} color="#ef4444" />
              </View>
              <Text style={[styles.violationValue, { color: colors.foreground }]}>
                {violationsData.speedViolations || 0}
              </Text>
              <Text style={[styles.violationLabel, { color: colors.mutedForeground }]}>Speed Violations</Text>
            </View>
            
            <View style={styles.violationItem}>
              <View style={styles.violationIcon}>
                <Ionicons name="location" size={16} color="#ef4444" />
              </View>
              <Text style={[styles.violationValue, { color: colors.foreground }]}>
                {violationsData.geofenceViolations || 0}
              </Text>
              <Text style={[styles.violationLabel, { color: colors.mutedForeground }]}>Geofence Violations</Text>
            </View>
            
            <View style={styles.violationItem}>
              <View style={styles.violationIcon}>
                <Ionicons name="car" size={16} color="#ef4444" />
              </View>
              <Text style={[styles.violationValue, { color: colors.foreground }]}>
                {violationsData.harshBraking || 0}
              </Text>
              <Text style={[styles.violationLabel, { color: colors.mutedForeground }]}>Harsh Braking</Text>
            </View>
            
            <View style={styles.violationItem}>
              <View style={styles.violationIcon}>
                <Ionicons name="rocket" size={16} color="#ef4444" />
              </View>
              <Text style={[styles.violationValue, { color: colors.foreground }]}>
                {violationsData.rapidAcceleration || 0}
              </Text>
              <Text style={[styles.violationLabel, { color: colors.mutedForeground }]}>Rapid Acceleration</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );

  const renderDriverTab = () => (
    <View style={styles.tabContent}>
      {(vehicle?.driver || vehicle?.driverAssigned) ? (
        <>
          <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="person" size={18} color="#911403" />
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Driver Profile</Text>
            </View>
            
            <View style={styles.driverProfile}>
              <View style={styles.driverProfileAvatar}>
                <Ionicons name="person" size={24} color={colors.mutedForeground} />
              </View>
              <View style={styles.driverProfileInfo}>
                <Text style={[styles.driverProfileName, { color: colors.foreground }]}>
                  {(vehicle.driver || vehicle.driverAssigned)?.name}
                </Text>
                <Text style={[styles.driverProfileEmail, { color: colors.mutedForeground }]}>
                  {(vehicle.driver || vehicle.driverAssigned)?.email}
                </Text>
                <Text style={[styles.driverProfilePhone, { color: colors.mutedForeground }]}>
                  {(vehicle.driver || vehicle.driverAssigned)?.phone || 'No phone'}
                </Text>
              </View>
              <View style={styles.driverActions}>
                <TouchableOpacity style={styles.driverActionButton}>
                  <Ionicons name="call" size={16} color="#911403" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.driverActionButton}>
                  <Ionicons name="mail" size={16} color="#911403" />
                </TouchableOpacity>
              </View>
            </View>
          </View>


        </>
      ) : (
        <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
          <View style={styles.noDriverCard}>
            <Ionicons name="person" size={32} color={colors.mutedForeground} />
            <Text style={[styles.noDriverTitle, { color: colors.foreground }]}>No Driver Assigned</Text>
            <Text style={[styles.noDriverSubtext, { color: colors.mutedForeground }]}>
              This vehicle currently has no assigned driver.
            </Text>
            <TouchableOpacity style={styles.assignDriverButton}>
              <Text style={styles.assignDriverButtonText}>Assign Driver</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverviewTab();
      case 'performance':
        return renderPerformanceTab();
      case 'driver':
        return renderDriverTab();
      default:
        return renderOverviewTab();
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#911403" />
        <Text style={[styles.loadingText, { color: colors.foreground }]}>Loading vehicle details...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Vehicle Info */}
        {vehicle && (
          <View style={styles.vehicleInfo}>
            <View style={styles.vehicleIconContainer}>
              <Ionicons 
                name={getTypeIcon(vehicle.type) as any} 
                size={28} 
                color="#911403" 
              />
            </View>
            <View style={styles.vehicleDetails}>
              <View style={styles.vehicleTitleRow}>
                <Text 
                  style={[styles.vehicleName, { color: colors.foreground }]}
                  numberOfLines={1}
                >
                  {vehicle.name || vehicle.licensePlate || 'Unknown Vehicle'}
                </Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(vehicle.status) }]}>
                  <Text style={styles.statusBadgeText}>{vehicle.status}</Text>
                </View>
              </View>
              <Text 
                style={[styles.vehicleSubtitle, { color: colors.mutedForeground }]}
                numberOfLines={1}
              >
                {vehicle.licensePlate} • {vehicle.model || vehicle.makeModel || 'Unknown Model'}
              </Text>
              <View style={styles.vehicleMeta}>
                <View style={styles.vehicleMetaItem}>
                  <Ionicons name="car" size={12} color={colors.mutedForeground} />
                  <Text style={[styles.vehicleMetaText, { color: colors.mutedForeground }]}>
                    {vehicle.type || 'Unknown'}
                  </Text>
                </View>
                <View style={styles.vehicleMetaItem}>
                  <Ionicons name="water" size={12} color={colors.mutedForeground} />
                  <Text style={[styles.vehicleMetaText, { color: colors.mutedForeground }]}>
                    {vehicle.fuelType || 'Unknown'}
                  </Text>
                </View>
                <View style={styles.vehicleMetaItem}>
                  <Ionicons name="calendar" size={12} color={colors.mutedForeground} />
                  <Text style={[styles.vehicleMetaText, { color: colors.mutedForeground }]}>
                    {vehicle.year || 'Unknown'}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.vehicleStatus}>
              <View style={styles.onlineStatus}>
                <View style={[
                  styles.onlineIndicator, 
                  { backgroundColor: vehicle.status === 'active' ? '#10b981' : '#6b7280' }
                ]} />
                <Text style={[styles.onlineText, { color: colors.foreground }]}>
                  {vehicle.status === 'active' ? 'Online' : 'Offline'}
                </Text>
              </View>
            </View>
          </View>
        )}

      {/* Tabs */}
      <View style={[styles.tabsContainer, { backgroundColor: colors.card }]}>
        <View style={styles.tabsList}>
          {[
            { key: 'overview', label: 'Overview', icon: 'grid' },
            { key: 'performance', label: 'Performance', icon: 'speedometer' },
            { key: 'driver', label: 'Driver', icon: 'person' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabButton,
                activeTab === tab.key && { 
                  backgroundColor: 'white',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 1 },
                  shadowOpacity: 0.1,
                  shadowRadius: 2,
                  elevation: 2,
                }
              ]}
              onPress={() => setActiveTab(tab.key as TabType)}
            >
              <Ionicons 
                name={tab.icon as any} 
                size={16} 
                color={activeTab === tab.key ? '#911403' : colors.mutedForeground} 
              />
              <Text style={[
                styles.tabButtonText,
                { color: activeTab === tab.key ? '#911403' : colors.mutedForeground }
              ]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderTabContent()}
      </ScrollView>

      {/* Filter Panel Modal */}
      <Modal
        visible={showFilter || showFilterPanel}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setShowFilterPanel(false);
          onFilterClose?.();
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.filterPanel, { backgroundColor: colors.background }]}>
            {/* Filter Panel Header */}
            <View style={[styles.filterPanelHeader, { backgroundColor: '#911403' }]}>
              <View style={styles.filterPanelTitleRow}>
                <Ionicons name="calendar" size={20} color="#ffffff" />
                <Text style={styles.filterPanelTitle}>Time Period Filter</Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => {
                  setShowFilterPanel(false);
                  onFilterClose?.();
                }}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Filter Panel Content */}
            <ScrollView style={styles.filterPanelContent} showsVerticalScrollIndicator={false}>
              {/* Time Period Options */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: colors.foreground }]}>
                  Select Time Period
                </Text>
                <View style={styles.filterOptions}>
                  {[
                    { value: 'today', label: 'Today' },
                    { value: 'week', label: 'Last Week' },
                    { value: 'month', label: 'Last Month' },
                    { value: 'sixMonths', label: 'Last 6 Months' },
                    { value: 'year', label: 'Last Year' },
                    { value: 'custom', label: 'Custom Range' },
                  ].map((period) => (
                    <TouchableOpacity
                      key={period.value}
                      style={[
                        styles.filterOption,
                        selectedPeriod === period.value && { backgroundColor: '#91140320' }
                      ]}
                      onPress={() => {
                        handlePeriodChange(period.value as TimePeriod);
                        if (period.value === 'custom') {
                          // TODO: Show custom date picker
                          Alert.alert('Custom Range', 'Custom date picker will be implemented');
                        } else {
                          setShowFilterPanel(false);
                        }
                      }}
                      activeOpacity={0.7}
                    >
                      <Text style={[
                        styles.filterOptionText,
                        { color: selectedPeriod === period.value ? '#911403' : colors.mutedForeground }
                      ]}>
                        {period.label}
                      </Text>
                      {selectedPeriod === period.value && (
                        <Ionicons name="checkmark" size={20} color="#911403" />
                      )}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Custom Date Range Section */}
              {selectedPeriod === 'custom' && (
                <View style={styles.filterSection}>
                  <Text style={[styles.filterSectionTitle, { color: colors.foreground }]}>
                    Custom Date Range
                  </Text>
                  <View style={styles.dateRangeContainer}>
                    <View style={styles.dateInputContainer}>
                      <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>Start Date</Text>
                      <TouchableOpacity
                        style={[styles.dateInput, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => {
                          // TODO: Implement date picker
                          Alert.alert('Date Picker', 'Date picker will be implemented');
                        }}
                      >
                        <Text style={[styles.dateInputText, { color: colors.foreground }]}>
                          {customDateRange.startDate}
                        </Text>
                        <Ionicons name="calendar" size={16} color={colors.mutedForeground} />
                      </TouchableOpacity>
                    </View>
                    <View style={styles.dateInputContainer}>
                      <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>End Date</Text>
                      <TouchableOpacity
                        style={[styles.dateInput, { backgroundColor: colors.card, borderColor: colors.border }]}
                        onPress={() => {
                          // TODO: Implement date picker
                          Alert.alert('Date Picker', 'Date picker will be implemented');
                        }}
                      >
                        <Text style={[styles.dateInputText, { color: colors.foreground }]}>
                          {customDateRange.endDate}
                        </Text>
                        <Ionicons name="calendar" size={16} color={colors.mutedForeground} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )}
            </ScrollView>

            {/* Filter Panel Actions */}
            <View style={[styles.filterPanelActions, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.filterActionButton, styles.cancelButton, { borderColor: colors.border }]}
                onPress={() => setShowFilterPanel(false)}
              >
                <Text style={[styles.filterActionButtonText, { color: colors.foreground }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterActionButton, styles.applyButton]}
                onPress={() => setShowFilterPanel(false)}
              >
                <Text style={[styles.filterActionButtonText, { color: 'white' }]}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  backButton: {
    padding: 8,
    borderRadius: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerButton: {
    padding: 8,
    borderRadius: 8,
  },
  liveTrackingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#911403',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  liveTrackingText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 20,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  vehicleIconContainer: {
    width: 52,
    height: 52,
    backgroundColor: '#91140310',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  vehicleDetails: {
    flex: 1,
    marginRight: 16,
    minWidth: 0, // Allow text to wrap properly
  },
  vehicleTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  vehicleName: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
    flexShrink: 1, // Allow text to shrink and wrap
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeText: {
    color: 'white',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  vehicleSubtitle: {
    fontSize: 13,
    marginBottom: 10,
    flexShrink: 1, // Allow text to shrink and wrap
  },
  vehicleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginTop: 4,
  },
  vehicleMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  vehicleMetaText: {
    fontSize: 11,
  },
  vehicleStatus: {
    alignItems: 'flex-end',
    minWidth: 120,
    flexShrink: 0, // Prevent status section from shrinking
  },
  onlineStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  onlineIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  onlineText: {
    fontSize: 12,
    fontWeight: '600',
  },
  lastUpdateText: {
    fontSize: 10,
    lineHeight: 12,
  },
  tabsContainer: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginHorizontal: 8,
    marginBottom: 16,
  },
  tabsList: {
    flexDirection: 'row',
    backgroundColor: '#f1f3f4',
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
    gap: 6,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  tabContent: {
    paddingVertical: 16,
    gap: 16,
  },
  // Current Status Grid Styles
  currentStatusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statusCard: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  statusCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  statusCardTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusCardContent: {
    gap: 4,
  },
  statusCardValue: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  statusCardSubtext: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusCardSubtextText: {
    fontSize: 11,
  },

  // Quick Stats Styles
  quickStatsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  quickStatCard: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  quickStatHeader: {
    marginBottom: 8,
  },
  quickStatTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  quickStatContent: {
    gap: 4,
  },
  quickStatValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  quickStatSubtext: {
    fontSize: 11,
  },

  // Vehicle Info Section Styles
  vehicleInfoSection: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  vehicleInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  vehicleInfoSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  vehicleInfoGrid: {
    gap: 12,
  },
  vehicleInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  // Info Grid Styles
  infoGrid: {
    gap: 16,
  },
  infoCard: {
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  infoCardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  infoCardContent: {
    gap: 12,
  },
  vehicleInfoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  vehicleInfoItem: {
    width: '45%',
  },
  vehicleInfoLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  vehicleInfoValue: {
    fontSize: 13,
    fontWeight: '600',
  },

  // Driver Info Styles
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  driverProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  driverProfileAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverProfileInfo: {
    flex: 1,
    gap: 2,
  },
  driverProfileName: {
    fontSize: 14,
    fontWeight: '600',
  },
  driverProfileEmail: {
    fontSize: 12,
  },
  driverProfilePhone: {
    fontSize: 12,
  },
  driverActions: {
    flexDirection: 'row',
    gap: 8,
  },
  driverActionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noDriverCard: {
    alignItems: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  noDriverTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  noDriverSubtext: {
    fontSize: 12,
    textAlign: 'center',
  },
  assignDriverButton: {
    backgroundColor: '#911403',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 8,
  },
  assignDriverButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },

  quickStatIcon: {
    width: 36,
    height: 36,
    backgroundColor: '#91140310',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickStatLabel: {
    fontSize: 11,
    marginBottom: 4,
    fontWeight: '500',
  },
  quickStatValue: {
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#e5e7eb',
    borderRadius: 2,
    overflow: 'hidden',
    width: '100%',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  sectionCard: {
    padding: 16,
    borderRadius: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverAvatar: {
    width: 44,
    height: 44,
    backgroundColor: '#e5e7eb',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  driverEmail: {
    fontSize: 12,
    marginBottom: 2,
  },
  driverPhone: {
    fontSize: 12,
  },
  contactButton: {
    width: 36,
    height: 36,
    backgroundColor: '#91140310',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noDriverContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  noDriverText: {
    fontSize: 13,
    marginBottom: 12,
    textAlign: 'center',
  },
  assignButton: {
    backgroundColor: '#911403',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  assignButtonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  detailItem: {
    width: '48%',
    marginBottom: 16,
  },
  detailLabel: {
    fontSize: 11,
    marginBottom: 4,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  performanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  performanceItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 20,
  },
  performanceIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#91140310',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  performanceValue: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  performanceLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  chartsPlaceholder: {
    padding: 32,
    alignItems: 'center',
  },
  chartsPlaceholderText: {
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },
  driverProfile: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  driverProfileAvatar: {
    width: 52,
    height: 52,
    backgroundColor: '#e5e7eb',
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  driverProfileInfo: {
    flex: 1,
  },
  driverProfileName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  driverProfileEmail: {
    fontSize: 12,
    marginBottom: 2,
  },
  driverProfilePhone: {
    fontSize: 12,
  },
  driverActions: {
    flexDirection: 'row',
    gap: 8,
  },
  driverActionButton: {
    width: 36,
    height: 36,
    backgroundColor: '#91140310',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricsContainer: {
    gap: 16,
  },
  metricItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricLabel: {
    fontSize: 13,
    flex: 1,
    fontWeight: '500',
  },
  metricProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '600',
    minWidth: 32,
    textAlign: 'right',
  },
  noDriverCard: {
    padding: 32,
    alignItems: 'center',
  },
  noDriverTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 6,
  },
  noDriverSubtext: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
  },
  assignDriverButton: {
    backgroundColor: '#911403',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  assignDriverButtonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },
  // Filter Button Styles
  filterButtonContainer: {
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#911403',
  },
  // Filter Panel Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  filterPanel: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  filterPanelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  filterPanelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterPanelTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  closeButton: {
    padding: 4,
  },
  filterPanelContent: {
    padding: 16,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  filterOptions: {
    gap: 8,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  filterOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  dateRangeContainer: {
    gap: 16,
  },
  dateInputContainer: {
    gap: 4,
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  dateInputText: {
    fontSize: 14,
    flex: 1,
  },
  filterPanelActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
    borderTopWidth: 1,
  },
  filterActionButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  applyButton: {
    backgroundColor: '#911403',
  },
  filterActionButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Chart Styles
  chartContainer: {
    width: width - 32,
    alignItems: 'center',
    paddingVertical: 16,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  violationsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  violationItem: {
    width: '48%',
    alignItems: 'center',
    marginBottom: 16,
  },
  violationIcon: {
    width: 32,
    height: 32,
    backgroundColor: '#ef444410',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  violationValue: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  violationLabel: {
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
}); 