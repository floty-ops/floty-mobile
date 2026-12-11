// Mobile port of floty-frontend-new/components/dashboard/operations/operations-dashboard.tsx:
// jobs, distance, fuel, tolls and attendance for a period, from GET /insights/overview, with the
// same filters (vehicle group, area, route), calculations and wording. Tables become cards.
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  Button,
  ChipGroup,
  DateField,
  SelectSheet,
  spacing,
  tabular,
  useToast,
  useUi,
} from '../../components/ui';
import {usePermissions} from '../../contexts/AccessContext';
import {useCurrency} from '../../contexts/CurrencyContext';
import {useNavigation} from '../../navigation/NavigationContext';
import {canOpenRoute} from '../../navigation/menu';
import {errorMessage} from '../../services/api.service';
import {insightsService, type InsightsOverview, type JobCounts, type RouteInsight, type Variance} from '../../services/insights.service';
import {AreaLineChart, ChartPoint, StackedBarChart} from './charts';
import {CellGrid, CountUp, Legend, LegendRow, Meter, Panel, PanelHeader, PanelLink, SegmentBar, Skeleton, number} from './kit';
import {DataSheet, SheetFacts, SheetRow} from './DataSheet';
import {AreasSheet} from './AreasSheet';
import {
  ALL,
  ATTENDANCE_TONE,
  Format,
  NO_GROUP,
  PRESETS,
  Preset,
  ROUTE_STATUS,
  ROUTE_VIEWS,
  RouteView,
  WATCH_LIMIT,
  attentionReasons,
  attentionScore,
  jobSegments,
  km,
  longDate,
  pct,
  percent,
  presetRange,
  shortDate,
  signed,
  varianceTone,
  wholePercent,
} from './dashboardMeta';

const LOAD_ERROR = 'Could not load the operations overview';

