// Mobile port of floty-frontend-new/app/dashboard/page.tsx (client dashboard): greeting, the
// fleet band, then the operations overview for users with dashboard:view. Same data calls,
// permission checks, feature flags and plan limits as the web page.
import React, {useCallback, useEffect, useState} from 'react';
import {RefreshControl, ScrollView, StyleSheet, Text, View} from 'react-native';
import {TAB_BAR_CLEARANCE, spacing, useToast, useUi} from '../../components/ui';
import {useAuth} from '../../contexts/AuthContext';
import {useClient} from '../../contexts/ClientContext';
import {Allow, usePermissions} from '../../contexts/AccessContext';
import driversService, {FleetDriver} from '../../services/drivers.service';
import {fleetService, Geofence} from '../../services/fleet.service';
import {FleetBand, FleetBandSkeleton, FleetBandStats} from './FleetBand';
import {OperationsOverview} from './OperationsOverview';
import {Skeleton} from './kit';

const SEES_SOMETHING = ['vehicle:view', 'driver:view', 'geofence:view', 'alert:view', 'job:view', 'vehicle:live_tracking:view', 'analytics:view', 'dashboard:view'];

const EMPTY_STATS: FleetBandStats = {totalVehicles: 0, activeVehicles: 0, totalDrivers: 0, activeDrivers: 0, totalGeofences: 0};

export default function DashboardScreen() {
  const ui = useUi();
  const toast = useToast();
  const {user} = useAuth();
  const {client, isFeatureEnabled} = useClient();
  const {access, allows, isLoading: isAccessLoading} = usePermissions();
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [stats, setStats] = useState<FleetBandStats>(EMPTY_STATS);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const clientId = user?.clientId ? Number(user.clientId) : client?.id ? Number(client.id) : undefined;
  const accessReady = !(isAccessLoading && !access);
  const canSeeAnything = SEES_SOMETHING.some(allows);

  const loadDashboardData = useCallback(
    async (quiet = false) => {
      if (!quiet) setIsLoading(true);
      try {
        const empty = {data: [], total: 0};
        const [vehiclesData, driversData, driverStats, geofencesData] = await Promise.all([
          allows('vehicle:view') ? fleetService.listVehicles({page: 1, limit: 1000}).catch(() => empty) : Promise.resolve(empty),
          allows('driver:view') ? driversService.listDrivers({page: 1, limit: 5}).catch(() => null) : Promise.resolve(null),
          allows('driver:view') ? driversService.getStats(clientId).catch(() => null) : Promise.resolve(null),
          allows('geofence:view') ? fleetService.listGeofences({page: 1, limit: 1000}).catch(() => empty) : Promise.resolve(empty),
        ]);
        const vehicleRows = vehiclesData.data || [];
        const driverRows: FleetDriver[] = driversData?.drivers || [];
        setVehicles(vehicleRows);
        setGeofences(geofencesData.data || []);
        setStats({
          totalVehicles: vehiclesData.total || vehicleRows.length,
          activeVehicles: vehicleRows.filter((vehicle: any) => vehicle.status === 'active').length,
          totalDrivers: driverStats?.totalDrivers ?? driversData?.total ?? driverRows.length,
          activeDrivers: driverStats?.activeDrivers ?? driverRows.filter(driver => driver.status === 'active').length,
          totalGeofences: geofencesData.total ?? geofencesData.data?.length ?? 0,
        });
        if (driversData === null && driverStats === null && allows('driver:view')) toast.error('Failed to load driver data');
      } catch {
        toast.error('Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    },
    // toast is stable for the provider's lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allows, clientId],
  );

  useEffect(() => {
    if (!user || !accessReady) return;
    loadDashboardData();
  }, [user?.id, user?.clientId, accessReady, loadDashboardData]); // eslint-disable-line react-hooks/exhaustive-deps

  const onRefresh = async () => {
    setRefreshing(true);
    setRefreshKey(key => key + 1);
    await loadDashboardData(true);
    setRefreshing(false);
  };

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.trim().split(/\s+/)[0];
  const scopeGroups = access?.scoped && access.groups.length > 0 ? access.groups.map(group => group.name).join(', ') : null;
  const scopeLine = [client?.name, scopeGroups].filter(Boolean).join(' · ');
  const showLimits = !!client && !access?.scoped;
  const remainingFor = (limit: number | undefined, count: number) => (showLimits && limit ? Math.max(0, limit - count) : null);
  const remaining = {
    vehicles: remainingFor(client?.limits?.maxVehicles, stats.totalVehicles),
    drivers: remainingFor(client?.limits?.maxDrivers, stats.totalDrivers),
    geofences: remainingFor(client?.limits?.maxGeofences, stats.totalGeofences),
  };

  return (
    <ScrollView
      style={{backgroundColor: ui.background}}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ui.primary} colors={[ui.primary]} />}>
      <View style={styles.header}>
        <Text style={[styles.date, {color: ui.muted}]}>
          {now.toLocaleDateString(undefined, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'})}
        </Text>
        <Text style={[styles.greeting, {color: ui.text}]} accessibilityRole="header">
          {greeting}
          {firstName ? `, ${firstName}` : ''}
        </Text>
        {!!scopeLine && <Text style={[styles.scope, {color: ui.muted}]}>{scopeLine}</Text>}
      </View>

      {!accessReady ? (
        <View accessibilityLabel="Loading the dashboard">
          <Skeleton width={160} height={12} style={{marginBottom: spacing.lg}} />
          <FleetBandSkeleton />
        </View>
      ) : (
        <>
          {!canSeeAnything && (
            <View style={[styles.nothing, {borderColor: ui.hairline}]}>
              <Text style={[styles.nothingText, {color: ui.muted}]}>
                There is nothing to show here yet. Your role can open the dashboard but does not include any of the information shown on it. Ask the
                administrator of your organization to update your access.
              </Text>
            </View>
          )}

          {isLoading ? (
            <FleetBandSkeleton />
          ) : (
            <FleetBand
              stats={stats}
              vehicles={vehicles}
              geofences={geofences}
              clientId={clientId}
              showGeofences={isFeatureEnabled('geofencing')}
              showShifts={isFeatureEnabled('attendance_management')}
              showLive={isFeatureEnabled('live_tracking')}
              remaining={remaining}
              refreshKey={refreshKey}
            />
          )}

          <Allow permission="dashboard:view">
            <OperationsOverview refreshKey={refreshKey} />
          </Allow>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {padding: spacing.lg, paddingBottom: TAB_BAR_CLEARANCE},
  header: {marginBottom: spacing.lg},
  date: {fontSize: 13},
  greeting: {fontSize: 26, fontWeight: '700', letterSpacing: -0.6, marginTop: 4},
  scope: {fontSize: 13, fontWeight: '500', marginTop: 6},
  nothing: {borderWidth: 1, borderStyle: 'dashed', borderRadius: 16, paddingHorizontal: spacing.xl, paddingVertical: 40, marginBottom: spacing.lg},
  nothingText: {fontSize: 14, lineHeight: 20, textAlign: 'center'},
});
