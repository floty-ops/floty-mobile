import React, {useCallback, useState} from 'react';
import {FlatList, RefreshControl, StyleSheet, Text, View} from 'react-native';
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
import complaintService, {Complaint, ComplaintPriority, ComplaintStats, ComplaintStatus} from '../../services/complaint.service';
import {usePermissions} from '../../contexts/AccessContext';
import {useAuth} from '../../contexts/AuthContext';
import {isPlatformStaffUser} from '../../access/platform';
import {useHeaderRight, useNavigation} from '../../navigation/NavigationContext';
import {HeaderButton} from '../../navigation/HeaderButton';
import {formatDateTime, formatRelative, titleCase} from '../../utils/format';
import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUS_LABEL,
  PRIORITY_TONE,
  STATUS_TONE,
  complaintHandlerLabel,
} from './complaintMeta';

const AUTO_REFRESH_MS = 10000;
const PAGE_SIZE = 10;

type StatusFilter = 'all' | ComplaintStatus;
type PriorityFilter = 'all' | ComplaintPriority;

const QueriesScreen: React.FC = () => {
  const ui = useUi();
  const nav = useNavigation();
  const {user} = useAuth();
  const {allows} = usePermissions();
  const isStaff = isPlatformStaffUser(user);
  const canCreate = allows('complaint:create');

  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim(), 300);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [priority, setPriority] = useState<PriorityFilter>('all');
  const [stats, setStats] = useState<ComplaintStats | null>(null);

  const query = usePagedQuery<Complaint>(
    async (page, limit) => {
      const [response, nextStats] = await Promise.all([
        complaintService.getComplaints({
          search: search || undefined,
          status: status === 'all' ? undefined : status,
          priority: priority === 'all' ? undefined : priority,
          page,
          limit,
        }),
        page === 1 ? complaintService.getStats().catch(() => null) : Promise.resolve(null),
      ]);
      if (nextStats) setStats(nextStats);
      return {items: response.data || [], total: response.total || 0};
    },
    [search, status, priority],
    PAGE_SIZE,
  );

  usePolling(query.silentRefresh, AUTO_REFRESH_MS);

  useHeaderRight(
    canCreate ? <HeaderButton icon="add" accessibilityLabel="New request" onPress={() => nav.navigate('query-new')} /> : null,
    [canCreate],
  );

  const narrowed = !!search || status !== 'all' || priority !== 'all';
  const clearFilters = useCallback(() => {
    setSearchInput('');
    setStatus('all');
    setPriority('all');
  }, []);

  const header = (
    <View>
      {stats && (
        <StatStrip>
          <StatTile label="All requests" value={stats.total} icon="file-tray-full-outline" sub="Show all" active={status === 'all'} onPress={() => setStatus('all')} />
          <StatTile label="Open" value={stats.open} icon="ellipse-outline" tone="info" sub="Waiting to be picked up" active={status === 'open'} onPress={() => setStatus('open')} />
          <StatTile label="In progress" value={stats.inProgress} icon="timer-outline" tone="violet" sub="Being worked on" active={status === 'in_progress'} onPress={() => setStatus('in_progress')} />
          <StatTile label="Pending" value={stats.pending} icon="time-outline" tone="warning" sub="Waiting on information" active={status === 'pending'} onPress={() => setStatus('pending')} />
          <StatTile label="Resolved" value={stats.resolved} icon="checkmark-circle-outline" tone="success" sub="Fixed, not yet closed" active={status === 'resolved'} onPress={() => setStatus('resolved')} />
          <StatTile label="Closed" value={stats.closed} icon="lock-closed-outline" sub="Finished" active={status === 'closed'} onPress={() => setStatus('closed')} />
        </StatStrip>
      )}
      <SearchInput value={searchInput} onChangeText={setSearchInput} placeholder="Search by title or reference" />
      <ChipGroup
        style={styles.chips}
        value={priority}
        onChange={setPriority}
        options={[{value: 'all' as PriorityFilter, label: 'Any priority'}, ...COMPLAINT_PRIORITIES.map(p => ({value: p as PriorityFilter, label: titleCase(p)}))]}
      />
      {!!query.error && query.items.length > 0 && <Banner message={query.error} actionLabel="Retry" onAction={query.reload} />}
      <Text style={[styles.count, {color: ui.muted}]}>
        {query.total} {query.total === 1 ? 'request' : 'requests'}
        {narrowed ? ' match your filters' : ''}
      </Text>
    </View>
  );

  if (query.loading && query.items.length === 0) return <LoadingView message="Loading requests…" />;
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
        narrowed ? (
          <EmptyState
            icon="search-outline"
            title="No matching requests"
            description="Try a different search or clear your filters."
            action={<Button title="Clear filters" variant="outline" size="sm" onPress={clearFilters} />}
          />
        ) : (
          <EmptyState
            icon="ticket-outline"
            title="No requests yet"
            description="Raise a request whenever you need help from your support team."
            action={canCreate ? <Button title="New request" icon="add" size="sm" onPress={() => nav.navigate('query-new')} /> : undefined}
          />
        )
      }
      ListFooterComponent={<ListFooter loadingMore={query.loadingMore} hasMore={query.hasMore} count={query.items.length} />}
      renderItem={({item}) => (
        <ComplaintCard complaint={item} showClient={isStaff} onPress={() => nav.navigate('query-detail', {id: item.id})} />
      )}
    />
  );
};

function ComplaintCard({complaint, showClient, onPress}: {complaint: Complaint; showClient: boolean; onPress: () => void}) {
  const ui = useUi();
  const handler = complaintHandlerLabel(complaint);
  const updated = complaint.updatedAt || complaint.createdAt;
  return (
    <Card onPress={onPress} accessibilityLabel={`Request ${complaint.reference}: ${complaint.title}`}>
      <View style={styles.cardTop}>
        <Text style={[styles.reference, {color: ui.muted}]}>{complaint.reference}</Text>
        <Text style={[styles.updated, {color: ui.muted}]}>{formatRelative(updated)}</Text>
      </View>
      <Text style={[styles.title, {color: ui.text}]} numberOfLines={2}>
        {complaint.title}
      </Text>
      <View style={styles.pills}>
        <Pill label={COMPLAINT_STATUS_LABEL[complaint.status] ?? titleCase(complaint.status)} tone={STATUS_TONE[complaint.status]} dot />
        <Pill label={titleCase(complaint.priority)} tone={PRIORITY_TONE[complaint.priority]} />
        {complaint.escalatedToFloty && <Pill label="Escalated" icon="arrow-up" />}
      </View>
      <Text style={[styles.meta, {color: ui.muted}]} numberOfLines={1}>
        {[showClient ? complaint.client?.name : null, complaint.createdBy?.name, handler ? `Handled by ${handler}` : null]
          .filter(Boolean)
          .join(' · ') || `Raised ${formatDateTime(complaint.createdAt)}`}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {padding: spacing.lg, paddingBottom: TAB_BAR_CLEARANCE},
  chips: {paddingTop: spacing.md},
  count: {fontSize: 12, marginTop: spacing.md, marginBottom: spacing.sm},
  cardTop: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4},
  reference: {fontSize: 12, fontWeight: '600'},
  updated: {fontSize: 12},
  title: {fontSize: 16, fontWeight: '700', lineHeight: 21},
  pills: {flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm},
  meta: {fontSize: 12, marginTop: spacing.sm},
});

export default QueriesScreen;
