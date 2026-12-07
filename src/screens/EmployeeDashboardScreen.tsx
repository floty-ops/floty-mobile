import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import employeeService, { MyVehicle, MyVehicleResponse } from '../services/employee.service';

interface Props {
  onViewLiveTracking: () => void;
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'active':
      return { color: '#10b981', bgColor: '#d1fae5', text: 'Active' };
    case 'maintenance':
      return { color: '#ef4444', bgColor: '#fee2e2', text: 'Maintenance' };
    case 'idle':
      return { color: '#f59e0b', bgColor: '#fef3c7', text: 'Idle' };
    default:
      return { color: '#6b7280', bgColor: '#f3f4f6', text: 'Inactive' };
  }
};

const EmployeeDashboardScreen: React.FC<Props> = ({ onViewLiveTracking }) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [data, setData] = useState<MyVehicleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const result = await employeeService.getMyVehicle();
      setData(result);
    } catch (e: any) {
      setError(e?.message || 'Unable to load your assigned vehicle. Pull down to try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.mutedForeground }}>Loading your dashboard...</Text>
      </View>
    );
  }

  const vehicle: MyVehicle | null = data?.vehicle || null;
  const badge = vehicle ? getStatusBadge(vehicle.status) : null;

  const details: { label: string; value: string }[] = vehicle
    ? [
        vehicle.type ? { label: 'Type', value: vehicle.type } : null,
        vehicle.fuelType ? { label: 'Fuel Type', value: vehicle.fuelType } : null,
        vehicle.color ? { label: 'Color', value: vehicle.color } : null,
        vehicle.year ? { label: 'Year', value: String(vehicle.year) } : null,
        vehicle.odometerReading != null ? { label: 'Odometer', value: `${vehicle.odometerReading} km` } : null,
      ].filter(Boolean) as { label: string; value: string }[]
    : [];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
    >
      <Text style={[styles.greeting, { color: colors.foreground }]}>Welcome, {user?.name?.split(' ')[0] || 'there'}</Text>
      <Text style={[styles.subtext, { color: colors.mutedForeground }]}>Here is your assigned vehicle</Text>

      {!!error && (
        <View style={styles.error}>
          <Ionicons name="alert-circle" size={20} color="#dc2626" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {vehicle ? (
        <View style={[styles.vehicleCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.vehicleHeader}>
            <View style={styles.vehicleIconBox}>
              <Ionicons name="car" size={26} color="#911403" />
            </View>
            <View style={styles.vehicleHeaderInfo}>
              <Text style={[styles.vehicleName, { color: colors.foreground }]} numberOfLines={1}>
                {vehicle.name || vehicle.makeModel || vehicle.licensePlate}
              </Text>
              <Text style={[styles.vehiclePlate, { color: colors.mutedForeground }]}>{vehicle.licensePlate}</Text>
            </View>
            {badge && (
              <View style={[styles.statusBadge, { backgroundColor: badge.bgColor }]}>
                <Text style={[styles.statusText, { color: badge.color }]}>{badge.text}</Text>
              </View>
            )}
          </View>

          {data?.isEnRoute && (
            <View style={styles.enRouteBadge}>
              <Ionicons name="navigate" size={14} color="#ffffff" />
              <Text style={styles.enRouteText}>En route now</Text>
            </View>
          )}

          {details.length > 0 && (
            <View style={styles.detailsGrid}>
              {details.map(detail => (
                <View key={detail.label} style={styles.detailItem}>
                  <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>{detail.label}</Text>
                  <Text style={[styles.detailValue, { color: colors.foreground }]} numberOfLines={1}>
                    {detail.value}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity style={styles.trackButton} onPress={onViewLiveTracking} activeOpacity={0.85}>
            <Ionicons name="location" size={20} color="#fff" />
            <Text style={styles.trackButtonText}>View Live Tracking</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="car-outline" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No vehicle assigned yet</Text>
          <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
            Your administrator hasn't assigned a vehicle to you. Once assigned, it will show up here with its live location.
          </Text>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 110 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  greeting: { fontSize: 24, fontWeight: '800' },
  subtext: { fontSize: 14, marginTop: 3, marginBottom: 18 },
  error: { flexDirection: 'row', gap: 8, backgroundColor: '#fef2f2', padding: 12, borderRadius: 10, marginBottom: 12 },
  errorText: { color: '#991b1b', flex: 1 },
  vehicleCard: { borderWidth: 1, borderRadius: 16, padding: 18 },
  vehicleHeader: { flexDirection: 'row', alignItems: 'center' },
  vehicleIconBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#91140318',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  vehicleHeaderInfo: { flex: 1 },
  vehicleName: { fontSize: 19, fontWeight: '800' },
  vehiclePlate: { fontSize: 13, marginTop: 2, fontWeight: '600' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, marginLeft: 8 },
  statusText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  enRouteBadge: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#911403',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  enRouteText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  detailsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 18, gap: 14 },
  detailItem: { minWidth: '40%' },
  detailLabel: { fontSize: 12, marginBottom: 3 },
  detailValue: { fontSize: 15, fontWeight: '700', textTransform: 'capitalize' },
  trackButton: {
    marginTop: 20,
    backgroundColor: '#911403',
    borderRadius: 12,
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  trackButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  emptyCard: { borderWidth: 1, borderRadius: 16, padding: 30, alignItems: 'center' },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginTop: 14, marginBottom: 6 },
  emptySubtitle: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
});

export default EmployeeDashboardScreen;
