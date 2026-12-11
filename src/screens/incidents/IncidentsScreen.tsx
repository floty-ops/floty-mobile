import React, {useState} from 'react';
import {FlatList, RefreshControl, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  Banner,
  Button,
  Card,
  ChipGroup,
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
import {useDebouncedValue, usePagedQuery, usePolling} from '../../hooks/useData';
import incidentService, {Incident, IncidentSeverity, IncidentStatus} from '../../services/incident.service';
import {usePermissions} from '../../contexts/AccessContext';
import {useHeaderRight, useNavigation} from '../../navigation/NavigationContext';
import {HeaderButton} from '../../navigation/HeaderButton';
import {formatDateTime, titleCase} from '../../utils/format';
import {INCIDENT_SEVERITIES, INCIDENT_SEVERITY_TONE, INCIDENT_STATUS_TONE} from './incidentMeta';

// Same cadence and page size as the web incidents page.
const AUTO_REFRESH_MS = 10000;
const PAGE_SIZE = 10;

type StatusFilter = 'all' | IncidentStatus;
type SeverityFilter = 'all' | IncidentSeverity;

/** Fleet-staff incident list (web /incidents for non-drivers): review, assign and resolve. */
const IncidentsScreen: React.FC = () => {
  const ui = useUi();
  const nav = useNavigation();
  const {allows} = usePermissions();
  const canCreate = allows('incident:create');

  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim(), 300);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [severity, setSeverity] = useState<SeverityFilter>('all');

  const query = usePagedQuery<Incident>(
    async (page, limit) => {
      const response = await incidentService.listIncidents({
        pageNo: page,
        rowsPerPage: limit,
        search: search || undefined,
        status: status === 'all' ? undefined : status,
        severity: severity === 'all' ? undefined : severity,
      });
      return {items: response.incidents || [], total: response.total || 0};
    },
    [search, status, severity],
    PAGE_SIZE,
  );
  usePolling(query.silentRefresh, AUTO_REFRESH_MS);

  useHeaderRight(
    canCreate ? <HeaderButton icon="add" accessibilityLabel="Report incident" onPress={() => nav.navigate('incident-report')} /> : null,
    [canCreate],
  );

  const openCount = query.items.filter(item => item.status === 'open').length;
  const investigatingCount = query.items.filter(item => item.status === 'investigating').length;
  const narrowed = !!search || status !== 'all' || severity !== 'all';

  const header = (
    <View>
      <StatStrip>
        <StatTile label="Total incidents" value={query.total} icon="warning-outline" sub="All records" active={status === 'all'} onPress={() => setStatus('all')} />
        <StatTile label="Open" value={openCount} icon="time-outline" tone="warning" sub="Needs review" active={status === 'open'} onPress={() => setStatus('open')} />
        <StatTile label="Investigating" value={investigatingCount} icon="shield-outline" tone="info" sub="In progress" active={status === 'investigating'} onPress={() => setStatus('investigating')} />
        <StatTile label="Resolved" value={query.items.filter(item => item.status === 'resolved').length} icon="checkmark-circle-outline" tone="success" sub="Fixed" active={status === 'resolved'} onPress={() => setStatus('resolved')} />
        <StatTile label="Closed" value={query.items.filter(item => item.status === 'closed').length} icon="lock-closed-outline" sub="Finished" active={status === 'closed'} onPress={() => setStatus('closed')} />
      </StatStrip>
      <SearchInput value={searchInput} onChangeText={setSearchInput} placeholder="Search incidents" />
      <ChipGroup
        style={styles.chips}
        value={severity}
        onChange={setSeverity}
        options={[{value: 'all' as SeverityFilter, label: 'Any severity'}, ...INCIDENT_SEVERITIES.map(s => ({value: s as SeverityFilter, label: titleCase(s)}))]}
      />
      {!!query.error && query.items.length > 0 && <Banner message={query.error} actionLabel="Retry" onAction={query.reload} />}
    </View>
  );

  if (query.loading && query.items.length === 0) return <LoadingView message="Loading incidents…" />;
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
          icon="warning-outline"
          title={narrowed ? 'No matching incidents' : 'No incidents yet'}
          description={narrowed ? 'Try clearing your search or status filter.' : 'Reported incidents from drivers will show here.'}
          action={
            narrowed ? (
              <Button title="Clear filters" variant="outline" size="sm" onPress={() => { setSearchInput(''); setStatus('all'); setSeverity('all'); }} />
            ) : undefined
          }
        />
      }
      ListFooterComponent={<ListFooter loadingMore={query.loadingMore} hasMore={query.hasMore} count={query.items.length} />}
      renderItem={({item}) => (
        <Card onPress={() => nav.navigate('incident-detail', {id: item.id})} accessibilityLabel={`Incident ${item.incidentID}: ${item.title}`}>
          <View style={styles.top}>
            <Text style={[styles.reference, {color: ui.muted}]}>{item.incidentID}</Text>
            <Text style={[styles.reference, {color: ui.muted}]}>{formatDateTime(item.dateTime)}</Text>
          </View>
          <Text style={[styles.title, {color: ui.text}]} numberOfLines={2}>
            {item.title}
          </Text>
          <View style={styles.pills}>
            <Pill label={titleCase(item.status)} tone={INCIDENT_STATUS_TONE[item.status]} dot />
            <Pill label={titleCase(item.severity)} tone={INCIDENT_SEVERITY_TONE[item.severity]} dot />
            <Pill label={titleCase(item.incidentType)} />
          </View>
          <View style={styles.meta}>
            <Ionicons name="location-outline" size={14} color={ui.muted} />
            <Text style={[styles.metaText, {color: ui.muted}]} numberOfLines={1}>
              {item.location}
            </Text>
          </View>
          <View style={styles.meta}>
            <Ionicons name="person-outline" size={14} color={ui.muted} />
            <Text style={[styles.metaText, {color: ui.muted}]} numberOfLines={1}>
              {item.associatedTo?.name || item.createdBy?.name || 'Unknown'} · {item.assignedTo?.name ? `Assigned to ${item.assignedTo.name}` : 'Unassigned'}
            </Text>
          </View>
        </Card>
      )}
    />
  );
};

const styles = StyleSheet.create({
  content: {padding: spacing.lg, paddingBottom: TAB_BAR_CLEARANCE},
  chips: {paddingTop: spacing.md, paddingBottom: spacing.md},
  top: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4},
  reference: {fontSize: 12, fontWeight: '600'},
  title: {fontSize: 16, fontWeight: '700', lineHeight: 21},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm, marginBottom: 4},
  meta: {flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6},
  metaText: {fontSize: 12, flex: 1},
});

export default IncidentsScreen;
