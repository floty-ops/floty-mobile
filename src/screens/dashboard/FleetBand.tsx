// Mobile port of floty-frontend-new/components/dashboard/fleet-band.tsx: the fleet summary at
// the top of the dashboard. Same segments, permissions, feature flags, figures and lists; the
// web's side-panel tables become bottom sheets, and "open page" only shows for modules the
// mobile app has.
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Animated, Easing, Pressable, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {CHART, spacing, tabular, useUi} from '../../components/ui';
import {usePermissions} from '../../contexts/AccessContext';
import {useNavigation} from '../../navigation/NavigationContext';
import {canOpenRoute} from '../../navigation/menu';
import type {RouteName} from '../../navigation/types';
import {useLiveTracking} from '../../hooks/useLiveTracking';
import driversService, {FleetDriver} from '../../services/drivers.service';
import {fleetService, Geofence, RouteSummary, Shift, Vendor} from '../../services/fleet.service';
import {errorMessage} from '../../services/api.service';
import {CellGrid, CountUp, Panel, Skeleton, number} from './kit';
import {DataSheet, SheetFacts, SheetRow} from './DataSheet';
import {StatusDot, clock, plural, shiftNow} from './dashboardMeta';

type SheetKind = 'vehicles' | 'drivers' | 'groups' | 'geofences' | 'routes' | 'shifts' | 'live';

export interface FleetBandStats {
  totalVehicles: number;
  activeVehicles: number;
  totalDrivers: number;
  activeDrivers: number;
  totalGeofences: number;
}

interface FleetBandProps {
  stats: FleetBandStats;
  vehicles: any[];
  geofences: Geofence[];
  clientId?: number;
  showGeofences: boolean;
  showLive: boolean;
  showShifts: boolean;
  remaining: {vehicles?: number | null; drivers?: number | null; geofences?: number | null};
  /** Bumped by pull-to-refresh so the lists reload. */
  refreshKey: number;
}

const LOAD_ERROR = 'The server did not answer. Check your connection, then try again.';

function useLazyList<T>(load: () => Promise<T[]>) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const fetchRows = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await load());
      setLoaded(true);
    } catch (caught) {
      setError(errorMessage(caught, LOAD_ERROR));
    } finally {
      setLoading(false);
    }
  }, [load]);
  return {rows, loading, error, loaded, fetchRows};
}

/** The mobile route for a web page, when this user may open it here. */
function useOpen() {
  const {allows} = usePermissions();
  const nav = useNavigation();
  return (route?: RouteName) => (route && canOpenRoute(route, allows) ? () => nav.navigate(route as any) : undefined);
}

