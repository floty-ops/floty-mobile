import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {ActivityIndicator, FlatList, Modal, Pressable, RefreshControl, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useAuth} from '../contexts/AuthContext';
import {vehicleService, Vehicle, VehicleFilters as ApiVehicleFilters} from '../services/vehicle.service';
import {
  Button,
  Card,
  ChipGroup,
  EmptyState,
  ErrorState,
  LoadingView,
  Pill,
  SearchInput,
  Tone,
  TAB_BAR_CLEARANCE,
  radius,
  spacing,
  useUi,
} from '../components/ui';

interface VehicleFilters {
  status: string[];
  type: string[];
  fuelType: string[];
}

const NO_FILTERS: VehicleFilters = {status: [], type: [], fuelType: []};

const STATUSES = ['active', 'idle', 'maintenance', 'inactive'];
const TYPES = ['car', 'truck', 'van', 'suv', 'bus', 'motorcycle'];
const FUEL_TYPES = ['gasoline', 'petrol', 'diesel', 'electric', 'hybrid', 'cng'];

const STATUS_TONE: Record<string, Tone> = {active: 'success', idle: 'warning', maintenance: 'danger', inactive: 'neutral'};

const title = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

const typeIcon = (type?: string) => {
  switch (type?.toLowerCase()) {
    case 'motorcycle':
      return 'bicycle-outline';
    case 'bus':
      return 'bus-outline';
    default:
      return 'car-outline';
  }
};

const toApiFilters = (filters: VehicleFilters, search: string): ApiVehicleFilters | undefined => {
  const api: ApiVehicleFilters = {};
  if (filters.status.length) api.status = filters.status.join(',');
  if (filters.type.length) api.type = filters.type.join(',');
  if (filters.fuelType.length) api.fuelType = filters.fuelType.join(',');
  if (search.trim()) api.search = search.trim();
  return Object.keys(api).length ? api : undefined;
};

const countFilters = (filters: VehicleFilters) => filters.status.length + filters.type.length + filters.fuelType.length;

interface VehiclesScreenProps {
  onVehiclePress?: (vehicleId: number) => void;
}

const VehiclesScreen: React.FC<VehiclesScreenProps> = ({onVehiclePress}) => {
  const ui = useUi();
  const {user} = useAuth();
  const clientId = user?.clientId;

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [filters, setFilters] = useState<VehicleFilters>(NO_FILTERS);
  const [panelOpen, setPanelOpen] = useState(false);

  // Debounce typing so every keystroke doesn't hit the API.
  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchQuery), 500);
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const load = useCallback(async () => {
    if (!clientId) {
      setError('No client ID found');
      setLoaded(true);
      return;
    }
    setFetching(true);
    try {
      setError(null);
      setVehicles(await vehicleService.getAllVehiclesForClient(Number(clientId), toApiFilters(filters, search)));
    } catch (e) {
      console.error('Error loading vehicles:', e);
      setError('Failed to load vehicles');
    } finally {
      setFetching(false);
      setLoaded(true);
    }
  }, [clientId, filters, search]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {all: vehicles.length};
    for (const vehicle of vehicles) counts[vehicle.status] = (counts[vehicle.status] || 0) + 1;
    return counts;
  }, [vehicles]);

  const visible = statusFilter === 'all' ? vehicles : vehicles.filter(vehicle => vehicle.status === statusFilter);
  const activeFilters = countFilters(filters);

  if (!loaded) return <LoadingView message="Loading vehicles..." />;

  return (
    <View style={[styles.container, {backgroundColor: ui.background}]}>
      <View style={styles.toolbar}>
        <SearchInput value={searchQuery} onChangeText={setSearchQuery} placeholder="Search vehicles..." style={styles.search} />
        <Pressable
          onPress={() => setPanelOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={activeFilters ? `Filters, ${activeFilters} active` : 'Filters'}
          style={({pressed}) => [
            styles.filterButton,
            {borderColor: activeFilters ? ui.primary : ui.inputBorder, backgroundColor: ui.surface},
            pressed && {backgroundColor: ui.subtle},
          ]}>
          <Ionicons name="options-outline" size={20} color={activeFilters ? ui.primaryInk : ui.text} />
          {activeFilters > 0 && (
            <View style={[styles.filterCount, {backgroundColor: ui.primary}]}>
              <Text style={styles.filterCountText}>{activeFilters}</Text>
            </View>
          )}
        </Pressable>
      </View>

      <ChipGroup
        value={statusFilter}
        onChange={setStatusFilter}
        style={styles.chips}
        options={['all', ...STATUSES].map(status => ({value: status, label: title(status), count: statusCounts[status] || 0}))}
      />

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={vehicle => String(vehicle.id)}
          contentContainerStyle={[styles.list, !visible.length && styles.listEmpty]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[ui.primary]} tintColor={ui.primary} />}
          ListHeaderComponent={
            <View style={styles.summary}>
              <Text style={[styles.summaryText, {color: ui.muted}]}>
                {visible.length === vehicles.length
                  ? `${vehicles.length} ${vehicles.length === 1 ? 'vehicle' : 'vehicles'}`
                  : `${visible.length} of ${vehicles.length} vehicles`}
              </Text>
              {fetching && !refreshing && <ActivityIndicator size="small" color={ui.muted} />}
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="car-outline"
              title="No vehicles found"
              description={
                searchQuery || statusFilter !== 'all' || activeFilters
                  ? 'Try adjusting your search or filters'
                  : 'No vehicles have been added yet'
              }
            />
          }
          renderItem={({item}) => <VehicleRow vehicle={item} onPress={onVehiclePress ? () => onVehiclePress(item.id) : undefined} />}
        />
      )}

      <FilterSheet
        visible={panelOpen}
        value={filters}
        onClose={() => setPanelOpen(false)}
        onApply={next => {
          setFilters(next);
          setPanelOpen(false);
        }}
      />
    </View>
  );
};