export function OperationsOverview({refreshKey}: {refreshKey: number}) {
  const ui = useUi();
  const toast = useToast();
  const {allows} = usePermissions();
  const {formatCurrency} = useCurrency();
  const [preset, setPreset] = useState<Preset>('week');
  const [range, setRange] = useState(() => presetRange('week'));
  const [vendorId, setVendorId] = useState(ALL);
  const [area, setArea] = useState(ALL);
  const [routeId, setRouteId] = useState(ALL);
  const [data, setData] = useState<InsightsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [picker, setPicker] = useState<'vendor' | 'area' | 'route' | null>(null);
  const latestRequest = useRef(0);

  const load = useCallback(
    async (quiet = false) => {
      const requestId = ++latestRequest.current;
      if (quiet) setRefreshing(true);
      else setLoading(true);
      try {
        const next = await insightsService.overview({
          from: range.from,
          to: range.to,
          vendorId: vendorId === ALL ? undefined : vendorId,
          routeId: routeId === ALL ? undefined : routeId,
          area: area === ALL ? undefined : area,
        });
        if (requestId === latestRequest.current) {
          setData(next);
          setLoadedAt(new Date());
        }
      } catch (error) {
        if (requestId === latestRequest.current) toast.error(errorMessage(error, LOAD_ERROR));
      } finally {
        if (requestId === latestRequest.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    // toast is stable for the provider's lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [range, vendorId, routeId, area],
  );

  useEffect(() => {
    load();
  }, [load]);

  // Pull-to-refresh on the page reloads quietly, keeping the figures on screen.
  const firstRefresh = useRef(true);
  useEffect(() => {
    if (firstRefresh.current) {
      firstRefresh.current = false;
      return;
    }
    load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const choosePreset = (value: Preset) => {
    setPreset(value);
    if (value !== 'custom') setRange(presetRange(value));
  };

  const vendorOptions = useMemo(
    () => [{value: ALL, label: 'All vehicle groups'}, ...(data?.filters.vendors ?? []).map(vendor => ({value: vendor.id === null ? NO_GROUP : String(vendor.id), label: vendor.name}))],
    [data],
  );
  const areaOptions = useMemo(
    () => [
      {value: ALL, label: 'All areas'},
      ...(data?.filters.areas ?? []).map(item => ({value: item.code, label: `${item.code} · ${item.name}`})),
      {value: NO_GROUP, label: 'No area'},
    ],
    [data],
  );
  const routeOptions = useMemo(() => {
    const routes = data?.filters.routes ?? [];
    const visible = area === ALL ? routes : routes.filter(route => (area === NO_GROUP ? route.area === null : route.area === area));
    return [{value: ALL, label: 'All routes'}, ...visible.map(route => ({value: String(route.id), label: route.name}))];
  }, [data, area]);

  const showVendorFilter = (data?.filters.vendors.length ?? 0) > 1;
  const filtered = (showVendorFilter && vendorId !== ALL) || area !== ALL || routeId !== ALL;
  const resetFilters = () => {
    setVendorId(ALL);
    setArea(ALL);
    setRouteId(ALL);
  };
  const pickVendor = (id: number | null) => setVendorId(id === null ? NO_GROUP : String(id));
  const busy = loading || refreshing;
  const labelOf = (options: {value: string; label: string}[], value: string) => options.find(option => option.value === value)?.label ?? options[0].label;

  return (
    <View accessibilityLabel="Operations overview">
      <View style={styles.sectionHead}>
        <View style={{flex: 1}}>
          <Text style={[styles.sectionTitle, {color: ui.text}]}>Operations</Text>
          <Text style={[styles.sectionDescription, {color: ui.muted}]}>
            Jobs, distance, fuel, tolls and attendance for the selected period, on the same calculation as the jobs report.
          </Text>
        </View>
      </View>
      <View style={styles.actions}>
        {data && (
          <Text style={[styles.updated, tabular, {color: ui.muted}]} accessibilityLiveRegion="polite">
            {refreshing ? 'Updating…' : loadedAt ? `Updated ${loadedAt.toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'})}` : ''}
          </Text>
        )}
        <View style={styles.actionButtons}>
          {allows('route:update') && (
            <Button title="Areas" icon="options-outline" variant="ghost" size="sm" onPress={() => setSettingsOpen(true)} accessibilityLabel="Edit the area codes used to group routes" />
          )}
          <Button title="Refresh" icon="refresh" variant="outline" size="sm" onPress={() => load(true)} disabled={busy} accessibilityLabel="Reload every figure for the selected period and filters" />
        </View>
      </View>

      <Panel style={styles.toolbar}>
        <ChipGroup options={PRESETS} value={preset} onChange={choosePreset} />
        {preset === 'custom' && (
          <View style={styles.customRange}>
            <DateField compact value={range.from} max={range.to} onChange={value => setRange(current => ({...current, from: value}))} label={undefined} style={{flex: 1}} />
            <Text style={[styles.to, {color: ui.muted}]}>to</Text>
            <DateField compact value={range.to} min={range.from} onChange={value => setRange(current => ({...current, to: value}))} style={{flex: 1}} />
          </View>
        )}
        <View style={styles.filters}>
          {showVendorFilter && <FilterButton icon="cube-outline" label={labelOf(vendorOptions, vendorId)} active={vendorId !== ALL} onPress={() => setPicker('vendor')} />}
          <FilterButton icon="map-outline" label={labelOf(areaOptions, area)} active={area !== ALL} onPress={() => setPicker('area')} />
          <FilterButton icon="git-branch-outline" label={labelOf(routeOptions, routeId)} active={routeId !== ALL} onPress={() => setPicker('route')} />
          {filtered && (
            <Pressable onPress={resetFilters} hitSlop={6} accessibilityRole="button" accessibilityLabel="Clear the vehicle group, area and route filters" style={styles.reset}>
              <Ionicons name="refresh-outline" size={14} color={ui.muted} />
              <Text style={[styles.resetText, {color: ui.muted}]}>Reset</Text>
            </Pressable>
          )}
        </View>
      </Panel>

      {loading && !data ? (
        <OverviewSkeleton />
      ) : data ? (
        <View style={[busy && styles.busy]} accessibilityState={{busy}}>
          {busy && <ActivityIndicator style={styles.busySpinner} color={ui.primary} />}
          <MetricsPanel data={data} formatCurrency={formatCurrency} />
          <ArrivalsTrend data={data} />
          <DistanceTrend data={data} />
          <JobsByGroup data={data} activeVendor={vendorId} onPickVendor={pickVendor} />
          <VendorScorecard data={data} formatCurrency={formatCurrency} activeVendor={vendorId} onPickVendor={pickVendor} />
          <RoutesToWatch data={data} formatCurrency={formatCurrency} onPickRoute={id => setRouteId(String(id))} />
          <AreasPanel
            data={data}
            activeArea={area}
            onPickArea={code => {
              setArea(code ?? NO_GROUP);
              setRouteId(ALL);
            }}
          />
        </View>
      ) : (
        <Panel style={styles.failed}>
          <Ionicons name="cloud-offline-outline" size={28} color={ui.muted} />
          <Text style={[styles.failedTitle, {color: ui.text}]}>The overview could not be loaded</Text>
          <Text style={[styles.failedText, {color: ui.muted}]}>The server did not answer. Check your connection, then try again.</Text>
          <Button title="Try again" icon="refresh" variant="outline" size="sm" onPress={() => load()} />
        </Panel>
      )}

      <SelectSheet
        visible={picker === 'vendor'}
        title="Vehicle group"
        options={vendorOptions}
        value={vendorId}
        searchable
        onClose={() => setPicker(null)}
        onSelect={value => {
          setVendorId(value || ALL);
          setPicker(null);
        }}
      />
      <SelectSheet
        visible={picker === 'area'}
        title="Area"
        options={areaOptions}
        value={area}
        searchable
        onClose={() => setPicker(null)}
        onSelect={value => {
          setArea(value || ALL);
          setRouteId(ALL);
          setPicker(null);
        }}
      />
      <SelectSheet
        visible={picker === 'route'}
        title="Route"
        options={routeOptions}
        value={routeId}
        searchable
        onClose={() => setPicker(null)}
        onSelect={value => {
          setRouteId(value || ALL);
          setPicker(null);
        }}
      />
      <AreasSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} onSaved={() => load(true)} />
    </View>
  );
}

function FilterButton({icon, label, active, onPress}: {icon: string; label: string; active: boolean; onPress: () => void}) {
  const ui = useUi();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Filter: ${label}`}
      style={({pressed}) => [
        styles.filter,
        {borderColor: active ? ui.primary : ui.inputBorder, backgroundColor: active ? `${ui.primary}10` : ui.surface},
        pressed && {backgroundColor: ui.subtle},
      ]}>
      <Ionicons name={icon} size={14} color={active ? ui.primaryInk : ui.muted} />
      <Text style={[styles.filterText, {color: active ? ui.primaryInk : ui.text}]} numberOfLines={1}>
        {label}
      </Text>
      <Ionicons name="chevron-down" size={14} color={ui.muted} />
    </Pressable>
  );
}

// --- Metrics ------------------------------------------------------------------------------------

function useAttendanceLink() {
  const {allows} = usePermissions();
  const nav = useNavigation();
  return canOpenRoute('attendance', allows) ? () => nav.navigate('attendance') : undefined;
}

function MetricCell({icon, label, onPress, children}: {icon: string; label: string; onPress?: () => void; children: React.ReactNode}) {
  const ui = useUi();
  const body = (
    <View style={styles.metric}>
      <View style={styles.metricHead}>
        <Ionicons name={icon} size={14} color={ui.muted} />
        <Text style={[styles.metricLabel, {color: ui.muted}]} numberOfLines={1}>
          {label}
        </Text>
        {onPress && <Ionicons name="chevron-forward" size={14} color={ui.muted} style={{marginLeft: 'auto'}} />}
      </View>
      {children}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={`${label}. Open`} style={({pressed}) => [pressed && {backgroundColor: ui.subtle}]}>
      {body}
    </Pressable>
  );
}

function BigValue({children, color}: {children: React.ReactNode; color?: string}) {
  const ui = useUi();
  return <View style={styles.bigValue}>{typeof children === 'string' ? <Text style={[styles.bigText, {color: color ?? ui.text}]}>{children}</Text> : children}</View>;
}

function Rate({value, color}: {value: number | null; color: string}) {
  if (value === null) return <Text style={[styles.rate, {color}]}>—</Text>;
  return <CountUp value={value} format={wholePercent} style={[styles.rate, {color}]} />;
}

function PlanBars({actual, planned, format}: {actual: number; planned: number; format: Format}) {
  const ui = useUi();
  const top = Math.max(actual, planned, 1);
  return (
    <View style={styles.planBars} accessible accessibilityLabel={`${format(actual)} actual, ${format(planned)} planned`}>
      <View style={styles.planRow}>
        <Text style={[styles.planLabel, {color: ui.muted}]}>Actual</Text>
        <View style={{flex: 1}}>
          <Meter ratio={actual / top} color={ui.primary} />
        </View>
      </View>
      <View style={styles.planRow}>
        <Text style={[styles.planLabel, {color: ui.muted}]}>Plan</Text>
        <View style={{flex: 1}}>
          <Meter ratio={planned / top} color={ui.neutralBar} />
        </View>
      </View>
      <Text style={[styles.small, tabular, {color: ui.muted}]}>{format(planned)} planned</Text>
    </View>
  );
}

function VarianceLine({data, format}: {data: Variance; format: Format}) {
  const ui = useUi();
  if (data.variancePercent === null || data.variance === null) return <Text style={[styles.small, {color: ui.muted, marginTop: 6}]}>No actuals yet</Text>;
  const value = data.variancePercent;
  const label = Math.abs(value) <= 0.05 ? 'on plan' : value > 0 ? 'over plan' : 'under plan';
  const tone = varianceTone(value);
  return (
    <View style={styles.variance}>
      <Text style={[styles.small, tabular, {fontWeight: '700', color: tone === 'neutral' ? ui.muted : ui.tone(tone).fg}]}>
        {signed(value, pct)} {label}
      </Text>
      <Text style={[styles.small, tabular, {color: ui.muted}]}>{signed(data.variance, format)}</Text>
    </View>
  );
}

function MetricsPanel({data, formatCurrency}: {data: InsightsOverview; formatCurrency: Format}) {
  const ui = useUi();
  const k = data.kpis;
  const openAttendance = useAttendanceLink();
  const segments = jobSegments(ui.neutralBar);
  const money = (value: number) => formatCurrency(Math.round(value));
  const onTimeColor = k.onTimeRate !== null && k.onTimeRate < 80 ? ui.tone('warning').fg : ui.text;
  return (
    <Panel style={styles.clip}>
      <CellGrid
        cells={[
          {
            key: 'ontime',
            full: true,
            node: (
              <MetricCell icon="timer-outline" label="On-time arrivals" onPress={openAttendance}>
                <View style={styles.rateRow}>
                  <Rate value={k.onTimeRate} color={onTimeColor} />
                  <Text style={[styles.small, tabular, {color: ui.muted, paddingBottom: 6}]}>{number(k.attendance.onTime + k.attendance.late)} arrivals</Text>
                </View>
                <View style={styles.barBlock}>
                  <SegmentBar
                    parts={[
                      {value: k.attendance.onTime, color: ATTENDANCE_TONE.onTime},
                      {value: k.attendance.late, color: ATTENDANCE_TONE.late},
                      {value: k.attendance.absent, color: ATTENDANCE_TONE.absent},
                    ]}
                    accessibilityLabel={`${k.attendance.onTime} on time, ${k.attendance.late} late, ${k.attendance.absent} absent`}
                  />
                  <LegendRow style={styles.legendGap}>
                    <Legend color={ATTENDANCE_TONE.onTime} label="On time" value={k.attendance.onTime} />
                    <Legend color={ATTENDANCE_TONE.late} label="Late" value={k.attendance.late} />
                    <Legend color={ATTENDANCE_TONE.absent} label="Absent" value={k.attendance.absent} />
                  </LegendRow>
                </View>
              </MetricCell>
            ),
          },
          {
            key: 'jobs',
            full: true,
            node: (
              <MetricCell icon="bus-outline" label="Jobs completed">
                <View style={styles.rateRow}>
                  <Rate value={k.completionRate} color={ui.text} />
                  <Text style={[styles.small, tabular, {color: ui.muted, paddingBottom: 6, flexShrink: 1}]}>
                    {number(k.jobs.completed)} of {number(k.jobs.total)} jobs
                    {k.jobs.cancelled > 0 ? ` · ${number(k.jobs.cancelled)} cancelled` : ''}
                  </Text>
                </View>
                <View style={styles.barBlock}>
                  <SegmentBar
                    parts={segments.map(segment => ({value: k.jobs[segment.key], color: segment.color}))}
                    accessibilityLabel={segments.map(segment => `${k.jobs[segment.key]} ${segment.label.toLowerCase()}`).join(', ')}
                  />
                  <LegendRow style={styles.legendGap}>
                    {segments.map(segment => (
                      <Legend key={segment.key} color={segment.color} label={segment.label} value={k.jobs[segment.key]} />
                    ))}
                  </LegendRow>
                </View>
              </MetricCell>
            ),
          },
          {
            key: 'distance',
            node: (
              <MetricCell icon="speedometer-outline" label="Distance">
                <BigValue>
                  <CountUp value={k.km.actual} format={km} style={[styles.bigText, {color: ui.text}]} />
                </BigValue>
                <VarianceLine data={k.km} format={km} />
                <PlanBars actual={k.km.actual} planned={k.km.comparablePlanned} format={km} />
              </MetricCell>
            ),
          },
          {
            key: 'fuel',
            node: (
              <MetricCell icon="water-outline" label="Fuel cost">
                <BigValue>
                  <CountUp value={k.fuel.actualCost} format={money} style={[styles.bigText, {color: ui.text}]} />
                </BigValue>
                <VarianceLine data={k.fuel} format={formatCurrency} />
                <PlanBars actual={k.fuel.actualCost} planned={k.fuel.comparablePlanned} format={formatCurrency} />
              </MetricCell>
            ),
          },
          {
            key: 'tolls',
            node: (
              <MetricCell icon="receipt-outline" label="Tolls">
                <BigValue>
                  <CountUp value={k.tolls.cost} format={money} style={[styles.bigText, {color: ui.text}]} />
                </BigValue>
                <Text style={[styles.small, tabular, {color: ui.muted, marginTop: 6}]}>{number(k.tolls.passed)} tolls passed</Text>
              </MetricCell>
            ),
          },
          {
            key: 'deviations',
            node: (
              <MetricCell icon="git-compare-outline" label="Route deviations">
                <BigValue>
                  <CountUp value={k.deviations} style={[styles.bigText, {color: k.deviations > 0 ? ui.text : ui.muted}]} />
                </BigValue>
                <Text style={[styles.small, tabular, {color: ui.muted, marginTop: 6}]}>across {number(k.routes.active)} active routes</Text>
              </MetricCell>
            ),
          },
          {
            key: 'violations',
            node: (
              <MetricCell icon="shield-outline" label="Rule violations">
                <BigValue>
                  <CountUp value={k.violations} style={[styles.bigText, {color: k.violations > 0 ? ui.tone('danger').fg : ui.muted}]} />
                </BigValue>
                <Text style={[styles.small, tabular, {color: ui.muted, marginTop: 6}]}>from {number(k.vehicles)} vehicles</Text>
              </MetricCell>
            ),
          },
          {
            key: 'routes',
            node: (
              <MetricCell icon="map-outline" label="Routes">
                <BigValue>
                  <CountUp value={k.routes.active} style={[styles.bigText, {color: ui.text}]} />
                </BigValue>
                <Text style={[styles.small, tabular, {color: ui.muted, marginTop: 6}]}>
                  active · {number(k.routes.idle)} inactive · {number(k.routes.archived)} archived
                </Text>
              </MetricCell>
            ),
          },
        ]}
      />
    </Panel>
  );
}

// --- Trends -------------------------------------------------------------------------------------

function useTrendPoints(data: InsightsOverview, keys: string[]): ChartPoint[] {
  return useMemo(
    () =>
      data.trend.map(point => ({
        label: shortDate(point.date),
        full: longDate(point.date),
        values: Object.fromEntries(keys.map(key => [key, Number((point as any)[key]) || 0])),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.trend],
  );
}

function ArrivalsTrend({data}: {data: InsightsOverview}) {
  const openAttendance = useAttendanceLink();
  const total = data.kpis.attendance;
  const points = useTrendPoints(data, ['onTime', 'late', 'absent']);
  return (
    <Panel>
      <PanelHeader title="Arrivals per day" description="On time, late and absent, from attendance records" action={<PanelLink label="Attendance" onPress={openAttendance} />} />
      <LegendRow style={styles.chartLegend}>
        <Legend color={ATTENDANCE_TONE.onTime} label="On time" value={total.onTime} />
        <Legend color={ATTENDANCE_TONE.late} label="Late" value={total.late} />
        <Legend color={ATTENDANCE_TONE.absent} label="Absent" value={total.absent} />
      </LegendRow>
      <View style={styles.chart}>
        <StackedBarChart
          points={points}
          series={[
            {key: 'onTime', name: 'On time', color: ATTENDANCE_TONE.onTime},
            {key: 'late', name: 'Late', color: ATTENDANCE_TONE.late},
            {key: 'absent', name: 'Absent', color: ATTENDANCE_TONE.absent},
          ]}
          accessibilityLabel={`Arrivals per day: ${total.onTime} on time, ${total.late} late, ${total.absent} absent in the period`}
        />
      </View>
    </Panel>
  );
}

function DistanceTrend({data}: {data: InsightsOverview}) {
  const ui = useUi();
  const points = useTrendPoints(data, ['actualKm', 'plannedKm']);
  return (
    <Panel>
      <PanelHeader title="Distance per day" description="Planned against actual km, for jobs that have been driven" />
      <LegendRow style={styles.chartLegend}>
        <View style={styles.lineLegend}>
          <View style={[styles.lineSwatch, {backgroundColor: ui.primary}]} />
          <Text style={[styles.small, {color: ui.muted}]}>Actual</Text>
          <CountUp value={data.kpis.km.actual} format={km} style={[styles.small, {color: ui.text, fontWeight: '600'}]} />
        </View>
        <View style={styles.lineLegend}>
          <View style={[styles.dashSwatch, {borderColor: '#a1a1aa'}]} />
          <Text style={[styles.small, {color: ui.muted}]}>Planned</Text>
          <CountUp value={data.kpis.km.comparablePlanned} format={km} style={[styles.small, {color: ui.text, fontWeight: '600'}]} />
        </View>
      </LegendRow>
      <View style={styles.chart}>
        <AreaLineChart
          points={points}
          series={[
            {key: 'actualKm', name: 'Actual', color: ui.primary},
            {key: 'plannedKm', name: 'Planned', color: '#a1a1aa', dashed: true},
          ]}
          format={km}
          accessibilityLabel={`Distance per day: ${km(data.kpis.km.actual)} actual against ${km(data.kpis.km.comparablePlanned)} planned`}
        />
      </View>
    </Panel>
  );
}

// --- Groups -------------------------------------------------------------------------------------

function JobsByGroup({data, activeVendor, onPickVendor}: {data: InsightsOverview; activeVendor: string; onPickVendor: (id: number | null) => void}) {
  const ui = useUi();
  const rows = data.vendors.filter(vendor => vendor.jobs.total > 0);
  const scale = Math.max(1, ...rows.map(row => row.jobs.total));
  const segments = jobSegments(ui.neutralBar);
  return (
    <Panel>
      <PanelHeader title="Jobs by vehicle group" description="Select a group to filter the whole page by it" />
      <LegendRow style={styles.chartLegend}>
        {segments.map(segment => (
          <Legend key={segment.key} color={segment.color} label={segment.label} value={data.kpis.jobs[segment.key]} />
        ))}
      </LegendRow>
      <View style={styles.listPad}>
        {rows.length === 0 && <Text style={[styles.empty, {color: ui.muted}]}>No jobs were scheduled in this period. Pick a longer period or clear the filters.</Text>}
        {rows.map(row => {
          const key = row.vendorId === null ? NO_GROUP : String(row.vendorId);
          const active = activeVendor === key;
          return (
            <Pressable
              key={key}
              onPress={() => onPickVendor(row.vendorId)}
              accessibilityRole="button"
              accessibilityState={{selected: active}}
              accessibilityLabel={`${row.name}: ${row.jobs.completed} of ${row.jobs.total} jobs completed. Filter by this group`}
              style={({pressed}) => [
                styles.groupRow,
                active && {backgroundColor: `${ui.primary}0F`, borderColor: `${ui.primary}33`},
                pressed && {backgroundColor: ui.subtle},
              ]}>
              <View style={styles.groupTop}>
                <Text style={[styles.groupName, {color: ui.text}]} numberOfLines={1}>
                  {row.name}
                </Text>
                <Text style={[styles.small, tabular, {color: ui.muted}]}>
                  <Text style={{color: ui.text, fontWeight: '700'}}>{row.jobs.completed}</Text>/{row.jobs.total} · {percent(row.completionRate)}
                </Text>
              </View>
              <StackBar jobs={row.jobs} scale={scale} />
            </Pressable>
          );
        })}
      </View>
    </Panel>
  );
}

function StackBar({jobs, scale}: {jobs: JobCounts; scale: number}) {
  const ui = useUi();
  const segments = jobSegments(ui.neutralBar);
  return (
    <SegmentBar
      height={8}
      widthPercent={Math.max(6, (jobs.total / Math.max(1, scale)) * 100)}
      parts={segments.map(segment => ({value: jobs[segment.key], color: segment.color}))}
    />
  );
}

function Tag({tone, label}: {tone: 'success' | 'warning'; label: string}) {
  const ui = useUi();
  const t = ui.tone(tone);
  return (
    <View style={[styles.tag, {backgroundColor: t.bg}]}>
      <Text style={[styles.tagText, {color: t.fg}]}>{label}</Text>
    </View>
  );
}

function PlanText({actual, planned, variance, format}: {actual: number; planned: number; variance: Variance; format: Format}) {
  const ui = useUi();
  const tone = variance.variancePercent !== null ? varianceTone(variance.variancePercent) : 'neutral';
  return (
    <View>
      <Text style={[styles.scoreValue, tabular, {color: ui.text}]}>{format(actual)}</Text>
      <Text style={[styles.tiny, tabular, {color: ui.muted}]}>
        {format(planned)} planned
        {variance.variancePercent !== null && Math.abs(variance.variancePercent) > 0.05 && (
          <Text style={{fontWeight: '700', color: tone === 'neutral' ? ui.muted : ui.tone(tone).fg}}> {signed(variance.variancePercent, pct)}</Text>
        )}
      </Text>
    </View>
  );
}

function Score({label, value, color}: {label: string; value: React.ReactNode; color?: string}) {
  const ui = useUi();
  return (
    <View style={styles.score}>
      <Text style={[styles.tiny, {color: ui.muted}]}>{label}</Text>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text style={[styles.scoreValue, tabular, {color: color ?? ui.text}]}>{value}</Text>
      ) : (
        value
      )}
    </View>
  );
}

function VendorScorecard({
  data,
  formatCurrency,
  activeVendor,
  onPickVendor,
}: {
  data: InsightsOverview;
  formatCurrency: Format;
  activeVendor: string;
  onPickVendor: (id: number | null) => void;
}) {
  const ui = useUi();
  const ranked = data.vendors.filter(vendor => vendor.vendorId !== null && vendor.onTimeRate !== null).sort((a, b) => (b.onTimeRate ?? 0) - (a.onTimeRate ?? 0));
  const best = ranked.length > 1 ? ranked[0].vendorId : null;
  const worst = ranked.length > 1 && (ranked[ranked.length - 1].onTimeRate ?? 100) < 80 ? ranked[ranked.length - 1].vendorId : null;
  const warn = ui.tone('warning').fg;
  const danger = ui.tone('danger').fg;
  return (
    <Panel>
      <PanelHeader title="Vehicle groups" description="Punctuality, attendance, route deviations, rule violations, distance and fuel. Select a group to filter the page." />
      <View style={styles.listPad}>
        {data.vendors.length === 0 && <Text style={[styles.empty, {color: ui.muted}]}>No vehicles match these filters. Clear the filters to see every group.</Text>}
        {data.vendors.map(vendor => {
          const key = vendor.vendorId === null ? NO_GROUP : String(vendor.vendorId);
          const active = activeVendor === key;
          return (
            <Pressable
              key={key}
              onPress={() => onPickVendor(vendor.vendorId)}
              accessibilityRole="button"
              accessibilityState={{selected: active}}
              accessibilityLabel={`${vendor.name}, on time ${percent(vendor.onTimeRate)}. Filter by this group`}
              style={({pressed}) => [
                styles.scoreCard,
                {borderColor: active ? `${ui.primary}55` : ui.hairline, backgroundColor: active ? `${ui.primary}0A` : 'transparent'},
                pressed && {backgroundColor: ui.subtle},
              ]}>
              <View style={styles.scoreHead}>
                <View style={{flex: 1, minWidth: 0}}>
                  <View style={styles.scoreTitleRow}>
                    <Text style={[styles.groupName, {color: ui.text, flexShrink: 1}]} numberOfLines={1}>
                      {vendor.name}
                    </Text>
                    {vendor.vendorId !== null && vendor.vendorId === best && <Tag tone="success" label="Best" />}
                    {vendor.vendorId !== null && vendor.vendorId === worst && <Tag tone="warning" label="Needs attention" />}
                  </View>
                  <Text style={[styles.tiny, {color: ui.muted, marginTop: 2}]}>{vendor.vehicles} vehicles</Text>
                </View>
                <View style={{alignItems: 'flex-end'}}>
                  <Text style={[styles.onTime, tabular, {color: vendor.onTimeRate !== null && vendor.onTimeRate < 80 ? warn : ui.text}]}>{percent(vendor.onTimeRate)}</Text>
                  <Text style={[styles.tiny, {color: ui.muted}]}>on time</Text>
                </View>
              </View>
              <View style={[styles.scoreGrid, {borderTopColor: ui.hairline}]}>
                <Score label="Late" value={vendor.attendance.late} color={vendor.attendance.late > 0 ? warn : ui.muted} />
                <Score label="Present" value={vendor.attendance.onTime + vendor.attendance.late} />
                <Score label="Absent" value={vendor.attendance.absent} color={vendor.attendance.absent > 0 ? danger : ui.muted} />
                <Score
                  label="Jobs done"
                  value={
                    <Text style={[styles.scoreValue, tabular, {color: ui.text}]}>
                      {vendor.jobs.completed}
                      <Text style={{color: ui.muted}}>/{vendor.jobs.total}</Text>
                    </Text>
                  }
                />
                <Score label="Deviations" value={vendor.deviations} color={vendor.deviations > 0 ? ui.text : ui.muted} />
                <Score label="Violations" value={vendor.violations} color={vendor.violations > 0 ? danger : ui.muted} />
                <Score label="Distance" value={<PlanText actual={vendor.km.actual} planned={vendor.km.planned} variance={vendor.km} format={km} />} />
                <Score label="Fuel" value={<PlanText actual={vendor.fuel.actualCost} planned={vendor.fuel.plannedCost} variance={vendor.fuel} format={formatCurrency} />} />
                <Score label="Tolls" value={formatCurrency(vendor.tolls.cost)} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </Panel>
  );
}

// --- Routes -------------------------------------------------------------------------------------

function RoutesToWatch({data, formatCurrency, onPickRoute}: {data: InsightsOverview; formatCurrency: Format; onPickRoute: (id: number) => void}) {
  const ui = useUi();
  const [view, setView] = useState<RouteView>('attention');
  const [allOpen, setAllOpen] = useState(false);
  const counts = data.kpis.routes;
  const lists = useMemo(() => {
    const saved = data.routes.filter(route => route.routeId !== null);
    const attention = saved.filter(route => attentionReasons(route).length > 0).sort((a, b) => attentionScore(b) - attentionScore(a) || a.name.localeCompare(b.name));
    const busiest = saved.filter(route => route.jobs.total > 0).sort((a, b) => b.jobs.total - a.jobs.total || b.km.actual - a.km.actual);
    const inactive = saved.filter(route => route.status === 'idle').sort((a, b) => a.name.localeCompare(b.name));
    return {attention, busiest, inactive};
  }, [data.routes]);

  const rows = lists[view];
  const shown = rows.slice(0, WATCH_LIMIT);
  const empty: Record<RouteView, string> = {
    attention: 'Every route stayed on its corridor, close to plan, with no delayed jobs.',
    busiest: 'No route ran a job in this period.',
    inactive: 'Every route ran at least one job in this period.',
  };

  return (
    <Panel>
      <PanelHeader title="Routes to watch" description={`${counts.active} active · ${counts.idle} inactive · ${counts.archived} archived. Select a route to filter the page.`} />
      <View style={styles.segmentWrap}>
        <ChipGroup options={ROUTE_VIEWS.map(item => ({value: item.value, label: item.label, count: lists[item.value].length}))} value={view} onChange={setView} />
      </View>
      <View style={styles.listPad}>
        {shown.length === 0 ? (
          <Text style={[styles.empty, {color: ui.muted}]}>{empty[view]}</Text>
        ) : (
          shown.map((route, index) => (
            <RouteRow key={route.routeId} route={route} view={view} areas={data.filters.areas} formatCurrency={formatCurrency} onPick={() => onPickRoute(route.routeId!)} first={index === 0} />
          ))
        )}
      </View>
      <View style={[styles.panelFooter, {borderTopColor: ui.hairline}]}>
        <Text style={[styles.small, tabular, {color: ui.muted}]}>
          {rows.length > WATCH_LIMIT ? `Showing ${WATCH_LIMIT} of ${rows.length}` : `${rows.length} route${rows.length === 1 ? '' : 's'}`}
        </Text>
        <Pressable onPress={() => setAllOpen(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel="See every route in a searchable list" style={styles.viewAll}>
          <Text style={[styles.viewAllText, {color: ui.text}]}>View all {data.routes.length} routes</Text>
          <Ionicons name="chevron-forward" size={14} color={ui.text} />
        </Pressable>
      </View>
      <AllRoutesSheet
        open={allOpen}
        onClose={() => setAllOpen(false)}
        data={data}
        formatCurrency={formatCurrency}
        onPickRoute={id => {
          onPickRoute(id);
          setAllOpen(false);
        }}
      />
    </Panel>
  );
}

function RouteRow({
  route,
  view,
  areas,
  formatCurrency,
  onPick,
  first,
}: {
  route: RouteInsight;
  view: RouteView;
  areas: {code: string; name: string}[];
  formatCurrency: Format;
  onPick: () => void;
  first: boolean;
}) {
  const ui = useUi();
  const status = ROUTE_STATUS[route.status] ?? ROUTE_STATUS.idle;
  const reasons = view === 'attention' ? attentionReasons(route) : [];
  const areaName = route.area ? areas.find(item => item.code === route.area)?.name : null;
  const warn = ui.tone('warning');
  return (
    <Pressable
      onPress={onPick}
      accessibilityRole="button"
      accessibilityLabel={`${route.name}. Filter the page by this route`}
      style={({pressed}) => [styles.routeRow, !first && {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: ui.hairline}, pressed && {backgroundColor: ui.subtle}]}>
      <View style={styles.routeTitleRow}>
        <View style={[styles.routeDot, {backgroundColor: status.dot}]} accessibilityLabel={status.label} />
        <Text style={[styles.groupName, {color: ui.text, flex: 1}]} numberOfLines={1}>
          {route.name}
        </Text>
      </View>
      {(!!areaName || reasons.length > 0 || view === 'inactive') && (
        <View style={styles.reasons}>
          {!!areaName && <Text style={[styles.tiny, {color: ui.muted}]}>{areaName}</Text>}
          {reasons.map(reason => (
            <View key={reason} style={[styles.reason, {backgroundColor: warn.bg}]}>
              <Text style={[styles.reasonText, {color: warn.fg}]}>{reason}</Text>
            </View>
          ))}
          {view === 'inactive' && <Text style={[styles.tiny, {color: ui.muted}]}>No jobs in this period</Text>}
        </View>
      )}
      {view !== 'inactive' && (
        <View style={styles.routeStats}>
          <Score
            label="Jobs"
            value={
              <Text style={[styles.scoreValue, tabular, {color: ui.text}]}>
                {route.jobs.completed}
                <Text style={{color: ui.muted}}>/{route.jobs.total}</Text>
              </Text>
            }
          />
          <Score
            label={route.km.variancePercent !== null ? `Distance · ${signed(route.km.variancePercent, pct)}` : 'Distance · no actuals'}
            value={km(route.km.actual)}
          />
          <Score label="Fuel" value={formatCurrency(route.fuel.actualCost)} />
        </View>
      )}
    </Pressable>
  );
}

function AllRoutesSheet({
  open,
  onClose,
  data,
  formatCurrency,
  onPickRoute,
}: {
  open: boolean;
  onClose: () => void;
  data: InsightsOverview;
  formatCurrency: Format;
  onPickRoute: (id: number) => void;
}) {
  const ui = useUi();
  return (
    <DataSheet
      open={open}
      onClose={onClose}
      title="All routes"
      description="Every route for the selected period and filters. Select a route to filter the dashboard by it."
      rows={data.routes}
      rowKey={route => route.routeId ?? 'none'}
      searchText={route => `${route.name} ${route.area ?? ''}`}
      searchPlaceholder="Search by route name or area code"
      emptyText="No routes match these filters."
      renderRow={route => {
        const status = ROUTE_STATUS[route.status] ?? ROUTE_STATUS.idle;
        const areaName = route.area ? data.filters.areas.find(item => item.code === route.area)?.name : null;
        const content = (
          <SheetRow
            title={route.name}
            subtitle={areaName}
            trailing={
              <View style={styles.statusInline}>
                <View style={[styles.routeDot, {backgroundColor: status.dot}]} />
                <Text style={[styles.tiny, {color: status.tone === 'success' ? ui.tone('success').fg : ui.muted, fontWeight: '600'}]}>{status.label}</Text>
              </View>
            }>
            <SheetFacts
              facts={[
                ['Jobs', `${route.jobs.completed}/${route.jobs.total}`],
                ['Distance', km(route.km.actual)],
                ['Fuel', formatCurrency(route.fuel.actualCost)],
                ['Tolls', formatCurrency(route.tolls.cost)],
                ['Deviations', number(route.deviations)],
              ]}
            />
          </SheetRow>
        );
        if (route.routeId === null) return content;
        return (
          <Pressable onPress={() => onPickRoute(route.routeId!)} accessibilityRole="button" accessibilityLabel={`${route.name}. Filter the dashboard by this route`}>
            {content}
          </Pressable>
        );
      }}
    />
  );
}

function AreasPanel({data, activeArea, onPickArea}: {data: InsightsOverview; activeArea: string; onPickArea: (code: string | null) => void}) {
  const ui = useUi();
  const scale = Math.max(1, ...data.areas.map(item => item.jobs));
  return (
    <Panel>
      <PanelHeader title="Areas" description="From the code at the start of each route name. Select an area to filter the page." />
      <View style={styles.areaGrid}>
        {data.areas.length === 0 ? (
          <Text style={[styles.empty, {color: ui.muted, width: '100%'}]}>No routes ran in this period.</Text>
        ) : (
          data.areas.map(item => {
            const key = item.code ?? NO_GROUP;
            const active = activeArea === key;
            return (
              <Pressable
                key={key}
                onPress={() => onPickArea(item.code)}
                accessibilityRole="button"
                accessibilityState={{selected: active}}
                accessibilityLabel={`${item.name}: ${item.jobs} jobs. Filter by this area`}
                style={({pressed}) => [
                  styles.areaCard,
                  {borderColor: active ? `${ui.primary}55` : ui.hairline, backgroundColor: active ? `${ui.primary}0D` : ui.background},
                  pressed && {backgroundColor: ui.subtle},
                ]}>
                <View style={styles.areaHead}>
                  <View style={[styles.areaCode, {backgroundColor: item.code ? `${ui.primary}1A` : ui.subtle}]}>
                    <Text style={[styles.areaCodeText, {color: item.code ? ui.primaryInk : ui.muted}]}>{item.code ?? '—'}</Text>
                  </View>
                  <Text style={[styles.areaName, {color: ui.text}]} numberOfLines={1}>
                    {item.name}
                  </Text>
                </View>
                <View style={styles.areaJobs}>
                  <CountUp value={item.jobs} style={[styles.areaCount, {color: ui.text}]} />
                  <Text style={[styles.tiny, {color: ui.muted}]}>jobs</Text>
                  <Text style={[styles.tiny, tabular, {color: ui.muted, marginLeft: 'auto'}]}>
                    {item.activeRoutes}/{item.routes} routes
                  </Text>
                </View>
                <View style={{marginTop: 8}}>
                  <Meter ratio={item.jobs / scale} color={`${ui.primary}B3`} height={4} />
                </View>
                <View style={styles.areaFoot}>
                  <Text style={[styles.tiny, tabular, {color: ui.muted}]}>{km(item.actualKm)}</Text>
                  <Text style={[styles.tiny, tabular, {color: item.deviations > 0 ? ui.tone('warning').fg : ui.muted, fontWeight: item.deviations > 0 ? '600' : '400'}]}>
                    {item.deviations} deviation{item.deviations === 1 ? '' : 's'}
                  </Text>
                </View>
              </Pressable>
            );
          })
        )}
      </View>
    </Panel>
  );
}

function OverviewSkeleton() {
  return (
    <View accessibilityLabel="Loading the operations overview">
      <Panel style={styles.clip}>
        <CellGrid
          cells={[
            {key: 'a', full: true},
            {key: 'b', full: true},
            {key: 'c'},
            {key: 'd'},
            {key: 'e'},
            {key: 'f'},
          ].map(cell => ({
            ...cell,
            node: (
              <View style={styles.metric}>
                <Skeleton width={96} height={11} />
                <Skeleton width={110} height={26} style={{marginTop: 14}} />
                <Skeleton height={8} style={{marginTop: 16}} />
              </View>
            ),
          }))}
        />
      </Panel>
      <Skeleton height={300} style={styles.skeletonPanel} />
      <Skeleton height={300} style={styles.skeletonPanel} />
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHead: {flexDirection: 'row', marginTop: spacing.sm},
  sectionTitle: {fontSize: 18, fontWeight: '700', letterSpacing: -0.2},
  sectionDescription: {fontSize: 13, lineHeight: 19, marginTop: 3},
  actions: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md, marginBottom: spacing.md, gap: spacing.sm},
  actionButtons: {flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginLeft: 'auto'},
  updated: {fontSize: 12},
  toolbar: {padding: spacing.sm, gap: spacing.sm},
  customRange: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  to: {fontSize: 12},
  filters: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm},
  filter: {flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 10, borderRadius: 9, borderWidth: 1, maxWidth: '100%', flexGrow: 1, flexBasis: '45%'},
  filterText: {flex: 1, fontSize: 13, fontWeight: '500'},
  reset: {flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 6},
  resetText: {fontSize: 13, fontWeight: '600'},
  busy: {opacity: 0.6},
  busySpinner: {position: 'absolute', top: 40, alignSelf: 'center', zIndex: 2},
  failed: {alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: 40},
  failedTitle: {fontSize: 15, fontWeight: '700'},
  failedText: {fontSize: 13, textAlign: 'center', lineHeight: 19},
  clip: {overflow: 'hidden'},
  metric: {padding: spacing.lg, minHeight: 124},
  metricHead: {flexDirection: 'row', alignItems: 'center', gap: 6},
  metricLabel: {fontSize: 12, fontWeight: '600', flexShrink: 1},
  rateRow: {flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, marginTop: spacing.md},
  rate: {fontSize: 40, fontWeight: '700', letterSpacing: -1, lineHeight: 44},
  barBlock: {marginTop: spacing.lg},
  legendGap: {marginTop: 8},
  bigValue: {marginTop: spacing.md},
  bigText: {fontSize: 22, fontWeight: '700', letterSpacing: -0.5},
  small: {fontSize: 12},
  tiny: {fontSize: 11},
  variance: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 6, marginTop: 6},
  planBars: {marginTop: 'auto', paddingTop: spacing.md, gap: 6},
  planRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  planLabel: {width: 42, fontSize: 11},
  chartLegend: {paddingHorizontal: spacing.lg, marginBottom: spacing.sm},
  chart: {paddingBottom: spacing.md, paddingRight: spacing.sm},
  lineLegend: {flexDirection: 'row', alignItems: 'center', gap: 5},
  lineSwatch: {width: 12, height: 2, borderRadius: 1},
  dashSwatch: {width: 12, height: 0, borderTopWidth: 2, borderStyle: 'dashed'},
  listPad: {paddingHorizontal: spacing.sm, paddingBottom: spacing.sm},
  empty: {fontSize: 13, textAlign: 'center', lineHeight: 19, paddingVertical: spacing.xl, paddingHorizontal: spacing.lg},
  groupRow: {paddingHorizontal: spacing.sm, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: 'transparent', gap: 8},
  groupTop: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  groupName: {flex: 1, fontSize: 14, fontWeight: '600'},
  tag: {paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999},
  tagText: {fontSize: 10, fontWeight: '700'},
  scoreCard: {borderWidth: 1, borderRadius: 14, padding: spacing.md, marginBottom: spacing.sm},
  scoreHead: {flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md},
  scoreTitleRow: {flexDirection: 'row', alignItems: 'center', gap: 6},
  onTime: {fontSize: 20, fontWeight: '700', letterSpacing: -0.4},
  scoreGrid: {flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.md, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, rowGap: spacing.sm},
  score: {width: '33.33%', paddingRight: spacing.sm},
  scoreValue: {fontSize: 14, fontWeight: '600', marginTop: 2},
  segmentWrap: {paddingHorizontal: spacing.lg, marginBottom: spacing.xs},
  routeRow: {paddingHorizontal: spacing.sm, paddingVertical: spacing.md},
  routeTitleRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  routeDot: {width: 7, height: 7, borderRadius: 4},
  reasons: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 6, paddingLeft: 15},
  reason: {paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6},
  reasonText: {fontSize: 11, fontWeight: '600'},
  routeStats: {flexDirection: 'row', marginTop: spacing.sm, paddingLeft: 15},
  statusInline: {flexDirection: 'row', alignItems: 'center', gap: 5},
  panelFooter: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderTopWidth: StyleSheet.hairlineWidth},
  viewAll: {flexDirection: 'row', alignItems: 'center', gap: 3},
  viewAllText: {fontSize: 13, fontWeight: '600'},
  areaGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.md},
  areaCard: {flexBasis: '47%', flexGrow: 1, borderWidth: 1, borderRadius: 12, padding: spacing.md},
  areaHead: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  areaCode: {minWidth: 28, height: 24, paddingHorizontal: 4, borderRadius: 6, alignItems: 'center', justifyContent: 'center'},
  areaCodeText: {fontSize: 11, fontWeight: '700'},
  areaName: {flex: 1, fontSize: 13, fontWeight: '600'},
  areaJobs: {flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: spacing.md},
  areaCount: {fontSize: 18, fontWeight: '700', letterSpacing: -0.3},
  areaFoot: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 8},
  skeletonPanel: {borderRadius: 16, marginBottom: spacing.lg},
});
