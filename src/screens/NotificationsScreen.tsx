import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  ActivityIndicator,
  Alert as RNAlert,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { alertService, Alert as AlertData, AlertType, AlertStatus, AlertSeverity } from '../services/alert.service';
import Ionicons from 'react-native-vector-icons/Ionicons';

const { width } = Dimensions.get('window');

// Professional Icon Components
const BellIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="notifications" size={size} color={color} />
);

const AlertTriangleIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="warning" size={size} color={color} />
);

const CheckCircleIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="checkmark-circle" size={size} color={color} />
);

const InfoIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="information-circle" size={size} color={color} />
);

const CarIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="car" size={size} color={color} />
);

const FuelIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="water" size={size} color={color} />
);

const SpeedIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="speedometer" size={size} color={color} />
);

const MaintenanceIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="construct" size={size} color={color} />
);

const MapPinIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="location" size={size} color={color} />
);

// Using AlertData from the service instead of local Notification interface

const NotificationsScreen: React.FC = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [hasMoreData, setHasMoreData] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const itemsPerPage = 20; // Load 20 items per page

  // Fetch alerts from API
  const fetchAlerts = async (page: number = 1, append: boolean = false) => {
    try {
      if (page === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      
      if (!user?.clientId) {
        console.error('No client ID found for user');
        setAlerts([]);
        return;
      }

      const response = await alertService.getAlerts({
        clientId: Number(user.clientId),
        page: page,
        limit: itemsPerPage,
      });

      const newAlerts = response.data || [];
      
      if (append) {
        setAlerts(prev => [...prev, ...newAlerts]);
      } else {
        setAlerts(newAlerts);
      }
      
      // Update pagination state
      setCurrentPage(page);
      setTotalPages(response.totalPages || 0);
      setTotalItems(response.total || 0);
      setHasMoreData(page < (response.totalPages || 0));
      
      // Fetch unread count only on first load
      if (page === 1) {
        const count = await alertService.getUnreadCount(Number(user.clientId));
        setUnreadCount(count);
      }
      
      console.log('📋 Alerts loaded:', {
        page: page,
        count: newAlerts.length,
        total: response.total,
        totalPages: response.totalPages,
        hasMore: page < (response.totalPages || 0),
        unreadCount: page === 1 ? await alertService.getUnreadCount(Number(user.clientId)) : 'not fetched',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('❌ Error fetching alerts:', error);
      if (page === 1) {
        setAlerts([]);
        setUnreadCount(0);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // Load more alerts
  const loadMoreAlerts = async () => {
    if (loadingMore || !hasMoreData) return;
    
    const nextPage = currentPage + 1;
    await fetchAlerts(nextPage, true);
  };

  // Handle scroll to load more
  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const paddingToBottom = 20; // Load more when 20px from bottom
    
    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom) {
      loadMoreAlerts();
    }
  };

  // Update alert status
  const updateAlertStatus = async (alertId: number, newStatus: AlertStatus) => {
    try {
      await alertService.updateAlertStatus(alertId, newStatus);
      
      // Update local state
      setAlerts(prev =>
        prev.map(alert =>
          alert.id === alertId
            ? { ...alert, status: newStatus }
            : alert
        )
      );
      
      // Refresh unread count
      if (user?.clientId) {
        const count = await alertService.getUnreadCount(Number(user.clientId));
        setUnreadCount(count);
      }
      
      console.log('✅ Alert status updated:', {
        id: alertId,
        status: newStatus,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('❌ Error updating alert status:', error);
      RNAlert.alert('Error', 'Failed to update alert status');
    }
  };

  // Handle status change
  const handleStatusChange = (alertId: number, newStatus: string) => {
    const statusMap: Record<string, AlertStatus> = {
      'acknowledge': 'acknowledged',
      'resolve': 'resolved',
      'dismiss': 'dismissed',
    };
    
    const alertStatus = statusMap[newStatus];
    if (alertStatus) {
      updateAlertStatus(alertId, alertStatus);
    }
  };

  // Refresh data
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setCurrentPage(1);
    setHasMoreData(true);
    fetchAlerts(1, false).finally(() => setRefreshing(false));
  }, [user?.clientId]);

  // Load data on mount
  useEffect(() => {
    fetchAlerts(1, false);
  }, [user?.clientId]);

  const markAsRead = (id: number) => {
    handleStatusChange(id, 'acknowledge');
  };

  const getAlertIcon = (type: AlertType, severity: AlertSeverity) => {
    switch (type) {
      case 'geofence':
        return <MapPinIcon color={getSeverityColor(severity)} size={20} />;
      case 'rule':
        return <AlertTriangleIcon color={getSeverityColor(severity)} size={20} />;
      case 'maintenance':
        return <MaintenanceIcon color={getSeverityColor(severity)} size={20} />;
      case 'system':
        return <InfoIcon color={getSeverityColor(severity)} size={20} />;
      default:
        return <CarIcon color={getSeverityColor(severity)} size={20} />;
    }
  };

  const getSeverityColor = (severity: AlertSeverity) => {
    switch (severity) {
      case 'critical':
        return '#dc2626';
      case 'high':
        return '#ef4444';
      case 'medium':
        return '#f59e0b';
      case 'low':
        return '#10b981';
      default:
        return '#6b7280';
    }
  };

  const getStatusColor = (status: AlertStatus) => {
    switch (status) {
      case 'active':
        return '#ef4444';
      case 'acknowledged':
        return '#f59e0b';
      case 'resolved':
        return '#10b981';
      case 'dismissed':
        return '#6b7280';
      default:
        return '#6b7280';
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
      
      if (diffInMinutes < 1) return 'Just now';
      if (diffInMinutes < 60) return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
      
      const diffInHours = Math.floor(diffInMinutes / 60);
      if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
      
      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays < 7) return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
      
      return date.toLocaleDateString();
    } catch (error) {
      return 'Unknown time';
    }
  };

  const isUnread = (status: AlertStatus) => {
    return status === 'active';
  };

  const AlertCard: React.FC<{ alert: AlertData }> = ({ alert }) => (
    <TouchableOpacity
      style={[
        styles.notificationCard,
        {
          backgroundColor: isUnread(alert.status) ? '#fef7f0' : '#ffffff',
        },
      ]}
      onPress={() => markAsRead(alert.id)}
      activeOpacity={0.7}>
      
      {/* Alert Content */}
      <View style={styles.notificationContent}>
        <View style={styles.notificationHeader}>
          <View style={[styles.notificationIcon, { backgroundColor: getSeverityColor(alert.severity) + '15' }]}>
            {getAlertIcon(alert.type, alert.severity)}
          </View>
          <View style={styles.notificationInfo}>
            <View style={styles.titleRow}>
            <Text style={[styles.notificationTitle, { color: colors.foreground }]}>
                {alert.title}
            </Text>
              {isUnread(alert.status) && (
                <View style={[styles.unreadIndicator, { backgroundColor: getSeverityColor(alert.severity) }]} />
              )}
            </View>
            <Text style={[styles.notificationTime, { color: colors.mutedForeground }]}>
              {formatDate(alert.createdAt)}
            </Text>
          </View>
        </View>
        
        <Text style={[styles.notificationMessage, { color: colors.mutedForeground }]}>
          {alert.message}
        </Text>
        
        {/* Vehicle/Driver Info */}
        {(alert.vehicle || alert.driver) && (
          <View style={styles.alertDetails}>
            {alert.vehicle && (
              <View style={styles.detailRow}>
                <CarIcon color={colors.mutedForeground} size={14} />
                <Text style={[styles.alertDetail, { color: colors.mutedForeground }]}>
                  {alert.vehicle.licensePlate}
                </Text>
              </View>
            )}
            {alert.driver && (
              <View style={styles.detailRow}>
                <Ionicons name="person" color={colors.mutedForeground} size={14} />
                <Text style={[styles.alertDetail, { color: colors.mutedForeground }]}>
                  {alert.driver.name}
                </Text>
              </View>
            )}
          </View>
        )}
        
        {/* Status Badge */}
        <View style={styles.badgeContainer}>
          <View style={[styles.priorityBadge, { backgroundColor: getStatusColor(alert.status) + '15' }]}>
            <Text style={[styles.priorityText, { color: getStatusColor(alert.status) }]}>
              {alert.status.toUpperCase()}
          </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Stats Section */}
      <View style={styles.statsSection}>
        {/* Total Alerts Header */}
        <View style={styles.totalAlertsHeader}>
          <Text style={[styles.totalAlertsTitle, { color: colors.foreground }]}>
            Total Alerts
          </Text>
          <Text style={[styles.totalAlertsCount, { color: '#911403' }]}>
            {totalItems.toLocaleString()}
          </Text>
        </View>
        
        <View style={styles.headerStats}>
          <View style={[styles.statCard, { backgroundColor: '#ef444420' }]}>
            <AlertTriangleIcon color="#ef4444" size={16} />
            <Text style={[styles.statNumber, { color: '#ef4444' }]}>
              {alerts.filter(a => a.severity === 'high' || a.severity === 'critical').length}
            </Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#f59e0b20' }]}>
            <AlertTriangleIcon color="#f59e0b" size={16} />
            <Text style={[styles.statNumber, { color: '#f59e0b' }]}>
              {alerts.filter(a => a.severity === 'medium').length}
            </Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#10b98120' }]}>
            <CheckCircleIcon color="#10b981" size={16} />
            <Text style={[styles.statNumber, { color: '#10b981' }]}>
              {alerts.filter(a => a.status === 'resolved').length}
            </Text>
          </View>
        </View>
      </View>

      {/* Notifications List */}
      <ScrollView
        style={styles.notificationsList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#911403']}
            tintColor="#911403"
          />
        }
        contentContainerStyle={styles.notificationsContent}
        onScroll={handleScroll}
        scrollEventThrottle={16}>
        
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#911403" />
            <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
              Loading alerts...
            </Text>
          </View>
        ) : alerts.length > 0 ? (
          alerts.map((alert) => (
            <AlertCard key={alert.id} alert={alert} />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <BellIcon color="#6b7280" size={48} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No notifications
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              You're all caught up! Check back later for updates.
            </Text>
          </View>
        )}
        
        {loadingMore && (
          <View style={styles.loadingMoreContainer}>
            <ActivityIndicator size="small" color="#911403" />
            <Text style={[styles.loadingMoreText, { color: colors.mutedForeground }]}>
              Loading more alerts...
            </Text>
          </View>
        )}
        
        {/* Load More Button */}
        {!loading && !loadingMore && hasMoreData && alerts.length > 0 && (
          <View style={styles.loadMoreContainer}>
            <TouchableOpacity
              style={styles.loadMoreButton}
              onPress={loadMoreAlerts}
              activeOpacity={0.7}
            >
              <Text style={styles.loadMoreButtonText}>Load More Alerts</Text>
            </TouchableOpacity>
          </View>
        )}
        
        {/* Pagination Info */}
        {!loading && alerts.length > 0 && (
          <View style={styles.paginationInfo}>
            <Text style={[styles.paginationText, { color: colors.mutedForeground }]}>
              Showing {alerts.length} of {totalItems.toLocaleString()} total alerts
              {hasMoreData && ` • Page ${currentPage} of ${totalPages.toLocaleString()}`}
            </Text>
          </View>
        )}
        
        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  statsSection: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  totalAlertsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  totalAlertsTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  totalAlertsCount: {
    fontSize: 20,
    fontWeight: '700',
  },
  statsHeader: {
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  headerStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    minWidth: 80,
    justifyContent: 'center',
  },
  statNumber: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  notificationsList: {
    flex: 1,
  },
  notificationsContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  notificationCard: {
    marginBottom: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  priorityIndicator: {
    width: 4,
    height: '100%',
  },
  notificationContent: {
    flex: 1,
    padding: 20,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  notificationIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  notificationInfo: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  notificationTime: {
    fontSize: 12,
  },
  unreadIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  notificationMessage: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 16,
    color: '#6b7280',
  },
  priorityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  bottomSpacing: {
    height: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '500',
  },
  loadingMoreContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingMoreText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  loadMoreContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadMoreButton: {
    backgroundColor: '#911403',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  paginationInfo: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  paginationText: {
    fontSize: 12,
    textAlign: 'center',
  },
  alertDetails: {
    marginTop: 8,
    gap: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  alertDetail: {
    fontSize: 12,
    fontWeight: '500',
  },
  badgeContainer: {
    marginTop: 12,
    alignItems: 'flex-start',
  },
});

export default NotificationsScreen; 