function VehicleRow({vehicle, onPress}: {vehicle: Vehicle; onPress?: () => void}) {
  const ui = useUi();
  const driver = (vehicle.driver || vehicle.driverAssigned)?.name;
  const model = vehicle.makeModel || vehicle.name || vehicle.model;
  const facts = [vehicle.fuelType && title(vehicle.fuelType), vehicle.color && title(vehicle.color)].filter(Boolean).join(' · ');
  return (
    <Card onPress={onPress} accessibilityLabel={`Vehicle ${vehicle.licensePlate}`} style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.icon, {backgroundColor: ui.subtle}]}>
          <Ionicons name={typeIcon(vehicle.type)} size={20} color={ui.text} />
        </View>
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={[styles.plate, {color: ui.text}]} numberOfLines={1}>
              {vehicle.licensePlate}
            </Text>
            <Pill label={title(vehicle.status || 'unknown')} tone={STATUS_TONE[vehicle.status] || 'neutral'} dot />
          </View>
          {!!model && (
            <Text style={[styles.model, {color: ui.muted}]} numberOfLines={1}>
              {model}
              {vehicle.year ? ` (${vehicle.year})` : ''}
            </Text>
          )}
          {(!!facts || !!driver) && (
            <View style={styles.meta}>
              {!!driver && (
                <View style={styles.metaItem}>
                  <Ionicons name="person-outline" size={12} color={ui.muted} />
                  <Text style={[styles.metaText, {color: ui.muted}]} numberOfLines={1}>
                    {driver}
                  </Text>
                </View>
              )}
              {!!facts && (
                <Text style={[styles.metaText, {color: ui.muted}]} numberOfLines={1}>
                  {facts}
                </Text>
              )}
            </View>
          )}
        </View>
        {onPress && <Ionicons name="chevron-forward" size={18} color={ui.muted} />}
      </View>
    </Card>
  );
}

