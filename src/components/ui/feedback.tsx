import React from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Button} from './primitives';
import {Tone, radius, spacing, useUi} from './tokens';

export function LoadingView({message}: {message?: string}) {
  const ui = useUi();
  return (
    <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={message || 'Loading'}>
      <ActivityIndicator size="large" color={ui.primary} />
      {!!message && <Text style={[styles.centerText, {color: ui.muted}]}>{message}</Text>}
    </View>
  );
}

export function EmptyState({
  icon = 'file-tray-outline',
  title,
  description,
  action,
  tone = 'neutral',
}: {
  icon?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  tone?: Tone;
}) {
  const ui = useUi();
  const t = ui.tone(tone);
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, {backgroundColor: t.bg}]}>
        <Ionicons name={icon} size={28} color={t.fg} />
      </View>
      <Text style={[styles.emptyTitle, {color: ui.text}]}>{title}</Text>
      {!!description && <Text style={[styles.emptyDescription, {color: ui.muted}]}>{description}</Text>}
      {!!action && <View style={styles.emptyAction}>{action}</View>}
    </View>
  );
}

/** Full-screen error with a retry, for when the primary data of a screen failed to load. */
export function ErrorState({message, onRetry}: {message: string; onRetry?: () => void}) {
  return (
    <EmptyState
      icon="cloud-offline-outline"
      tone="danger"
      title="Couldn't load this page"
      description={message}
      action={onRetry ? <Button title="Try again" icon="refresh" variant="outline" size="sm" onPress={onRetry} /> : undefined}
    />
  );
}

/** Inline banner for partial failures or notices above content. */
export function Banner({
  message,
  tone = 'danger',
  icon,
  actionLabel,
  onAction,
}: {
  message: string;
  tone?: Tone;
  icon?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const ui = useUi();
  const t = ui.tone(tone);
  return (
    <View style={[styles.banner, {backgroundColor: t.bg}]} accessibilityRole="alert">
      <Ionicons name={icon || (tone === 'danger' ? 'alert-circle' : 'information-circle')} size={18} color={t.fg} />
      <Text style={[styles.bannerText, {color: t.fg}]}>{message}</Text>
      {!!actionLabel && !!onAction && (
        <Text onPress={onAction} style={[styles.bannerAction, {color: t.fg}]} accessibilityRole="button">
          {actionLabel}
        </Text>
      )}
    </View>
  );
}

/** Footer for infinite lists: spinner while fetching the next page, end marker when done. */
export function ListFooter({loadingMore, hasMore, count}: {loadingMore: boolean; hasMore: boolean; count: number}) {
  const ui = useUi();
  if (loadingMore) return <ActivityIndicator style={styles.footer} color={ui.primary} />;
  if (!hasMore && count > 0) {
    return <Text style={[styles.footerText, {color: ui.muted}]}>Showing all {count}</Text>;
  }
  return <View style={styles.footer} />;
}

const styles = StyleSheet.create({
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xl},
  centerText: {fontSize: 14, textAlign: 'center'},
  empty: {alignItems: 'center', paddingVertical: 48, paddingHorizontal: spacing.xl},
  emptyIcon: {width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md},
  emptyTitle: {fontSize: 17, fontWeight: '700', textAlign: 'center'},
  emptyDescription: {fontSize: 14, textAlign: 'center', marginTop: 6, lineHeight: 20},
  emptyAction: {marginTop: spacing.lg},
  banner: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.md},
  bannerText: {flex: 1, fontSize: 13, lineHeight: 18},
  bannerAction: {fontSize: 13, fontWeight: '700'},
  footer: {paddingVertical: spacing.xl},
  footerText: {textAlign: 'center', fontSize: 12, paddingVertical: spacing.xl},
});