function Segment({
  icon,
  label,
  onOpen,
  onList,
  value,
  footer,
  aside,
}: {
  icon: string;
  label: string;
  onOpen?: () => void;
  onList?: () => void;
  value: React.ReactNode;
  footer?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  const ui = useUi();
  const body = (
    <View style={styles.segment}>
      <View style={styles.segmentHead}>
        <Ionicons name={icon} size={14} color={ui.muted} />
        <Text style={[styles.segmentLabel, {color: ui.muted}]} numberOfLines={1}>
          {label}
        </Text>
        {onOpen && (
          <Pressable
            onPress={onOpen}
            hitSlop={10}
            accessibilityRole="link"
            accessibilityLabel={`Open ${label.toLowerCase()}`}
            style={({pressed}) => [styles.openButton, pressed && {backgroundColor: ui.subtle}]}>
            <Ionicons name="arrow-forward" size={14} color={ui.muted} style={{transform: [{rotate: '-45deg'}]}} />
          </Pressable>
        )}
      </View>
      <View style={styles.segmentValue}>
        {value}
        {aside}
      </View>
      {!!footer && <View style={styles.segmentFooter}>{typeof footer === 'string' ? <Text style={[styles.footerText, tabular, {color: ui.muted}]}>{footer}</Text> : footer}</View>}
    </View>
  );
  if (!onList) return body;
  return (
    <Pressable
      onPress={onList}
      accessibilityRole="button"
      accessibilityLabel={`${label}. View the list`}
      android_ripple={{color: `${ui.primary}12`}}
      style={({pressed}) => [pressed && {backgroundColor: ui.subtle}]}>
      {body}
    </Pressable>
  );
}

function Count({value, ready = true}: {value: number; ready?: boolean}) {
  const ui = useUi();
  if (!ready) return <Text style={[styles.count, {color: ui.muted}]}>—</Text>;
  return <CountUp value={value} style={[styles.count, {color: ui.text}]} />;
}

function Caption({children}: {children: React.ReactNode}) {
  const ui = useUi();
  return <Text style={[styles.caption, {color: ui.muted}]}>{children}</Text>;
}

const LIVE_LABEL: Record<string, string> = {active: 'Moving', idle: 'Idle', inactive: 'Offline'};

function LiveBadge({connected}: {connected: boolean}) {
  const ui = useUi();
  const pulse = React.useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!connected) return;
    const loop = Animated.loop(Animated.timing(pulse, {toValue: 1, duration: 1400, easing: Easing.out(Easing.ease), useNativeDriver: true}));
    loop.start();
    return () => loop.stop();
  }, [connected, pulse]);
  const tone = ui.tone(connected ? 'success' : 'neutral');
  return (
    <View
      style={[styles.liveBadge, {backgroundColor: connected ? tone.bg : ui.subtle}]}
      accessibilityLabel={connected ? 'Receiving positions as they arrive' : 'Connection dropped. Positions refresh every minute until it is back.'}>
      <View style={styles.liveDotWrap}>
        {connected && (
          <Animated.View
            style={[
              styles.liveDot,
              styles.livePing,
              {backgroundColor: CHART.emerald, opacity: pulse.interpolate({inputRange: [0, 1], outputRange: [0.6, 0]}), transform: [{scale: pulse.interpolate({inputRange: [0, 1], outputRange: [1, 2.6]})}]},
            ]}
          />
        )}
        <View style={[styles.liveDot, {backgroundColor: connected ? CHART.emerald : CHART.zinc}]} />
      </View>
      <Text style={[styles.liveText, {color: connected ? tone.fg : ui.muted}]}>{connected ? 'Live' : 'Reconnecting'}</Text>
    </View>
  );
}

function LiveSegment({onList, onOpen}: {onList: () => void; onOpen?: () => void}) {
  const ui = useUi();
  const {loading, socketConnected, getActiveVehicles, getIdleVehicles, getInactiveVehicles} = useLiveTracking({autoRefresh: true, refreshInterval: 60000});
  const moving = getActiveVehicles().length;
  const idle = getIdleVehicles().length;
  const offline = getInactiveVehicles().length;
  const parts = [
    {label: 'Moving', value: moving, color: CHART.emerald},
    {label: 'Idle', value: idle, color: CHART.amber},
    {label: 'Offline', value: offline, color: ui.neutralBar},
  ];
  const total = moving + idle + offline;
  return (
    <Segment
      icon="radio-outline"
      label="Live tracking"
      onOpen={onOpen}
      onList={onList}
      value={
        <>
          <Count value={moving} ready={!loading} />
          <Caption>moving now</Caption>
        </>
      }
      aside={<LiveBadge connected={socketConnected} />}
      footer={
        <View>
          <View style={[styles.liveBar, {backgroundColor: ui.track}]} accessible accessibilityLabel={`${moving} moving, ${idle} idle, ${offline} offline`}>
            {total > 0 && parts.map((part, index) => (part.value > 0 ? <View key={part.label} style={{flex: part.value, backgroundColor: part.color, marginLeft: index ? 1 : 0}} /> : null))}
          </View>
          <View style={styles.liveLegend}>
            {parts.map(part => (
              <View key={part.label} style={styles.liveLegendItem}>
                <View style={[styles.legendDot, {backgroundColor: part.color}]} />
                <Text style={[styles.footerText, {color: ui.muted}]}>{part.label}</Text>
                <Text style={[styles.footerText, tabular, {color: ui.text, fontWeight: '600'}]}>{loading ? '—' : number(part.value)}</Text>
              </View>
            ))}
          </View>
        </View>
      }
    />
  );
}