/** Bottom sheet with the vehicle filters; edits stay local until "Apply". */
function FilterSheet({
  visible,
  value,
  onClose,
  onApply,
}: {
  visible: boolean;
  value: VehicleFilters;
  onClose: () => void;
  onApply: (filters: VehicleFilters) => void;
}) {
  const ui = useUi();
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    if (visible) setDraft(value);
  }, [visible, value]);

  const toggle = (key: keyof VehicleFilters, option: string) =>
    setDraft(prev => ({
      ...prev,
      [key]: prev[key].includes(option) ? prev[key].filter(item => item !== option) : [...prev[key], option],
    }));

  const sections: {key: keyof VehicleFilters; label: string; options: string[]}[] = [
    {key: 'status', label: 'Status', options: STATUSES},
    {key: 'type', label: 'Vehicle type', options: TYPES},
    {key: 'fuelType', label: 'Fuel type', options: FUEL_TYPES},
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close filters" />
        <View style={[styles.sheet, {backgroundColor: ui.surface}]}>
          <View style={[styles.grabber, {backgroundColor: ui.hairline}]} />
          <View style={[styles.sheetHeader, {borderBottomColor: ui.hairline}]}>
            <Text style={[styles.sheetTitle, {color: ui.text}]}>Vehicle filters</Text>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={22} color={ui.muted} />
            </Pressable>
          </View>
          <View style={styles.sheetBody}>
            {sections.map(section => (
              <View key={section.key} style={styles.section}>
                <Text style={[styles.sectionTitle, {color: ui.muted}]}>{section.label}</Text>
                <View style={styles.options}>
                  {section.options.map(option => {
                    const on = draft[section.key].includes(option);
                    return (
                      <Pressable
                        key={option}
                        onPress={() => toggle(section.key, option)}
                        accessibilityRole="checkbox"
                        accessibilityState={{checked: on}}
                        style={[
                          styles.option,
                          {borderColor: on ? ui.primary : ui.hairline, backgroundColor: on ? `${ui.primary}${ui.isDark ? '33' : '14'}` : ui.surface},
                        ]}>
                        {on && <Ionicons name="checkmark" size={14} color={ui.primaryInk} />}
                        <Text style={[styles.optionText, {color: on ? ui.primaryInk : ui.text}]}>{title(option)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
          <View style={[styles.sheetFooter, {borderTopColor: ui.hairline}]}>
            <Button title="Clear all" variant="outline" onPress={() => setDraft(NO_FILTERS)} disabled={!countFilters(draft)} style={styles.footerButton} />
            <Button title="Apply filters" onPress={() => onApply(draft)} style={styles.footerButton} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1},
  toolbar: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md},
  search: {flex: 1},
  filterButton: {width: 44, height: 44, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  filterCount: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountText: {color: '#ffffff', fontSize: 10, fontWeight: '700'},
  chips: {paddingHorizontal: spacing.lg, paddingVertical: spacing.md},
  list: {paddingHorizontal: spacing.lg, paddingBottom: TAB_BAR_CLEARANCE},
  listEmpty: {flexGrow: 1},
  summary: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm},
  summaryText: {fontSize: 12, fontWeight: '500'},
  card: {marginBottom: spacing.sm},
  row: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  icon: {width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  body: {flex: 1, minWidth: 0},
  titleRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm},
  plate: {flexShrink: 1, fontSize: 15, fontWeight: '700', letterSpacing: 0.2},
  model: {fontSize: 13, marginTop: 2},
  meta: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.md, rowGap: 2, marginTop: 6},
  metaItem: {flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%'},
  metaText: {fontSize: 12},
  overlay: {flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)'},
  sheet: {borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: '85%'},
  grabber: {alignSelf: 'center', width: 36, height: 4, borderRadius: 2, marginTop: 8},
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetTitle: {fontSize: 16, fontWeight: '700'},
  sheetBody: {paddingHorizontal: spacing.lg, paddingTop: spacing.lg},
  section: {marginBottom: spacing.lg},
  sectionTitle: {fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: spacing.sm},
  options: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  option: {flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1},
  optionText: {fontSize: 13, fontWeight: '500'},
  sheetFooter: {flexDirection: 'row', gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.xl, borderTopWidth: StyleSheet.hairlineWidth},
  footerButton: {flex: 1},
});

export default VehiclesScreen;
