import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Tone, radius, spacing, useUi} from './tokens';

/** Mobile counterpart of the web StatTile: tappable when it doubles as a filter. */
export function StatTile({
  label,
  value,
  icon,
  sub,
  tone = 'neutral',
  active,
  onPress,
  width = 148,
}: {
  label: string;
  value: number | string;
  icon?: string;
  sub?: string;
  tone?: Tone;
  active?: boolean;
  onPress?: () => void;
  width?: number | `${number}%`;
}) {
  const ui = useUi();
  const t = ui.tone(tone);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={onPress ? {selected: !!active} : undefined}
      accessibilityLabel={`${label}: ${value}`}
      style={({pressed}) => [
        styles.tile,
        {width, backgroundColor: ui.surface, borderColor: active ? ui.primary : ui.hairline},
        active && {borderWidth: 1.5},
        pressed && {opacity: 0.8},
      ]}>
      <View style={styles.tileTop}>
        <Text style={[styles.label, {color: ui.muted}]} numberOfLines={1}>
          {label}
        </Text>
        {icon && (
          <View style={[styles.icon, {backgroundColor: t.bg}]}>
            <Ionicons name={icon} size={15} color={t.fg} />
          </View>
        )}
      </View>
      <Text style={[styles.value, {color: ui.text}]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {!!sub && (
        <Text style={[styles.sub, {color: ui.muted}]} numberOfLines={1}>
          {sub}
        </Text>
      )}
    </Pressable>
  );
}

/** Horizontally scrolling strip of stat tiles (web StatStrip). */
export function StatStrip({children}: {children: React.ReactNode}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {children}
    </ScrollView>
  );
}

/** Two-column wrapping grid of stat tiles for dashboards. */
export function StatGrid({children}: {children: React.ReactNode}) {
  return <View style={styles.grid}>{children}</View>;
}

const styles = StyleSheet.create({
  tile: {borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, minHeight: 92},
  tileTop: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm},
  label: {fontSize: 12, fontWeight: '600', flex: 1},
  icon: {width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center'},
  value: {fontSize: 24, fontWeight: '800', marginTop: 8},
  sub: {fontSize: 11, marginTop: 2},
  strip: {gap: spacing.sm, paddingBottom: spacing.md},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md},
});