function LiveSheet({onClose, onOpen}: {onClose: () => void; onOpen?: () => void}) {
  const {vehicles, loading} = useLiveTracking({autoRefresh: true, refreshInterval: 60000});
  const order: Record<string, number> = {active: 0, idle: 1, inactive: 2};
  const rows = [...vehicles].sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3) || String(a.licensePlate).localeCompare(String(b.licensePlate)));
  return (
    <DataSheet
      open
      onClose={onClose}
      title="Live status"
      description="Every tracked vehicle, moving first. Updates every minute while this panel is open."
      rows={rows}
      rowKey={vehicle => vehicle.id}
      searchText={vehicle => `${vehicle.licensePlate} ${vehicle.driver?.name ?? ''} ${vehicle.location?.address ?? ''}`}
      searchPlaceholder="Search by plate, driver or location"
      loading={loading && vehicles.length === 0}
      onOpenPage={onOpen}
      pageLabel="Open map"
      emptyText="No vehicle is reporting yet."
      renderRow={vehicle => (
        <SheetRow
          title={vehicle.licensePlate}
          subtitle={vehicle.location?.address || vehicle.driver?.name}
          trailing={<StatusDot status={vehicle.status === 'active' ? 'moving' : vehicle.status} label={LIVE_LABEL[vehicle.status] ?? vehicle.status} />}>
          <SheetFacts
            facts={[
              ['Speed', `${number(Number(vehicle.speed) || 0)} km/h`],
              ['Last seen', vehicle.lastUpdated || '—'],
              ...(vehicle.driver?.name ? ([['Driver', vehicle.driver.name]] as [string, string][]) : []),
            ]}
          />
        </SheetRow>
      )}
    />
  );
}

const vehicleName = (vehicle: any) => vehicle?.name || vehicle?.licensePlate || `Vehicle ${vehicle?.id}`;
const assignmentLabel = (type: string | undefined, count: number, noun: string) =>
  type === 'all' ? `All ${noun}` : type === 'select' ? `${number(count)} ${noun}` : 'None';

