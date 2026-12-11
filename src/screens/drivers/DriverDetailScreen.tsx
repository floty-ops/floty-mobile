import React, {useEffect, useState} from 'react';
import {Linking, RefreshControl, ScrollView, StyleSheet, Text, View} from 'react-native';
import {
  Avatar,
  Button,
  Card,
  ChipGroup,
  EmptyState,
  ErrorState,
  InfoRow,
  LoadingView,
  Pill,
  SectionTitle,
  SegmentedControl,
  StatStrip,
  StatTile,
  spacing,
  useUi,
} from '../../components/ui';
import {useResource} from '../../hooks/useData';
import driversService, {
  DriverAnalytics,
  DriverPerformance,
  DriverTrip,
  DriverViolations,
  TimePeriod,
} from '../../services/drivers.service';
import {usePermissions} from '../../contexts/AccessContext';
import {useNavigation} from '../../navigation/NavigationContext';
import {formatDate, formatDateTime, formatNumber, titleCase} from '../../utils/format';
import {driverAccountTone, driverDuty, driverDutyTone, licenseFlagLabel, licenseState} from './driverMeta';

const PERIODS: {value: TimePeriod; label: string}[] = [
  {value: 'today', label: 'Today'},
  {value: 'week', label: 'Week'},
  {value: 'month', label: 'Month'},
  {value: 'sixMonths', label: '6 mo'},
  {value: 'year', label: 'Year'},
];

type Tab = 'overview' | 'performance' | 'violations' | 'trips' | 'analytics';

const percent = (value?: number | null) => (value === undefined || value === null || !Number.isFinite(Number(value)) ? '—' : `${Math.round(Number(value))}%`);

