import React, {useState} from 'react';
import {FlatList, RefreshControl, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  Avatar,
  Banner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  ListFooter,
  LoadingView,
  Pill,
  SearchInput,
  StatStrip,
  StatTile,
  TAB_BAR_CLEARANCE,
  spacing,
  useUi,
} from '../../components/ui';
import {useDebouncedValue, usePagedQuery} from '../../hooks/useData';
import driversService, {DriverStats, FleetDriver} from '../../services/drivers.service';
import {usePermissions} from '../../contexts/AccessContext';
import {useNavigation} from '../../navigation/NavigationContext';
import {driverAccountTone, driverDuty, driverDutyTone, licenseFlagLabel, licenseState} from './driverMeta';

const PAGE_SIZE = 10;

/** Quick filters behind the stat tiles (web quickFilter: one status or one duty at a time). */
type QuickFilter = {status?: string; driverStatus?: string};
const isSame = (a: QuickFilter, b: QuickFilter) => a.status === b.status && a.driverStatus === b.driverStatus;

const DriversScreen: React.FC = () => {
  const ui = useUi();
  const nav = useNavigation();
  const {allows} = usePermissions();
  const canOpenDetail = allows('driver:detail:view');

  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim(), 400);
  const [filter, setFilter] = useState<QuickFilter>({});
  const [stats, setStats] = useState<DriverStats | null>(null);

  const query = usePagedQuery<FleetDriver>(
    async (page, limit) => {
      const [list, nextStats] = await Promise.all([
        driversService.listDrivers({page, limit, search, status: filter.status, driverStatus: filter.driverStatus}),
        page === 1 ? driversService.getStats().catch(() => null) : Promise.resolve(null),
      ]);
      if (nextStats) setStats(nextStats);
      return {items: list.drivers, total: list.total};
    },
    [search, filter.status, filter.driverStatus],
    PAGE_SIZE,
  );

  const narrowed = !!search || !!filter.status || !!filter.driverStatus;
  const tile = (label: string, value: number, icon: string, sub: string, next: QuickFilter, tone?: any) => (
    <StatTile
      label={label}
      value={value}
      icon={icon}
      sub={sub}
      tone={tone}
      active={isSame(filter, next)}
      onPress={() => setFilter(isSame(filter, next) ? {} : next)}
    />
  );

  const header = (
    <View>
      {stats && (
        <StatStrip>
          {tile('All drivers', stats.totalDrivers || 0, 'people-outline', 'Show everyone', {})}
          {tile('Active', stats.activeDrivers || 0, 'person-outline', 'Account active', {status: 'active'}, 'success')}
          {tile('On duty', stats.onDutyDrivers || 0, 'car-outline', 'Working now', {driverStatus: 'on_duty'}, 'info')}
          {tile('Available', stats.availableDrivers || 0, 'checkmark-circle-outline', 'Ready to work', {driverStatus: 'available'}, 'success')}
          {tile('Suspended', stats.suspendedDrivers || 0, 'ban-outline', 'Blocked from driving', {status: 'suspended'}, 'danger')}
        </StatStrip>
      )}
      <SearchInput value={searchInput} onChangeText={setSearchInput} placeholder="Search by name, email or phone" />
      {!!query.error && query.items.length > 0 && <Banner message={query.error} actionLabel="Retry" onAction={query.reload} />}
      <Text style={[styles.count, {color: ui.muted}]}>
        {query.total} {query.total === 1 ? 'driver' : 'drivers'}
      </Text>
    </View>
  );

  if (query.loading && query.items.length === 0) return <LoadingView message="Loading drivers…" />;
  if (query.error && query.items.length === 0 && !narrowed) return <ErrorState message={query.error} onRetry={query.reload} />;

  return (
    <FlatList
      style={{backgroundColor: ui.colors.background}}
      contentContainerStyle={styles.content}
      data={query.items}
      keyExtractor={item => String(item.id)}
      ListHeaderComponent={header}
      onEndReached={query.loadMore}
      onEndReachedThreshold={0.4}
      refreshControl={<RefreshControl refreshing={query.refreshing} onRefresh={query.refresh} tintColor={ui.primary} colors={[ui.primary]} />}
      ListEmptyComponent={
        <EmptyState
          icon="people-outline"
          title={narrowed ? 'No matching drivers' : 'No drivers yet'}
          description={narrowed ? 'Try a different search or clear the filter.' : 'Drivers added on the web will appear here.'}
          action={narrowed ? <Button title="Clear filters" variant="outline" size="sm" onPress={() => { setSearchInput(''); setFilter({}); }} /> : undefined}
        />
      }
      ListFooterComponent={<ListFooter loadingMore={query.loadingMore} hasMore={query.hasMore} count={query.items.length} />}
      renderItem={({item}) => {
        const account = driverAccountTone(item.status);
        const duty = driverDuty({status: item.status, driverStatus: item.driverStatus, hasVehicle: !!item.assignedVehicle});
        const flag = licenseFlagLabel(licenseState(item.licenseExpiry));
        return (
          <Card onPress={canOpenDetail ? () => nav.navigate('driver-detail', {id: item.id}) : undefined} accessibilityLabel={`Driver ${item.name}`}>
            <View style={styles.row}>
              <Avatar name={item.name} uri={item.profileImage} size={44} />
              <View style={{flex: 1}}>
                <Text style={[styles.name, {color: ui.text}]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.sub, {color: ui.muted}]} numberOfLines={1}>
                  {item.phone || item.email}
                </Text>
              </View>
              {canOpenDetail && <Ionicons name="chevron-forward" size={18} color={ui.muted} />}
            </View>
            <View style={styles.pills}>
              <Pill label={account.label} tone={account.tone} dot />
              {duty && <Pill label={driverDutyTone(duty).label} tone={driverDutyTone(duty).tone} dot />}
              {flag && <Pill label={flag} icon="warning-outline" tone={licenseState(item.licenseExpiry).kind === 'expired' ? 'danger' : 'warning'} />}
            </View>
            <View style={styles.meta}>
              <Ionicons name="car-outline" size={14} color={ui.muted} />
              <Text style={[styles.metaText, {color: ui.muted}]} numberOfLines={1}>
                {item.assignedVehicle ? `${item.assignedVehicle.name} · ${item.assignedVehicle.licensePlate}` : 'No vehicle assigned'}
              </Text>
            </View>
          </Card>
        );
      }}
    />
  );
};

const styles = StyleSheet.create({
  content: {padding: spacing.lg, paddingBottom: TAB_BAR_CLEARANCE},
  count: {fontSize: 12, marginTop: spacing.md, marginBottom: spacing.sm},
  row: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  name: {fontSize: 16, fontWeight: '700'},
  sub: {fontSize: 13, marginTop: 2},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.md},
  meta: {flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm},
  metaText: {fontSize: 12, flex: 1},
});

export default DriversScreen;
