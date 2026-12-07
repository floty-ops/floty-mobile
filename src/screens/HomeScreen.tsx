import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  DrawerLayoutAndroid,
  Platform,
  ScrollView,
  Keyboard,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import DashboardScreen from './DashboardScreen';
import LiveTrackingScreen from './LiveTrackingScreen';
import NotificationsScreen from './NotificationsScreen';
import VehiclesScreen from './VehiclesScreen';
import VehicleDetailScreen from './VehicleDetailScreen';
import RoutePlaybackScreen from './RoutePlaybackScreen';
import DriverJobsScreen from './DriverJobsScreen';
import DriverJobDetailScreen from './DriverJobDetailScreen';
import DriverDashboardScreen from './DriverDashboardScreen';
import ProfileScreen from './ProfileScreen';
import AdminAttendanceScreen from './AdminAttendanceScreen';
import DriverIncidentsScreen from './DriverIncidentsScreen';
import EmployeeDashboardScreen from './EmployeeDashboardScreen';
import ThemeToggle from '../components/ThemeToggle';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNotifications } from '../contexts/NotificationContext';


type TabType = 'dashboard' | 'live-tracking' | 'notifications' | 'vehicles' | 'vehicle-detail' | 'route-playback' | 'driver-dashboard' | 'driver-live-tracking' | 'driver-jobs' | 'driver-job-detail' | 'driver-incidents' | 'admin-attendance' | 'profile' | 'employee-dashboard' | 'employee-live-tracking';

// Professional Icon Components
const BarChart3Icon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="bar-chart" size={size} color={color} />
);

const MapPinIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="location" size={size} color={color} />
);

const BellIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="notifications" size={size} color={color} />
);

const CarIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="car" size={size} color={color} />
);

const MenuIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="menu" size={size} color={color} />
);

const UserIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="person" size={size} color={color} />
);

const LogoutIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="log-out" size={size} color={color} />
);

  const HomeScreen: React.FC = () => {
  const { colors } = useTheme();
  const { user, logout } = useAuth();
  const { requestPermission } = useNotifications();
  const isDriver = user?.role === 'driver';
  const isEmployee = user?.role === 'employee';
  const homeTab: TabType = isEmployee ? 'employee-dashboard' : isDriver ? 'driver-dashboard' : 'dashboard';
  const trackingTab: TabType = isEmployee ? 'employee-live-tracking' : isDriver ? 'driver-live-tracking' : 'live-tracking';
  const [activeTab, setActiveTab] = useState<TabType>(homeTab);
  const [vehicleDetailId, setVehicleDetailId] = useState<number | null>(null);
  const [driverJobId, setDriverJobId] = useState<number | null>(null);
  const [drawerRef, setDrawerRef] = useState<any>(null);
  const [showVehicleFilter, setShowVehicleFilter] = useState(false);
  const [showRoutePlaybackFilter, setShowRoutePlaybackFilter] = useState(false);
  const [permissionRequested, setPermissionRequested] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Debug: Log when showRoutePlaybackFilter changes
  console.log('🔍 HomeScreen - showRoutePlaybackFilter:', showRoutePlaybackFilter);

  // Automatic notification permission request when user lands on home page
  useEffect(() => {
    const requestNotificationPermission = async () => {
      if (!permissionRequested) {
        console.log('🔔 HomeScreen - Automatically requesting notification permission...');
        try {
          await requestPermission();
          setPermissionRequested(true);
          console.log('🔔 HomeScreen - Notification permission request completed');
        } catch (error) {
          console.log('🔔 HomeScreen - Notification permission request failed:', error);
          setPermissionRequested(true); // Don't retry if failed
        }
      }
    };

    // Request permission after a short delay to ensure app is fully loaded
    const timer = setTimeout(() => {
      requestNotificationPermission();
    }, 1000);

    return () => clearTimeout(timer);
  }, [permissionRequested, requestPermission]);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardScreen onViewLiveTracking={() => setActiveTab('live-tracking')} />;
      case 'live-tracking':
        return <LiveTrackingScreen />;
      case 'driver-dashboard':
        return <DriverDashboardScreen onViewLiveTracking={() => setActiveTab('driver-live-tracking')} onViewJobs={() => setActiveTab('driver-jobs')} />;
      case 'driver-live-tracking':
        return <LiveTrackingScreen assignedOnly />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'vehicles':
        return <VehiclesScreen onVehiclePress={(vehicleId) => {
          setVehicleDetailId(vehicleId);
          setActiveTab('vehicle-detail');
        }} />;
      case 'vehicle-detail':
        return vehicleDetailId ? (
          <VehicleDetailScreen 
            vehicleId={vehicleDetailId} 
            onBack={() => {
              setActiveTab('vehicles');
              setVehicleDetailId(null);
            }}
            showFilter={showVehicleFilter}
            onFilterClose={() => setShowVehicleFilter(false)}
          />
        ) : <VehiclesScreen />;
      case 'route-playback':
        return <RoutePlaybackScreen 
          onBack={() => setActiveTab('dashboard')} 
          showFilter={showRoutePlaybackFilter}
          onFilterClose={() => setShowRoutePlaybackFilter(false)}
        />;
      case 'driver-jobs':
        return <DriverJobsScreen onJobPress={(jobId) => {
          setDriverJobId(jobId);
          setActiveTab('driver-job-detail');
        }} />;
      case 'driver-job-detail':
        return driverJobId ? <DriverJobDetailScreen jobId={driverJobId} onBack={() => {
          setDriverJobId(null);
          setActiveTab('driver-jobs');
        }} /> : <DriverJobsScreen onJobPress={(jobId) => {
          setDriverJobId(jobId);
          setActiveTab('driver-job-detail');
        }} />;
      case 'driver-incidents':
        return <DriverIncidentsScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'admin-attendance':
        return <AdminAttendanceScreen />;
      case 'employee-dashboard':
        return <EmployeeDashboardScreen onViewLiveTracking={() => setActiveTab('employee-live-tracking')} />;
      case 'employee-live-tracking':
        return <LiveTrackingScreen assignedOnly />;
      default:
        return <DashboardScreen onViewLiveTracking={() => setActiveTab('live-tracking')} />;
    }
  };



  const DrawerItem: React.FC<{
    title: string;
    icon: React.ReactNode;
    onPress: () => void;
    isActive?: boolean;
  }> = ({ title, icon, onPress, isActive = false }) => (
    <TouchableOpacity
      style={[
        styles.drawerItem,
        {
          backgroundColor: isActive ? colors.primary + '20' : 'transparent',
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}>
      <View style={styles.drawerItemContent}>
        <View style={[styles.drawerItemIcon, { backgroundColor: colors.muted }]}>
          {icon}
        </View>
                  <Text
            style={[
              styles.drawerItemText,
              {
                color: isActive ? colors.primary : colors.foreground,
                fontWeight: isActive ? '600' : '500',
              },
            ]}>
            {title}
          </Text>
      </View>
    </TouchableOpacity>
  );

  const renderDrawer = () => (
    <View style={[styles.drawerContainer, { backgroundColor: colors.background }]}>
      {/* Drawer Header */}
      <View style={styles.drawerHeader}>
        <View style={styles.drawerHeaderContent}>
          <View style={styles.userAvatar}>
            <UserIcon color="#ffffff" size={32} />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'user@example.com'}</Text>
          </View>
        </View>
      </View>

      {/* Drawer Menu Items */}
      <ScrollView style={styles.drawerMenu}>
        {isDriver && <DrawerItem
          title="Dashboard"
          icon={<BarChart3Icon color={activeTab === 'driver-dashboard' ? '#911403' : '#6b7280'} size={20} />}
          onPress={() => { setActiveTab('driver-dashboard'); drawerRef?.closeDrawer(); }}
          isActive={activeTab === 'driver-dashboard'}
        />}
        {isDriver && <DrawerItem
          title="Live Tracking"
          icon={<MapPinIcon color={activeTab === 'driver-live-tracking' ? '#911403' : '#6b7280'} size={20} />}
          onPress={() => { setActiveTab('driver-live-tracking'); drawerRef?.closeDrawer(); }}
          isActive={activeTab === 'driver-live-tracking'}
        />}
        {isDriver && <DrawerItem
          title="My Jobs"
          icon={<Ionicons name="briefcase" color={activeTab.startsWith('driver-job') ? '#911403' : '#6b7280'} size={20} />}
          onPress={() => {
            setDriverJobId(null);
            setActiveTab('driver-jobs');
            drawerRef?.closeDrawer();
          }}
          isActive={activeTab === 'driver-jobs' || activeTab === 'driver-job-detail'}
        />}
        {isDriver && <DrawerItem
          title="Incidents"
          icon={<Ionicons name="warning" color={activeTab === 'driver-incidents' ? '#911403' : '#6b7280'} size={20} />}
          onPress={() => {
            setActiveTab('driver-incidents');
            drawerRef?.closeDrawer();
          }}
          isActive={activeTab === 'driver-incidents'}
        />}
        {isEmployee && <DrawerItem
          title="Dashboard"
          icon={<BarChart3Icon color={activeTab === 'employee-dashboard' ? '#911403' : '#6b7280'} size={20} />}
          onPress={() => { setActiveTab('employee-dashboard'); drawerRef?.closeDrawer(); }}
          isActive={activeTab === 'employee-dashboard'}
        />}
        {isEmployee && <DrawerItem
          title="Live Tracking"
          icon={<MapPinIcon color={activeTab === 'employee-live-tracking' ? '#911403' : '#6b7280'} size={20} />}
          onPress={() => { setActiveTab('employee-live-tracking'); drawerRef?.closeDrawer(); }}
          isActive={activeTab === 'employee-live-tracking'}
        />}
        {!isDriver && !isEmployee && <DrawerItem
          title="Dashboard"
          icon={<BarChart3Icon color={activeTab === 'dashboard' ? '#911403' : '#6b7280'} size={20} />}
          onPress={() => {
            setActiveTab('dashboard');
            drawerRef?.closeDrawer();
          }}
          isActive={activeTab === 'dashboard'}
        />}
        {!isDriver && !isEmployee && <DrawerItem
          title="Vehicles"
          icon={<CarIcon color="#6b7280" size={20} />}
          onPress={() => {
            setActiveTab('vehicles');
            drawerRef?.closeDrawer();
          }}
          isActive={activeTab === 'vehicles'}
        />}
        {!isDriver && !isEmployee && <DrawerItem
          title="Route Playback"
          icon={<MapPinIcon color="#6b7280" size={20} />}
          onPress={() => {
            setActiveTab('route-playback');
            drawerRef?.closeDrawer();
          }}
          isActive={activeTab === 'route-playback'}
        />}
        {(user?.role === 'admin' || user?.role === 'manager') && <DrawerItem
          title="Attendance"
          icon={<Ionicons name="calendar" color={activeTab === 'admin-attendance' ? '#911403' : '#6b7280'} size={20} />}
          onPress={() => {
            setActiveTab('admin-attendance');
            drawerRef?.closeDrawer();
          }}
          isActive={activeTab === 'admin-attendance'}
        />}
        
        <View style={[styles.drawerDivider, { backgroundColor: colors.border }]} />
        
        <DrawerItem
          title="Profile"
          icon={<UserIcon color={activeTab === 'profile' ? '#911403' : '#6b7280'} size={20} />}
          onPress={() => {
            setActiveTab('profile');
            drawerRef?.closeDrawer();
          }}
          isActive={activeTab === 'profile'}
        />
        <DrawerItem
          title="Logout"
          icon={<LogoutIcon color="#ef4444" size={20} />}
          onPress={() => {
            drawerRef?.closeDrawer();
            logout();
          }}
        />
      </ScrollView>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      {activeTab === 'driver-job-detail' ? (
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => {
            setDriverJobId(null);
            setActiveTab('driver-jobs');
          }}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
      ) : activeTab === 'vehicle-detail' ? (
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => {
            setActiveTab('vehicles');
            setVehicleDetailId(null);
          }}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
      ) : activeTab === 'route-playback' ? (
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => {
            setActiveTab('dashboard');
          }}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
      ) : (
      <TouchableOpacity
        style={styles.menuButton}
        onPress={() => drawerRef?.openDrawer()}>
        <MenuIcon color="#ffffff" size={24} />
      </TouchableOpacity>
      )}
      
      <View style={styles.headerContent}>
        <Text style={styles.headerTitle}>
          {activeTab === 'dashboard' && 'Dashboard'}
          {activeTab === 'live-tracking' && 'Live Tracking'}
          {activeTab === 'notifications' && 'Notifications'}
          {activeTab === 'vehicles' && 'Vehicles'}
          {activeTab === 'vehicle-detail' && 'Vehicle Details'}
          {activeTab === 'route-playback' && 'Route Playback'}
          {activeTab === 'driver-jobs' && 'My Jobs'}
          {activeTab === 'driver-dashboard' && 'Driver Dashboard'}
          {activeTab === 'driver-live-tracking' && 'My Live Tracking'}
          {activeTab === 'driver-job-detail' && 'Job Details'}
          {activeTab === 'driver-incidents' && 'Incident Reports'}
          {activeTab === 'profile' && 'My Profile'}
          {activeTab === 'admin-attendance' && 'Vehicle Attendance'}
          {activeTab === 'employee-dashboard' && 'My Dashboard'}
          {activeTab === 'employee-live-tracking' && 'My Vehicle'}
        </Text>
        <Text style={styles.headerSubtitle}>
          {activeTab === 'dashboard' && 'Vehicle fleet overview'}
          {activeTab === 'live-tracking' && 'Real-time monitoring'}
          {activeTab === 'notifications' && 'Alerts & updates'}
          {activeTab === 'vehicles' && 'Manage your fleet'}
          {activeTab === 'vehicle-detail' && 'Vehicle information & status'}
          {activeTab === 'route-playback' && 'Historical route analysis'}
          {activeTab === 'driver-jobs' && 'Your assigned work'}
          {activeTab === 'driver-dashboard' && 'Your live work overview'}
          {activeTab === 'driver-live-tracking' && 'Your assigned vehicles'}
          {activeTab === 'driver-job-detail' && 'Route, checkpoints and progress'}
          {activeTab === 'driver-incidents' && 'Report and review safety events'}
          {activeTab === 'profile' && 'Manage your account information'}
          {activeTab === 'admin-attendance' && 'Daily attendance and overtime overview'}
          {activeTab === 'employee-dashboard' && 'Your assigned vehicle overview'}
          {activeTab === 'employee-live-tracking' && 'Live location of your assigned vehicle'}
        </Text>
      </View>
      
      {activeTab === 'vehicle-detail' ? (
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => {
            setShowVehicleFilter(true);
          }}>
          <Ionicons name="filter" size={24} color="#ffffff" />
        </TouchableOpacity>
      ) : activeTab === 'route-playback' ? (
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => {
            console.log('🔍 Route Playback filter button pressed');
            console.log('🔍 Setting showRoutePlaybackFilter to true');
            setShowRoutePlaybackFilter(true);
          }}>
          <Ionicons name="filter" size={24} color="#ffffff" />
        </TouchableOpacity>
      ) : (
      <ThemeToggle variant="button" size="small" />
      )}
    </View>
  );

  const mainContent = (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      {renderHeader()}
      
      {/* Main Content */}
      <View style={styles.content}>{renderTabContent()}</View>

      {/* Professional Curved Bottom Tab Bar */}
      {!keyboardVisible && <View style={styles.curvedTabBar}>
        {/* Main curved container */}
        <View style={[styles.curvedBackground, { 
          backgroundColor: colors.card,
          borderTopColor: colors.border 
        }]}>
          {/* Left side curve */}
          <View style={[styles.leftCurve, { backgroundColor: colors.card }]} />
          
          {/* Center content */}
          <View style={styles.centerContent}>
            {/* Left Tab - driver/employee/admin live tracking */}
            <TouchableOpacity
              style={[
                styles.sideTabButton,
              ]}
              onPress={() => setActiveTab(trackingTab)}
            >
              <View style={[
                styles.tabIconContainer,
                activeTab === trackingTab && styles.activeTabIconContainer,
              ]}>
                <MapPinIcon color={activeTab === trackingTab ? '#ffffff' : '#6b7280'} size={20} />
              </View>
              <Text style={[
                styles.sideTabText,
                { color: colors.mutedForeground },
                activeTab === trackingTab && styles.activeSideTabText,
              ]}>
                Live Tracking
              </Text>
            </TouchableOpacity>

            {/* Center Curved Button - Dashboard */}
            <View style={styles.centerButtonContainer}>
              <TouchableOpacity
                style={[
                  styles.centerButton,
                  activeTab === homeTab && styles.activeCenterButton,
                ]}
                onPress={() => setActiveTab(homeTab)}
              >
                <View style={styles.centerButtonInner}>
                  <BarChart3Icon color="#ffffff" size={24} />
                </View>
              </TouchableOpacity>
              <Text style={[
                styles.centerTabText,
                { color: colors.mutedForeground },
                activeTab === homeTab && styles.activeCenterTabText,
              ]}>
                Dashboard
              </Text>
            </View>

            {/* Right Tab - Notifications */}
            <TouchableOpacity
              style={[
                styles.sideTabButton,              
              ]}
              onPress={() => setActiveTab('notifications')}
            >
              <View style={[
                styles.tabIconContainer,
                activeTab === 'notifications' && styles.activeTabIconContainer,
              ]}>
                <BellIcon 
                  color={activeTab === 'notifications' ? '#ffffff' : '#9ca3af'} 
                  size={20} 
                />
              </View>
              <Text style={[
                styles.sideTabText,
                { color: colors.mutedForeground },
                activeTab === 'notifications' && styles.activeSideTabText,
              ]}>
                Notifications
              </Text>
            </TouchableOpacity>
          </View>

          {/* Right side curve */}
          <View style={[styles.rightCurve, { backgroundColor: colors.card }]} />
        </View>
      </View>}
    </View>
  );

  if (Platform.OS === 'android') {
    return (
      <DrawerLayoutAndroid
        ref={(ref) => setDrawerRef(ref)}
        drawerWidth={280}
        drawerPosition="left"
        renderNavigationView={renderDrawer}
        drawerBackgroundColor="#ffffff">
        <SafeAreaView style={styles.safeArea}>
          <StatusBar 
            barStyle="light-content"
            backgroundColor="#911403"
          />
          {mainContent}
        </SafeAreaView>
      </DrawerLayoutAndroid>
    );
  }

  // For iOS, we'll use a simplified version without drawer for now
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar 
        barStyle="light-content"
        backgroundColor="#911403"
      />
      {mainContent}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#911403',
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#911403',
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  notificationButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingBottom: 40,
  },
  drawerContainer: {
    flex: 1,
  },
  drawerHeader: {
    backgroundColor: '#911403',
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  drawerHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  drawerMenu: {
    flex: 1,
    paddingTop: 12,
  },
  drawerItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 8,
    marginBottom: 2,
    borderRadius: 8,
  },
  drawerItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  drawerItemIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  drawerItemText: {
    fontSize: 16,
    flex: 1,
  },
  drawerDivider: {
    height: 1,
    marginVertical: 16,
    marginHorizontal: 20,
  },
  // Professional Curved Bottom Bar Styles
  curvedTabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 70,
  },
  curvedBackground: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 8,
  },
  leftCurve: {
    width: 40,
    height: 40,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomLeftRadius: 0,
    position: 'absolute',
    left: 0,
    top: 0,
  },
  rightCurve: {
    width: 40,
    height: 40,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 25,
    borderBottomRightRadius: 0,
    borderBottomLeftRadius: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  centerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  sideTabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  activeSideTabButton: {
    // backgroundColor: 'rgba(145, 20, 3, 0.08)',
    // borderRadius: 12,
    // paddingHorizontal: 12,
    // paddingVertical: 8,
    // borderWidth: 1,
    // borderColor: 'rgba(145, 20, 3, 0.2)',
  },
  sideTabText: {
    fontSize: 10,
    marginTop: 3,
    color: '#6b7280',
    textAlign: 'center',
    fontWeight: '500',
  },
  activeSideTabText: {
    color: '#911403',
    fontWeight: '700',
    fontSize: 11,
  },
  centerButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  centerButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#911403',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  activeCenterButton: {
    backgroundColor: '#911403',
    transform: [{ scale: 1.1 }],
  },
  centerTabText: {
    fontSize: 10,
    color: '#6b7280',
    textAlign: 'center',
    fontWeight: '500',
  },
  activeCenterTabText: {
    color: '#911403',
    fontWeight: '600',
  },
  tabIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  activeTabIconContainer: {
    backgroundColor: '#911403',
    borderRadius: 10,
    width: 32,
    height: 32,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  centerButtonInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#911403',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
});

export default HomeScreen;