function formatMinutes(minutes?: number) {
  const total = Number(minutes);
  if (!Number.isFinite(total) || total <= 0) return '—';
  const h = Math.floor(total / 60);
  const m = Math.round(total % 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

interface PeriodData {
  performance: DriverPerformance | null;
  violations: DriverViolations | null;
  trips: DriverTrip[];
  tripsTotal: number;
  analytics: DriverAnalytics | null;
}

/** Mirrors floty-frontend-new/app/drivers/[id]/page.tsx. */
const DriverDetailScreen: React.FC<{id: number}> = ({id}) => {
  const ui = useUi();
  const nav = useNavigation();
  const {allows} = usePermissions();
  const canSeeAnalytics = allows('driver:analytics:view');
  const [period, setPeriod] = useState<TimePeriod>('month');
  const [tab, setTab] = useState<Tab>('overview');

  const driver = useResource(() => driversService.getDriver(id), [id]);
  const [data, setData] = useState<PeriodData | null>(null);
  const [periodLoading, setPeriodLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setPeriodLoading(true);
    Promise.all([
      driversService.getPerformance(id, period).catch(() => null),
      driversService.getViolations(id, period).catch(() => null),
      driversService.getTrips(id, period).catch(() => ({trips: [], total: 0})),
      canSeeAnalytics ? driversService.getAnalytics(id, period).catch(() => null) : Promise.resolve(null),
    ]).then(([performance, violations, trips, analytics]) => {
      if (cancelled) return;
      setData({performance, violations, trips: trips.trips, tripsTotal: trips.total, analytics});
      setPeriodLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [id, period, canSeeAnalytics]);

  if (driver.loading && !driver.data) return <LoadingView message="Loading driver…" />;
  if (!driver.data) {
    if (driver.error && !/not found/i.test(driver.error)) return <ErrorState message={driver.error} onRetry={driver.reload} />;
    return (
      <EmptyState
        icon="person-outline"
        title="Driver not found"
        description="They may have been removed, or you may not have access."
        action={<Button title="Back to drivers" variant="outline" size="sm" onPress={nav.goBack} />}
      />
    );
  }

  const d = driver.data;
  const account = driverAccountTone(d.status);
  const vehicle = d.assignedVehicle || d.currentVehicle;
  const duty = driverDuty({status: d.status, driverStatus: d.driverStatus, hasVehicle: !!vehicle});
  const license = licenseState(d.licenseExpiry);
  const flag = licenseFlagLabel(license);
  const perf = data?.performance;
  const violations = data?.violations;
  const analytics = data?.analytics;
  const safety = analytics?.profile?.score ?? perf?.safetyScore;

  const tabs: {value: Tab; label: string}[] = [
    {value: 'overview', label: 'Overview'},
    {value: 'performance', label: 'Performance'},
    {value: 'violations', label: 'Violations'},
    {value: 'trips', label: 'Trips'},
    ...(canSeeAnalytics ? [{value: 'analytics' as Tab, label: 'Analytics'}] : []),
  ];

  return (
    <ScrollView
      style={{backgroundColor: ui.colors.background}}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={driver.refreshing} onRefresh={driver.refresh} tintColor={ui.primary} colors={[ui.primary]} />}>
      <Card>
        <View style={styles.profile}>
          <Avatar name={d.name} uri={d.photo} size={60} />
          <View style={{flex: 1}}>
            <Text style={[styles.name, {color: ui.text}]}>{d.name}</Text>
            <View style={styles.pills}>
              <Pill label={account.label} tone={account.tone} dot />
              {duty && <Pill label={driverDutyTone(duty).label} tone={driverDutyTone(duty).tone} dot />}
              {d.isOnline !== undefined && <Pill label={d.isOnline ? 'Online' : 'Offline'} tone={d.isOnline ? 'success' : 'neutral'} />}
            </View>
          </View>
        </View>
        <View style={styles.contactRow}>
          {!!d.phone && <Button title="Call" icon="call-outline" variant="outline" size="sm" style={{flex: 1}} onPress={() => Linking.openURL(`tel:${d.phone}`)} />}
          {!!d.email && <Button title="Email" icon="mail-outline" variant="outline" size="sm" style={{flex: 1}} onPress={() => Linking.openURL(`mailto:${d.email}`)} />}
        </View>
      </Card>

      <SegmentedControl value={period} onChange={setPeriod} options={PERIODS} />
      <View style={{height: spacing.md}} />
      <StatStrip>
        <StatTile label="Trips" value={periodLoading ? '…' : perf?.totalTrips ?? 0} icon="git-branch-outline" sub="In this period" />
        <StatTile label="Distance" value={periodLoading ? '…' : `${formatNumber(perf?.totalDistance ?? 0, 1)} km`} icon="speedometer-outline" sub="In this period" />
        <StatTile
          label="Safety score"
          value={periodLoading ? '…' : percent(safety)}
          icon="shield-checkmark-outline"
          tone="success"
          sub={analytics?.comparisons?.avgDriverScore != null ? `Fleet average ${percent(analytics.comparisons.avgDriverScore)}` : 'Out of 100'}
        />
        <StatTile
          label="Violations"
          value={periodLoading ? '…' : violations?.totalViolations ?? 0}
          icon="warning-outline"
          tone={(violations?.totalViolations || 0) > 0 ? 'warning' : 'neutral'}
          sub={(violations?.totalViolations || 0) > 0 ? 'See the Violations tab' : 'Clean record'}
          onPress={() => setTab('violations')}
        />
      </StatStrip>

      <ChipGroup value={tab} onChange={setTab} options={tabs} />

      {tab === 'overview' && (
        <>
          <SectionTitle title="Current assignment" subtitle="What the driver is working on now." />
          <Card>
            <InfoRow
              label="Vehicle"
              value={vehicle ? `${(vehicle as any).vehicleName || vehicle.name || 'Vehicle'} · ${vehicle.licensePlate || '-'}` : 'Not assigned'}
            />
            <InfoRow label="Shift" value={d.assignments?.currentShift || 'Not assigned'} />
            <InfoRow label="Route" value={d.assignments?.route || 'No route'} />
            <InfoRow label="Supervisor" value={d.assignments?.supervisor} last />
          </Card>
          {vehicle?.id && allows('vehicle:view') && (
            <Button title="Open vehicle" icon="car-outline" variant="outline" onPress={() => nav.navigate('vehicle-detail', {vehicleId: vehicle.id})} />
          )}
          <SectionTitle title="License and employment" />
          <Card>
            <InfoRow label="License number" value={d.licenseNumber} />
            <InfoRow
              label="License expiry"
              value={
                <View style={{alignItems: 'flex-end', gap: 4}}>
                  <Text style={{color: ui.text, fontWeight: '600'}}>{formatDate(d.licenseExpiry)}</Text>
                  {flag && <Pill label={flag} tone={license.kind === 'expired' ? 'danger' : 'warning'} />}
                </View>
              }
            />
            <InfoRow label="License class" value={d.personalInfo?.licenseClass} />
            <InfoRow label="Hired" value={formatDate(d.hireDate)} />
            <InfoRow label="Background check" value={d.personalInfo?.backgroundCheck?.status ? titleCase(d.personalInfo.backgroundCheck.status) : undefined} />
            <InfoRow label="Address" value={d.address || d.personalInfo?.address} last />
          </Card>
        </>
      )}

      {tab === 'performance' && (
        <>
          <SectionTitle title="Performance metrics" subtitle="Scores for the selected period." />
          <Card>
            <InfoRow label="Safety score" value={percent(perf?.safetyScore)} />
            <InfoRow label="Speed compliance" value={percent(perf?.complianceScore)} />
            <InfoRow label="Average speed" value={perf ? `${formatNumber(perf.averageSpeed, 1)} km/h` : undefined} />
            <InfoRow label="Max speed" value={perf ? `${formatNumber(perf.maxSpeed, 0)} km/h` : undefined} />
            <InfoRow label="Driving time" value={perf ? `${formatNumber(perf.drivingTime, 1)} h` : undefined} />
            <InfoRow label="Idle time" value={perf ? `${formatNumber(perf.idleTime, 1)} h` : undefined} last />
          </Card>
          {!!analytics?.performance && (
            <Card>
              <Metric label="Safe driving" value={analytics.performance.safeDriving} />
              <Metric label="Fuel efficiency" value={analytics.performance.fuelEfficiency} />
              <Metric label="On-time" value={analytics.performance.onTimePerformance} />
              <Metric label="Speed compliance" value={analytics.performance.speedCompliance} />
            </Card>
          )}
        </>
      )}

      {tab === 'violations' && (
        <>
          <StatStrip>
            <StatTile label="Speeding" value={violations?.speedViolations ?? 0} icon="speedometer-outline" width={130} />
            <StatTile label="Harsh braking" value={violations?.harshBraking ?? 0} icon="warning-outline" width={130} />
            <StatTile label="Rapid accel." value={violations?.rapidAcceleration ?? 0} icon="trending-up-outline" width={130} />
            <StatTile label="Idling" value={violations?.idleViolations ?? 0} icon="pause-circle-outline" width={130} />
          </StatStrip>
          <SectionTitle title="Violation events" subtitle="Every safety event recorded in this period." />
          {!violations?.details.length ? (
            <EmptyState icon="shield-checkmark-outline" tone="success" title="No violations" description="No safety events in this period." />
          ) : (
            violations.details.map((event, index) => (
              <Card key={`${event.time}-${index}`}>
                <View style={styles.between}>
                  <Text style={{color: ui.text, fontWeight: '700'}}>{titleCase(event.type)}</Text>
                  <Pill label={titleCase(event.severity || 'low')} tone={event.severity === 'high' ? 'danger' : event.severity === 'medium' ? 'warning' : 'neutral'} />
                </View>
                <Text style={[styles.small, {color: ui.muted}]}>{formatDateTime(event.time)} · {event.value}</Text>
                {!!event.location && <Text style={[styles.small, {color: ui.muted}]} numberOfLines={2}>{event.location}</Text>}
              </Card>
            ))
          )}
        </>
      )}

      {tab === 'trips' && (
        <>
          <SectionTitle title="Trips" subtitle={`${data?.tripsTotal ?? 0} trips in the selected period.`} />
          {!data?.trips.length ? (
            <EmptyState icon="map-outline" title="No trips" description="No trips were driven in this period." />
          ) : (
            data.trips.map(trip => (
              <Card key={trip.id}>
                <View style={styles.between}>
                  <Text style={{color: ui.text, fontWeight: '700'}}>{formatDate(trip.startTime)}</Text>
                  {!!trip.deliveryStatus && <Pill label={titleCase(trip.deliveryStatus)} tone={trip.deliveryStatus === 'completed' ? 'success' : 'warning'} />}
                </View>
                <Text style={[styles.small, {color: ui.text}]} numberOfLines={2}>
                  {trip.startLocation || '—'} → {trip.endLocation || '—'}
                </Text>
                <Text style={[styles.small, {color: ui.muted}]}>
                  {trip.distance ?? 0} km · {formatMinutes(trip.duration)}{trip.vehicleName ? ` · ${trip.vehicleName}` : ''}
                </Text>
              </Card>
            ))
          )}
        </>
      )}

      {tab === 'analytics' && canSeeAnalytics && (
        <>
          <StatStrip>
            <StatTile label="Rank" value={analytics?.profile?.rank ? `#${analytics.profile.rank}` : '—'} icon="trophy-outline" sub={analytics?.profile?.totalDrivers ? `Out of ${analytics.profile.totalDrivers} drivers` : undefined} />
            <StatTile label="Rating" value={analytics?.profile?.rating != null ? Number(analytics.profile.rating).toFixed(1) : '—'} icon="star-outline" sub="Out of 5" />
            <StatTile label="Safety score" value={percent(safety)} icon="shield-outline" sub={`Fleet average ${percent(analytics?.comparisons?.avgDriverScore)}`} />
            <StatTile label="Best in fleet" value={percent(analytics?.comparisons?.topDriverScore)} icon="ribbon-outline" sub="Top driver's score" />
          </StatStrip>
          {!!analytics?.achievements?.length && (
            <>
              <SectionTitle title="Achievements" />
              {analytics.achievements.map(item => (
                <Card key={item.id}>
                  <Text style={{color: ui.text, fontWeight: '700'}}>{item.title}</Text>
                  <Text style={[styles.small, {color: ui.muted}]}>{item.description}</Text>
                </Card>
              ))}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
};

function Metric({label, value}: {label: string; value?: number}) {
  const ui = useUi();
  const pct = Number.isFinite(Number(value)) ? Math.max(0, Math.min(100, Number(value))) : null;
  return (
    <View style={{marginBottom: spacing.md}}>
      <View style={styles.between}>
        <Text style={{color: ui.text, fontSize: 13}}>{label}</Text>
        <Text style={{color: ui.text, fontWeight: '700', fontSize: 13}}>{pct === null ? '—' : `${Math.round(pct)}%`}</Text>
      </View>
      <View style={[styles.bar, {backgroundColor: ui.subtle}]}>
        <View style={[styles.barFill, {width: `${pct ?? 0}%`, backgroundColor: ui.primary}]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {padding: spacing.lg, paddingBottom: 32},
  profile: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  name: {fontSize: 20, fontWeight: '800'},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6},
  contactRow: {flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md},
  between: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm},
  small: {fontSize: 12, marginTop: 4},
  bar: {height: 6, borderRadius: 3, marginTop: 6, overflow: 'hidden'},
  barFill: {height: 6, borderRadius: 3},
});

export default DriverDetailScreen;