export function FleetBand({stats, vehicles, geofences, clientId, showGeofences, showLive, showShifts, remaining, refreshKey}: FleetBandProps) {
  const ui = useUi();
  const {allows} = usePermissions();
  const open = useOpen();
  const [sheet, setSheet] = useState<SheetKind | null>(null);

  const openVehicles = open('vehicles');
  const openDrivers = open('drivers');
  const openLive = open('live-tracking');
  const canSeeVehicles = allows('vehicle:view');
  const canSeeDrivers = allows('driver:view');
  const canSeeGroups = allows('vendor:view');
  const canSeeGeofences = showGeofences && allows('geofence:view');
  const canSeeRoutes = allows('route:view');
  const canSeeShifts = showShifts && allows('shift:view');
  const canSeeLive = showLive && allows('vehicle:live_tracking:view');

  const loadDrivers = useCallback(async () => (await driversService.listDrivers({page: 1, limit: 1000})).drivers ?? [], []);
  const loadGroups = useCallback(() => fleetService.listVendors(clientId), [clientId]);
  const loadRoutes = useCallback(() => fleetService.listRoutes(), []);
  const loadShifts = useCallback(async () => {
    const [list, assignments] = await Promise.all([fleetService.listShifts(), fleetService.listVehicleShifts().catch(() => [])]);
    const byShift = new Map<number, Set<number>>();
    for (const assignment of assignments) {
      if (assignment.isActive === false) continue;
      const set = byShift.get(assignment.shiftId) ?? new Set<number>();
      set.add(assignment.vehicleId);
      byShift.set(assignment.shiftId, set);
    }
    return list.map(shift => ({...shift, vehicles: byShift.get(shift.id)?.size ?? (Number(shift.vehicles) || 0)}));
  }, []);
  const drivers = useLazyList<FleetDriver>(loadDrivers);
  const groups = useLazyList<Vendor>(loadGroups);
  const routes = useLazyList<RouteSummary>(loadRoutes);
  const shifts = useLazyList<Shift>(loadShifts);

  // Groups, routes and shifts feed the band itself, so they load with the page (and on refresh).
  const {fetchRows: fetchGroups} = groups;
  const {fetchRows: fetchRoutes} = routes;
  const {fetchRows: fetchShifts} = shifts;
  useEffect(() => {
    if (canSeeGroups) fetchGroups();
  }, [canSeeGroups, fetchGroups, refreshKey]);
  useEffect(() => {
    if (canSeeRoutes) fetchRoutes();
  }, [canSeeRoutes, fetchRoutes, refreshKey]);
  useEffect(() => {
    if (canSeeShifts) fetchShifts();
  }, [canSeeShifts, fetchShifts, refreshKey]);
  useEffect(() => {
    if (sheet === 'drivers' && !drivers.loaded && !drivers.loading && !drivers.error) drivers.fetchRows();
  }, [sheet, drivers]);

  const close = () => setSheet(null);
  const groupedVehicles = groups.rows.reduce((sum, group) => sum + (group.vehicleCount || 0), 0);
  const recurringJobs = routes.rows.reduce((sum, route) => sum + (route.templateCount || 0), 0);
  const twoWay = routes.rows.filter(route => route.isTwoWay).length;
  const activeShifts = shifts.rows.filter(shift => shift.active);
  const shiftVehicles = Math.min(stats.totalVehicles || Number.MAX_SAFE_INTEGER, activeShifts.reduce((sum, shift) => sum + (Number(shift.vehicles) || 0), 0));
  const current = useMemo(() => shiftNow(shifts.rows), [shifts.rows]);
  const pending = (list: {error: string | null}) => (list.error ? 'Could not load' : 'Loading…');
  const slots = (value?: number | null) => (value !== undefined && value !== null ? ` · ${number(value)} slots left` : '');

  const cells: {key: string; full?: boolean; node: React.ReactNode}[] = [];
  if (canSeeVehicles)
    cells.push({
      key: 'vehicles',
      node: (
        <Segment
          icon="car-outline"
          label="Vehicles"
          onOpen={openVehicles}
          onList={() => setSheet('vehicles')}
          value={<Count value={stats.totalVehicles} />}
          footer={`${number(stats.activeVehicles)} active${slots(remaining.vehicles)}`}
        />
      ),
    });
  if (canSeeDrivers)
    cells.push({
      key: 'drivers',
      node: (
        <Segment
          icon="people-outline"
          label="Drivers"
          onOpen={openDrivers}
          onList={() => setSheet('drivers')}
          value={<Count value={stats.totalDrivers} />}
          footer={`${number(stats.activeDrivers)} active${slots(remaining.drivers)}`}
        />
      ),
    });
  if (canSeeGroups)
    cells.push({
      key: 'groups',
      node: (
        <Segment
          icon="cube-outline"
          label="Vehicle groups"
          onList={() => setSheet('groups')}
          value={<Count value={groups.rows.length} ready={groups.loaded} />}
          footer={groups.loaded ? `${number(groupedVehicles)} vehicles grouped` : pending(groups)}
        />
      ),
    });
  if (canSeeGeofences)
    cells.push({
      key: 'geofences',
      node: (
        <Segment
          icon="location-outline"
          label="Geofences"
          onList={() => setSheet('geofences')}
          value={<Count value={stats.totalGeofences} />}
          footer={remaining.geofences !== undefined && remaining.geofences !== null ? `${number(remaining.geofences)} slots left` : 'Watched for entry and exit'}
        />
      ),
    });
  if (canSeeRoutes)
    cells.push({
      key: 'routes',
      node: (
        <Segment
          icon="git-branch-outline"
          label="Routes"
          onList={() => setSheet('routes')}
          value={
            <>
              <Count value={routes.rows.length} ready={routes.loaded} />
              {routes.loaded && <Caption>saved {routes.rows.length === 1 ? 'route' : 'routes'}</Caption>}
            </>
          }
          footer={routes.loaded ? `${number(twoWay)} two-way · ${plural(recurringJobs, 'recurring job', 'recurring jobs')}` : pending(routes)}
        />
      ),
    });
  if (canSeeShifts)
    cells.push({
      key: 'shifts',
      full: true,
      node: (
        <Segment
          icon="time-outline"
          label="Shifts"
          onList={() => setSheet('shifts')}
          value={
            <>
              <Count value={activeShifts.length} ready={shifts.loaded} />
              {shifts.loaded && <Caption>active {activeShifts.length === 1 ? 'shift' : 'shifts'}</Caption>}
            </>
          }
          aside={
            current ? (
              <View style={[styles.shiftBadge, {backgroundColor: current.kind === 'running' ? ui.tone('info').bg : ui.subtle}]}>
                <Text style={[styles.shiftBadgeText, {color: current.kind === 'running' ? ui.tone('info').fg : ui.muted}]} numberOfLines={1}>
                  {current.kind === 'running'
                    ? `${current.shift.name} on until ${clock(current.shift.endTime)}`
                    : `Next: ${current.shift.name} at ${clock(current.shift.startTime)}`}
                </Text>
              </View>
            ) : null
          }
          footer={shifts.loaded ? `${plural(shiftVehicles, 'vehicle', 'vehicles')} on a shift` : pending(shifts)}
        />
      ),
    });
  if (canSeeLive)
    cells.push({key: 'live', full: true, node: <LiveSegment onList={() => setSheet('live')} onOpen={openLive} />});

  if (cells.length === 0) return null;

  return (
    <>
      <Panel style={styles.panel}>
        <CellGrid cells={cells} />
      </Panel>

      <DataSheet
        open={sheet === 'vehicles'}
        onClose={close}
        title="Vehicles"
        description="Every vehicle in your fleet with its type, driver and status."
        rows={vehicles}
        rowKey={vehicle => vehicle.id}
        searchText={vehicle => `${vehicle.name ?? ''} ${vehicle.licensePlate ?? ''} ${vehicle.type ?? ''} ${vehicle.driver?.name ?? vehicle.driverAssigned?.name ?? ''}`}
        searchPlaceholder="Search by name, plate, type or driver"
        onOpenPage={openVehicles}
        pageLabel="Open vehicles"
        emptyText="No vehicles have been added yet."
        summary={`${number(stats.activeVehicles)} active`}
        renderRow={vehicle => (
          <SheetRow title={vehicleName(vehicle)} subtitle={vehicle.name && vehicle.licensePlate ? vehicle.licensePlate : null} trailing={<StatusDot status={vehicle.status} />}>
            <SheetFacts
              facts={[
                ['Type', vehicle.type ? String(vehicle.type).replace(/^\w/, (c: string) => c.toUpperCase()) : '—'],
                ['Driver', vehicle.driver?.name || vehicle.driverAssigned?.name || 'Not assigned'],
              ]}
            />
          </SheetRow>
        )}
      />
      <DataSheet
        open={sheet === 'drivers'}
        onClose={close}
        title="Drivers"
        description="Every driver with their contact, assigned vehicle and duty status."
        rows={drivers.rows}
        rowKey={driver => driver.id}
        searchText={driver => `${driver.name} ${driver.email ?? ''} ${driver.phone ?? ''} ${driver.assignedVehicle?.licensePlate ?? ''} ${driver.assignedVehicle?.name ?? ''}`}
        searchPlaceholder="Search by name, email, phone or vehicle"
        loading={drivers.loading}
        error={drivers.error}
        onRetry={drivers.fetchRows}
        onOpenPage={openDrivers}
        pageLabel="Open drivers"
        emptyText="No drivers have been added yet."
        renderRow={driver => (
          <SheetRow title={driver.name} subtitle={driver.email} trailing={<StatusDot status={driver.status} />}>
            <SheetFacts
              facts={[
                ['Phone', driver.phone || '—'],
                ['Vehicle', driver.assignedVehicle ? driver.assignedVehicle.name || driver.assignedVehicle.licensePlate : 'Not assigned'],
                ['Duty', driver.driverStatus ? <StatusDot status={driver.driverStatus} /> : '—'],
              ]}
            />
          </SheetRow>
        )}
      />
      <DataSheet
        open={sheet === 'groups'}
        onClose={close}
        title="Vehicle groups"
        description="Vehicle groups with how many vehicles and users each one has."
        rows={groups.rows}
        rowKey={group => group.id}
        searchText={group => `${group.name} ${group.contactName ?? ''} ${group.phone ?? ''} ${group.email ?? ''}`}
        searchPlaceholder="Search by group or contact"
        loading={groups.loading}
        error={groups.error}
        onRetry={groups.fetchRows}
        emptyText="No vehicle groups yet. Create them under access settings."
        summary={groups.loaded ? `${number(groupedVehicles)} vehicles grouped` : null}
        renderRow={group => (
          <SheetRow title={group.name} subtitle={group.contactName} trailing={<StatusDot status={group.isActive ? 'active' : 'inactive'} />}>
            <SheetFacts
              facts={[
                ['Contact', group.phone || group.email || '—'],
                ['Vehicles', number(group.vehicleCount)],
                ['Users', number(group.userCount)],
              ]}
            />
          </SheetRow>
        )}
      />
      <DataSheet
        open={sheet === 'geofences'}
        onClose={close}
        title="Geofences"
        description="Every zone with its shape and which vehicles and drivers it watches."
        rows={geofences}
        rowKey={geofence => geofence.id}
        searchText={geofence => `${geofence.name ?? ''} ${geofence.description ?? ''} ${geofence.type ?? ''}`}
        searchPlaceholder="Search by name or description"
        emptyText="No geofences have been drawn yet."
        renderRow={geofence => (
          <SheetRow title={geofence.name} subtitle={geofence.description} trailing={<StatusDot status={geofence.status} />}>
            <SheetFacts
              facts={[
                ['Shape', geofence.type ? String(geofence.type).replace(/^\w/, c => c.toUpperCase()) : '—'],
                ['Vehicles', assignmentLabel(geofence.vehicleAssignmentType, geofence.vehicles?.length ?? geofence.selectedVehicles?.length ?? 0, 'vehicles')],
                ['Drivers', assignmentLabel(geofence.driverAssignmentType, geofence.drivers?.length ?? geofence.selectedDrivers?.length ?? 0, 'drivers')],
              ]}
            />
          </SheetRow>
        )}
      />
      <DataSheet
        open={sheet === 'routes'}
        onClose={close}
        title="Routes"
        description="Every saved route with its type, distance, stops and the recurring jobs that use it."
        rows={routes.rows}
        rowKey={route => route.id}
        searchText={route => `${route.name} ${route.startName ?? ''} ${route.endName ?? ''} ${route.description ?? ''}`}
        searchPlaceholder="Search by route name or stop"
        loading={routes.loading}
        error={routes.error}
        onRetry={routes.fetchRows}
        emptyText="No routes have been saved yet."
        summary={routes.loaded ? `${number(recurringJobs)} recurring jobs` : null}
        renderRow={route => (
          <SheetRow
            title={route.name}
            subtitle={route.startName || route.endName ? `${route.startName ?? 'Start'} → ${route.endName ?? 'End'}` : null}
            trailing={<Text style={[styles.footerText, {color: ui.muted}]}>{route.isTwoWay ? 'Two-way' : 'One-way'}</Text>}>
            <SheetFacts
              facts={[
                ['Distance', `${number(Number(route.distance) || 0)} km`],
                ['Stops', number(route.pointCount)],
                ['Recurring jobs', number(route.templateCount)],
              ]}
            />
          </SheetRow>
        )}
      />
      <DataSheet
        open={sheet === 'shifts'}
        onClose={close}
        title="Shifts"
        description="Attendance shifts with their hours, how many vehicles each one covers and the geofences it checks."
        rows={shifts.rows}
        rowKey={shift => shift.id}
        searchText={shift => `${shift.name} ${shift.description ?? ''} ${(shift.geofences ?? []).join(' ')}`}
        searchPlaceholder="Search by shift or geofence"
        loading={shifts.loading}
        error={shifts.error}
        onRetry={shifts.fetchRows}
        emptyText="No shifts have been set up yet."
        summary={shifts.loaded ? `${number(activeShifts.length)} active · ${plural(shiftVehicles, 'vehicle', 'vehicles')} on a shift` : null}
        renderRow={shift => (
          <SheetRow title={shift.name} subtitle={shift.description} trailing={<StatusDot status={shift.active ? 'active' : 'inactive'} />}>
            <SheetFacts
              facts={[
                ['Hours', `${clock(shift.startTime)} – ${clock(shift.endTime)}`],
                ['Vehicles', number(Number(shift.vehicles) || 0)],
                ['Geofences', shift.geofences?.length ? shift.geofences.join(', ') : 'Any geofence'],
              ]}
            />
          </SheetRow>
        )}
      />
      {canSeeLive && sheet === 'live' && <LiveSheet onClose={close} onOpen={openLive} />}
    </>
  );
}

