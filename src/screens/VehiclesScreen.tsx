import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  RefreshControl,
  FlatList,
  Modal,
  Animated,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api.service';
import { vehicleService, Vehicle as ApiVehicle, VehicleFilters as ApiVehicleFilters } from '../services/vehicle.service';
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

// Use the API Vehicle interface instead of local one
type Vehicle = ApiVehicle;

interface VehicleFilters {
  status: string[];
  type: string[];
  fuelType: string[];
  driverAssigned: string[];
}

interface VehiclesScreenProps {
  onVehiclePress?: (vehicleId: number) => void;
}

const VehiclesScreen: React.FC<VehiclesScreenProps> = ({ onVehiclePress }) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [filters, setFilters] = useState<VehicleFilters>({
    status: [],
    type: [],
    fuelType: [],
    driverAssigned: [],
  });

  useEffect(() => {
    loadVehicles();
  }, []);

  // Debounce search query
  useEffect(() => {
    if (searchQuery.trim() !== debouncedSearchQuery.trim()) {
      setSearching(true);
    }
    
    const timeoutId = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setSearching(false);
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [searchQuery, debouncedSearchQuery]);

  // Reload vehicles when debounced search query changes
  useEffect(() => {
    loadVehicles();
  }, [debouncedSearchQuery]);

  const loadVehicles = async () => {
    if (!user?.clientId) {
      setError('No client ID found');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Convert local filters to API format
      const apiFilters: ApiVehicleFilters = {};
      
      if (filters.status.length > 0) {
        apiFilters.status = filters.status.join(',');
      }
      if (filters.type.length > 0) {
        apiFilters.type = filters.type.join(',');
      }
      if (filters.fuelType.length > 0) {
        apiFilters.fuelType = filters.fuelType.join(',');
      }
      if (debouncedSearchQuery.trim()) {
        apiFilters.search = debouncedSearchQuery.trim();
      }

      console.log('Loading vehicles with filters:', apiFilters);
      
      const vehicleData = await vehicleService.getAllVehiclesForClient(
        Number(user.clientId),
        Object.keys(apiFilters).length > 0 ? apiFilters : undefined
      );
      
      console.log('Vehicles loaded:', vehicleData);
      setVehicles(vehicleData);
    } catch (error) {
      console.error('Error loading vehicles:', error);
      setError('Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadVehicles();
    setRefreshing(false);
  };

  const toggleFilter = (filterType: keyof VehicleFilters, value: string) => {
    setFilters(prev => {
      const currentArray = prev[filterType];
      const newArray = currentArray.includes(value)
        ? currentArray.filter(item => item !== value)
        : [...currentArray, value];
      return { ...prev, [filterType]: newArray };
    });
  };

  const clearAllFilters = () => {
    setFilters({
      status: [],
      type: [],
      fuelType: [],
      driverAssigned: [],
    });
  };

  const applyFilters = () => {
    setShowFilterPanel(false);
    loadVehicles(); // Reload vehicles with new filters
  };

  const getActiveFilterCount = () => {
    return filters.status.length + filters.type.length + filters.fuelType.length + filters.driverAssigned.length;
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
        return <Ionicons name="car" size={20} color="#ef4444" />;
      case 'truck':
        return <Ionicons name="car" size={20} color="#6b7280" />;
      case 'van':
        return <Ionicons name="car" size={20} color="#6b7280" />;
      case 'motorcycle':
        return <Ionicons name="bicycle" size={20} color="#6b7280" />;
      case 'bus':
        return <Ionicons name="car" size={20} color="#6b7280" />;
      case 'suv':
        return <Ionicons name="car" size={20} color="#6b7280" />;
      case 'sedan':
        return <Ionicons name="car" size={20} color="#6b7280" />;
      case 'hatchback':
        return <Ionicons name="car" size={20} color="#6b7280" />;
      default:
        return <Ionicons name="car" size={20} color="#6b7280" />;
    }
  };

  // Filter vehicles based on status filter (client-side filtering for immediate UI response)
  const filteredVehicles = vehicles.filter(vehicle => {
    const matchesStatus = statusFilter === 'all' || vehicle.status === statusFilter;
    return matchesStatus;
  });

  const VehicleCard: React.FC<{ vehicle: Vehicle }> = ({ vehicle }) => {
    const statusBadge = getStatusBadge(vehicle.status);
    
    return (
      <TouchableOpacity
        style={[styles.vehicleCard, { backgroundColor: colors.card }]}
        activeOpacity={0.7}
        onPress={() => {
          if (onVehiclePress) {
            onVehiclePress(vehicle.id);
          }
        }}
      >
        <View style={styles.vehicleContent}>
          <View style={styles.vehicleIconContainer}>
            {getTypeIcon(vehicle.type)}
          </View>
          
          <View style={styles.vehicleDetails}>
            <Text style={[styles.vehicleName, { color: colors.foreground }]}>
              {vehicle.licensePlate}
            </Text>
            <Text style={[styles.vehicleModel, { color: colors.mutedForeground }]}>
              {vehicle.makeModel || vehicle.name || vehicle.model} {vehicle.year && `(${vehicle.year})`}
            </Text>
            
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
            
            {(vehicle.driver || vehicle.driverAssigned) && (
              <View style={styles.vehicleInfo}>
                <UserIcon color={colors.mutedForeground} size={12} />
                <Text style={[styles.vehicleInfoText, { color: colors.mutedForeground }]}>
                  {(vehicle.driver || vehicle.driverAssigned)?.name}
                </Text>
              </View>
            )}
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
          <TextInput
            style={[styles.searchTextInput, { color: colors.foreground }]}
            placeholder="Search vehicles..."
            placeholderTextColor={colors.mutedForeground}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searching && (
            <ActivityIndicator size="small" color={colors.primary} style={styles.searchIndicator} />
          )}
        </View>
        <TouchableOpacity
          style={[styles.filterButton, { backgroundColor: colors.primary }]}
          activeOpacity={0.7}
          onPress={() => setShowFilterPanel(true)}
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

      {/* Filter Panel Modal */}
      <Modal
        visible={showFilterPanel}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowFilterPanel(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.filterPanel, { backgroundColor: colors.background }]}>
            {/* Filter Panel Header */}
            <View style={[styles.filterPanelHeader, { backgroundColor: colors.primary }]}>
              <View style={styles.filterPanelTitleRow}>
                <FilterIcon color="#ffffff" size={20} />
                <Text style={styles.filterPanelTitle}>Vehicle Filters</Text>
                {getActiveFilterCount() > 0 && (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{getActiveFilterCount()}</Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowFilterPanel(false)}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Filter Panel Content */}
            <ScrollView style={styles.filterPanelContent} showsVerticalScrollIndicator={false}>
              {/* Status Filter */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: colors.foreground }]}>
                  Status
                </Text>
                <View style={styles.filterOptions}>
                  {['active', 'idle', 'maintenance', 'inactive'].map((status) => (
                    <TouchableOpacity
                      key={status}
                      style={[
                        styles.filterOption,
                        filters.status.includes(status) && { backgroundColor: colors.primary + '20' }
                      ]}
                      onPress={() => toggleFilter('status', status)}
                      activeOpacity={0.7}
                    >
                      <Text style={[
                        styles.filterOptionText,
                        { color: filters.status.includes(status) ? colors.primary : colors.mutedForeground }
                      ]}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Type Filter */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: colors.foreground }]}>
                  Vehicle Type
                </Text>
                <View style={styles.filterOptions}>
                  {[
                    'car', 'truck', 'van', 'suv', 'bus', 'motorcycle'
                  ].map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.filterOption,
                        filters.type.includes(type) && { backgroundColor: colors.primary + '20' }
                      ]}
                      onPress={() => toggleFilter('type', type)}
                      activeOpacity={0.7}
                    >
                      <Text style={[
                        styles.filterOptionText,
                        { color: filters.type.includes(type) ? colors.primary : colors.mutedForeground }
                      ]}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Fuel Type Filter */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: colors.foreground }]}>
                  Fuel Type
                </Text>
                <View style={styles.filterOptions}>
                  {[
                    'gasoline', 'petrol', 'diesel', 'electric', 'hybrid', 'cng'
                  ].map((fuelType) => (
                    <TouchableOpacity
                      key={fuelType}
                      style={[
                        styles.filterOption,
                        filters.fuelType.includes(fuelType) && { backgroundColor: colors.primary + '20' }
                      ]}
                      onPress={() => toggleFilter('fuelType', fuelType)}
                      activeOpacity={0.7}
                    >
                      <Text style={[
                        styles.filterOptionText,
                        { color: filters.fuelType.includes(fuelType) ? colors.primary : colors.mutedForeground }
                      ]}>
                        {fuelType.charAt(0).toUpperCase() + fuelType.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>

            {/* Filter Panel Footer */}
            <View style={[styles.filterPanelFooter, { borderTopColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.clearButton, { borderColor: colors.border }]}
                onPress={clearAllFilters}
                activeOpacity={0.7}
              >
                <Text style={[styles.clearButtonText, { color: colors.mutedForeground }]}>
                  Clear All
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.applyButton, { backgroundColor: colors.primary }]}
                onPress={applyFilters}
                activeOpacity={0.7}
              >
                <Text style={styles.applyButtonText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  searchTextInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    paddingVertical: 4,
  },
  searchIndicator: {
    marginLeft: 8,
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
  // Filter Panel Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  filterPanel: {
    height: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  filterPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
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
  filterBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: 'center',
  },
  filterBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  filterPanelContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  filterOptionText: {
    fontSize: 14,
    fontWeight: '500',
  },
  filterPanelFooter: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    gap: 12,
  },
  clearButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});

export default VehiclesScreen; 