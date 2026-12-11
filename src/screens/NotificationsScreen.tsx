import React, {useCallback, useEffect, useState} from 'react';
import {Alert as RNAlert, FlatList, RefreshControl, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {useAuth} from '../contexts/AuthContext';
import {alertService, Alert as AlertData, AlertSeverity, AlertStatus, AlertType} from '../services/alert.service';
import {Card, EmptyState, ListFooter, LoadingView, Pill, TAB_BAR_CLEARANCE, Tone, panelShadow, radius, spacing, tabular, useUi} from '../components/ui';

const PAGE_SIZE = 20;

const SEVERITY_TONE: Record<AlertSeverity, Tone> = {critical: 'danger', high: 'danger', medium: 'warning', low: 'success'};
const STATUS_TONE: Record<AlertStatus, Tone> = {active: 'danger', acknowledged: 'warning', resolved: 'success', dismissed: 'neutral'};

const TYPE_ICON: Record<AlertType, string> = {
  geofence: 'location-outline',
  rule: 'warning-outline',
  maintenance: 'construct-outline',
  system: 'information-circle-outline',
  other: 'car-outline',
};

const title = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

// Like the web: the API sends UTC timestamps, shown in the device's timezone.
const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown time';
  return new Intl.DateTimeFormat('en-US', {year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'}).format(date);
};

const NotificationsScreen: React.FC = () => {
  const ui = useUi();
  const {user} = useAuth();
  const clientId = user?.clientId ? Number(user.clientId) : null;

  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(async () => {
    if (clientId) setUnread(await alertService.getUnreadCount(clientId));
  }, [clientId]);

  const fetchPage = useCallback(
    async (next: number) => {
      if (!clientId) {
        setAlerts([]);
        setLoading(false);
        return;
      }
      if (next > 1) setLoadingMore(true);
      try {
        const response = await alertService.getAlerts({clientId, page: next, limit: PAGE_SIZE});
        const rows = response.data || [];
        setAlerts(prev => (next === 1 ? rows : [...prev, ...rows]));
        setPage(next);
        setTotal(response.total || 0);
        setHasMore(next < (response.totalPages || 0));
        if (next === 1) await refreshUnread();
      } catch (error) {
        console.error('Error fetching alerts:', error);
        if (next === 1) {
          setAlerts([]);
          setUnread(0);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [clientId, refreshUnread],
  );

  useEffect(() => {
    setLoading(true);
    fetchPage(1);
  }, [fetchPage]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPage(1);
    setRefreshing(false);
  };

  const loadMore = () => {
    if (!loadingMore && hasMore && !loading) fetchPage(page + 1);
  };

  // Tapping an unread (active) alert acknowledges it.
  const acknowledge = async (alert: AlertData) => {
    if (alert.status !== 'active') return;
    try {
      await alertService.updateAlertStatus(alert.id, 'acknowledged');
      setAlerts(prev => prev.map(item => (item.id === alert.id ? {...item, status: 'acknowledged'} : item)));
      await refreshUnread();
    } catch (error) {
      console.error('Error updating alert status:', error);
      RNAlert.alert('Error', 'Failed to update alert status');
    }
  };

  if (loading) return <LoadingView message="Loading alerts..." />;

  const highCount = alerts.filter(a => a.severity === 'high' || a.severity === 'critical').length;
  const mediumCount = alerts.filter(a => a.severity === 'medium').length;
  const resolvedCount = alerts.filter(a => a.status === 'resolved').length;

  const summary = (
    <View style={[styles.summary, {backgroundColor: ui.surface, borderColor: ui.hairline}, panelShadow(ui.isDark)]}>
      <View style={styles.summaryTop}>
        <View>
          <Text style={[styles.summaryLabel, {color: ui.muted}]}>Total alerts</Text>
          <Text style={[styles.summaryValue, tabular, {color: ui.text}]}>{total.toLocaleString()}</Text>
        </View>
        {unread > 0 && <Pill label={`${unread.toLocaleString()} unread`} tone="danger" dot />}
      </View>
      <View style={[styles.summaryCells, {borderTopColor: ui.hairline}]}>
        <SummaryCell label="High / critical" value={highCount} tone="danger" />
        <SummaryCell label="Medium" value={mediumCount} tone="warning" divider />
        <SummaryCell label="Resolved" value={resolvedCount} tone="success" divider />
      </View>
    </View>
  );

  return (
    <FlatList
      style={{backgroundColor: ui.background}}
      data={alerts}
      keyExtractor={alert => String(alert.id)}
      contentContainerStyle={[styles.list, !alerts.length && styles.listEmpty]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[ui.primary]} tintColor={ui.primary} />}
      onEndReached={loadMore}
      onEndReachedThreshold={0.4}
      ListHeaderComponent={summary}
      ListEmptyComponent={
        <EmptyState icon="notifications-outline" title="No notifications" description="You're all caught up! Check back later for updates." />
      }
      ListFooterComponent={<ListFooter loadingMore={loadingMore} hasMore={hasMore} count={alerts.length} />}
      renderItem={({item}) => <AlertRow alert={item} onPress={() => acknowledge(item)} />}
    />
  );
};

function SummaryCell({label, value, tone, divider}: {label: string; value: number; tone: Tone; divider?: boolean}) {
  const ui = useUi();
  const t = ui.tone(tone);
  return (
    <View style={[styles.cell, divider && {borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: ui.hairline}]}>
      <View style={styles.cellLabelRow}>
        <View style={[styles.dot, {backgroundColor: t.solid}]} />
        <Text style={[styles.cellLabel, {color: ui.muted}]} numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text style={[styles.cellValue, tabular, {color: ui.text}]}>{value.toLocaleString()}</Text>
    </View>
  );
}

function AlertRow({alert, onPress}: {alert: AlertData; onPress: () => void}) {
  const ui = useUi();
  const severity = ui.tone(SEVERITY_TONE[alert.severity] || 'neutral');
  const unread = alert.status === 'active';
  return (
    <Card
      onPress={unread ? onPress : undefined}
      accessibilityLabel={`${unread ? 'Unread alert' : 'Alert'}: ${alert.title}${unread ? '. Tap to acknowledge' : ''}`}
      style={[styles.card, unread && {borderLeftWidth: 3, borderLeftColor: severity.solid}]}>
      <View style={styles.row}>
        <View style={[styles.icon, {backgroundColor: severity.bg}]}>
          <Ionicons name={TYPE_ICON[alert.type] || 'car-outline'} size={19} color={severity.fg} />
        </View>
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, {color: ui.text, fontWeight: unread ? '700' : '600'}]} numberOfLines={2}>
              {alert.title}
            </Text>
            {unread && <View style={[styles.unreadDot, {backgroundColor: severity.solid}]} />}
          </View>
          <Text style={[styles.time, {color: ui.muted}]}>{formatDate(alert.createdAt)}</Text>
        </View>
      </View>

      {!!alert.message && <Text style={[styles.message, {color: ui.muted}]}>{alert.message}</Text>}

      <View style={styles.footer}>
        <Pill label={title(alert.status)} tone={STATUS_TONE[alert.status] || 'neutral'} />
        <Pill label={title(alert.severity)} tone={SEVERITY_TONE[alert.severity] || 'neutral'} />
        {alert.vehicle && <Meta icon="car-outline" text={alert.vehicle.licensePlate} />}
        {alert.driver && <Meta icon="person-outline" text={alert.driver.name} />}
      </View>
    </Card>
  );
}

function Meta({icon, text}: {icon: string; text: string}) {
  const ui = useUi();
  return (
    <View style={styles.meta}>
      <Ionicons name={icon} size={12} color={ui.muted} />
      <Text style={[styles.metaText, {color: ui.muted}]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {padding: spacing.lg, paddingBottom: TAB_BAR_CLEARANCE},
  listEmpty: {flexGrow: 1},
  summary: {borderWidth: 1, borderRadius: radius.lg, marginBottom: spacing.lg},
  summaryTop: {flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', padding: spacing.lg},
  summaryLabel: {fontSize: 12, fontWeight: '500'},
  summaryValue: {fontSize: 28, fontWeight: '700', letterSpacing: -0.5, marginTop: 2},
  summaryCells: {flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth},
  cell: {flex: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.md},
  cellLabelRow: {flexDirection: 'row', alignItems: 'center', gap: 5},
  dot: {width: 7, height: 7, borderRadius: 4},
  cellLabel: {fontSize: 11, flexShrink: 1},
  cellValue: {fontSize: 17, fontWeight: '700', marginTop: 4},
  card: {marginBottom: spacing.sm},
  row: {flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md},
  icon: {width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  body: {flex: 1, minWidth: 0},
  titleRow: {flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm},
  title: {flex: 1, fontSize: 14, lineHeight: 19},
  unreadDot: {width: 8, height: 8, borderRadius: 4, marginTop: 6},
  time: {fontSize: 12, marginTop: 2},
  message: {fontSize: 13, lineHeight: 19, marginTop: spacing.sm},
  footer: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md},
  meta: {flexDirection: 'row', alignItems: 'center', gap: 4},
  metaText: {fontSize: 12},
});

export default NotificationsScreen;
