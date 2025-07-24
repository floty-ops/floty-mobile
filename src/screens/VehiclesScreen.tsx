import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  RefreshControl,
  FlatList,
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

const SearchIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="search" size={size} color={color} />
);

const FilterIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="filter" size={size} color={color} />
);

const UserIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="person" size={size} color={color} />
);

const CheckCircleIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="checkmark-circle" size={size} color={color} />
);

const AlertTriangleIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="warning" size={size} color={color} />
);

const TimeIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <Ionicons name="time" size={size} color={color} />
);

interface Vehicle {
  id: number;
  name: string;
  licensePlate: string;
  makeModel?: string;
  type?: string;
  status: string;
  fuelType?: string;
  year?: number;
  color?: string;
  clientId: number;
  driver?: {
    id: number;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

const VehiclesScreen: React.FC = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    loadVehicles();
  }, []);

  const loadVehicles = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const clientId = Number(user?.clientId) || 3;
      
      const response = await apiService.get('/vehicles', { 
        clientId,
        limit: 1000 
      });
      
      const vehiclesData = response.data?.data || response.data || [];
      setVehicles(vehiclesData);
    } catch (err: any) {
      console.error('Error loading vehicles:', err);
      setError(err.message || 'Failed to load vehicles');
      Alert.alert('Error', 'Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadVehicles();
    setRefreshing(false);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return { color: '#10b981', bgColor: '#d1fae5', text: 'Active' };
      case 'maintenance':
        return { color: '#ef4444', bgColor: '#fee2e2', text: 'Maintenance' };
      case 'inactive':
        return { color: '#6b7280', bgColor: '#f3f4f6', text: 'Inactive' };
      case 'idle':
        return { color: '#f59e0b', bgColor: '#fef3c7', text: 'Idle' };
      default:
        return { color: '#6b7280', bgColor: '#f3f4f6', text: status };
    }
  };

  const getTypeIcon = (type?: string) => {
    switch (type?.toLowerCase()) {
      case 'car':
        return '🚗';
      case 'truck':
        return '🚛';
      case 'van':
        return '🚐';
      case 'motorcycle':
        return '🏍️';
      case 'bus':
        return '🚌';
      case 'suv':
        return '🚙';
      case 'pickup':
        return '🛻';
      default:
        return '🚗';
    }
  };

  const filteredVehicles = vehicles.filter(vehicle => {
    const matchesSearch = searchQuery === '' || 
      vehicle.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vehicle.licensePlate?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vehicle.makeModel?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || vehicle.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const VehicleCard: React.FC<{ vehicle: Vehicle }> = ({ vehicle }) => {
    const statusBadge = getStatusBadge(vehicle.status);
    
    return (
      <TouchableOpacity
        style={[styles.vehicleCard, { backgroundColor: colors.card }]}
        activeOpacity={0.7}
      >
        <View style={styles.vehicleContent}>
          <View style={styles.vehicleIconContainer}>
            <Text style={styles.vehicleTypeIcon}>
              {getTypeIcon(vehicle.type)}
            </Text>
          </View>
          
          <View style={styles.vehicleDetails}>
            <Text style={[styles.vehicleName, { color: colors.foreground }]}>
              {vehicle.licensePlate}
            </Text>
            {vehicle.makeModel && (
              <Text style={[styles.vehicleModel, { color: colors.mutedForeground }]}>
                {vehicle.makeModel} {vehicle.year && `(${vehicle.year})`}
              </Text>
            )}
            
            <View style={styles.vehicleInfo}>
              {vehicle.fuelType && (
                <Text style={[styles.vehicleInfoText, { color: colors.mutedForeground }]}>
                  Fuel Type {vehicle.fuelType}
                </Text>
              )}
              {vehicle.color && (
                <Text style={[styles.vehicleInfoText, { color: colors.mutedForeground }]}>
                  Color {vehicle.color}
                </Text>
              )}
            </View>
          </View>
          
          <View style={[styles.statusBadge, { backgroundColor: statusBadge.bgColor }]}>
            <Text style={[styles.statusText, { color: statusBadge.color }]}>
              {statusBadge.text}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#911403" />
        <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
          Loading vehicles...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Title Section */}
      {/* <View style={styles.titleSection}>
        <Text style={[styles.title, { color: colors.foreground }]}>
          Vehicles
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {filteredVehicles.length} of {vehicles.length} vehicles
        </Text>
      </View> */}

      {/* Search and Filter Bar */}
      <View style={[styles.searchBar, { backgroundColor: colors.card }]}>
        <View style={styles.searchInput}>
          <SearchIcon color={colors.mutedForeground} size={20} />
          <Text style={[styles.searchPlaceholder, { color: colors.mutedForeground }]}>
            Search vehicles...
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.filterButton, { backgroundColor: colors.primary }]}
          activeOpacity={0.7}
        >
          <FilterIcon color="#ffffff" size={16} />
        </TouchableOpacity>
      </View>

      {/* Status Filter */}
      <View style={styles.statusFilterContainer}>
        <FlatList
          data={['all', 'active', 'idle', 'maintenance', 'inactive']}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statusFilterContent}
          keyExtractor={(item) => item}
          renderItem={({ item: status }) => (
            <TouchableOpacity
              style={[
                styles.statusFilterButton,
                statusFilter === status && { 
                  backgroundColor: '#911403',
                  borderColor: '#911403'
                }
              ]}
              onPress={() => setStatusFilter(status)}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.statusFilterText,
                { 
                  color: statusFilter === status ? '#ffffff' : '#1e293b',
                  fontWeight: statusFilter === status ? '600' : '500'
                }
              ]}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Vehicles List */}
      <ScrollView
        style={styles.vehiclesList}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#911403']}
            tintColor="#911403"
          />
        }
        contentContainerStyle={styles.vehiclesContent}
      >
        {error ? (
          <View style={styles.errorContainer}>
            <AlertTriangleIcon color="#ef4444" size={48} />
            <Text style={[styles.errorTitle, { color: colors.foreground }]}>
              Error Loading Vehicles
            </Text>
            <Text style={[styles.errorMessage, { color: colors.mutedForeground }]}>
              {error}
            </Text>
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: colors.primary }]}
              onPress={loadVehicles}
              activeOpacity={0.7}
            >
              <Text style={styles.retryButtonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : filteredVehicles.length > 0 ? (
          filteredVehicles.map((vehicle) => (
            <VehicleCard key={vehicle.id} vehicle={vehicle} />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <CarIcon color="#6b7280" size={48} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No vehicles found
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              {searchQuery || statusFilter !== 'all' 
                ? 'Try adjusting your search or filters'
                : 'No vehicles have been added yet'
              }
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  titleSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
    color: '#1e293b',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchPlaceholder: {
    marginLeft: 10,
    fontSize: 16,
    color: '#94a3b8',
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
    backgroundColor: '#911403',
  },
  statusFilterContainer: {
    marginBottom: 8,
    maxHeight: 40,
  },
  statusFilterContent: {
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  statusFilterButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    marginRight: 6,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statusFilterText: {
    fontSize: 13,
    fontWeight: '500',
  },
  vehiclesList: {
    flex: 1,
  },
  vehiclesContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  vehicleCard: {
    marginBottom: 6,
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  vehicleContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  vehicleIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  vehicleTypeIcon: {
    fontSize: 24,
  },
  vehicleDetails: {
    flex: 1,
    paddingTop: 2,
  },
  vehicleName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
    color: '#1e293b',
  },
  vehicleModel: {
    fontSize: 14,
    marginBottom: 8,
    color: '#64748b',
    fontWeight: '500',
  },
  vehicleInfo: {
    gap: 4,
  },
  vehicleInfoText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 60,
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
  },
});

export default VehiclesScreen; 