/** Placeholder shaped like the band while the first figures load. */
export function FleetBandSkeleton() {
  return (
    <Panel style={styles.panel}>
      <CellGrid
        cells={[0, 1, 2, 3].map(index => ({
          key: String(index),
          node: (
            <View style={styles.segment}>
              <Skeleton width={80} height={11} />
              <Skeleton width={56} height={26} style={{marginTop: 14}} />
              <Skeleton width={100} height={11} style={{marginTop: 14}} />
            </View>
          ),
        }))}
      />
    </Panel>
  );
}

const styles = StyleSheet.create({
  panel: {overflow: 'hidden'},
  segment: {minHeight: 116, paddingHorizontal: spacing.lg, paddingTop: 14, paddingBottom: 12},
  segmentHead: {flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 20},
  segmentLabel: {fontSize: 12, fontWeight: '600', flexShrink: 1},
  openButton: {marginLeft: 'auto', width: 26, height: 26, marginRight: -6, borderRadius: 7, alignItems: 'center', justifyContent: 'center'},
  segmentValue: {flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 10},
  segmentFooter: {marginTop: 'auto', paddingTop: 10},
  count: {fontSize: 26, fontWeight: '700', letterSpacing: -0.5, lineHeight: 30},
  caption: {fontSize: 12},
  footerText: {fontSize: 12},
  liveBadge: {marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999},
  liveDotWrap: {width: 7, height: 7, alignItems: 'center', justifyContent: 'center'},
  liveDot: {width: 7, height: 7, borderRadius: 4},
  livePing: {position: 'absolute'},
  liveText: {fontSize: 11, fontWeight: '600'},
  liveBar: {flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden'},
  liveLegend: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4, marginTop: 8},
  liveLegendItem: {flexDirection: 'row', alignItems: 'center', gap: 5},
  legendDot: {width: 7, height: 7, borderRadius: 4},
  shiftBadge: {marginLeft: 'auto', maxWidth: '62%', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999},
  shiftBadgeText: {fontSize: 11, fontWeight: '600'},
});
