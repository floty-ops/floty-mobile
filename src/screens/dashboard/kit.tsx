// Mobile versions of the web dashboard's building blocks: panelClass, PanelHeader, Legend,
// CountUp, proportional bars and skeletons (floty-frontend-new/components/ui/surface.tsx,
// components/dashboard/count-up.tsx, operations-dashboard.tsx).
import React, {useEffect, useRef, useState} from 'react';
import {AccessibilityInfo, Animated, Easing, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {panelShadow, radius, spacing, tabular, useUi} from '../../components/ui';

export const number = (value: number) => Math.round(value).toLocaleString();

/** Animates a figure from its previous value (web CountUp); jumps straight there with reduce motion. */
export function useCountUp(value: number, duration = 700): number {
  // Starts at 0 so the first figures count up from nothing, like the web.
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    let frame = 0;
    let cancelled = false;
    const start = from.current;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduce => {
        if (cancelled) return;
        if (reduce || start === value) {
          from.current = value;
          setShown(value);
          return;
        }
        const began = Date.now();
        const tick = () => {
          const t = Math.min(1, (Date.now() - began) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          const next = start + (value - start) * eased;
          from.current = next;
          setShown(next);
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [value, duration]);
  return shown;
}

export function CountUp({value, format = number, style}: {value: number; format?: (value: number) => string; style?: any}) {
  const shown = useCountUp(value);
  return <Text style={[tabular, style]}>{format(shown)}</Text>;
}

export function Panel({children, style}: {children: React.ReactNode; style?: StyleProp<ViewStyle>}) {
  const ui = useUi();
  return (
    <View style={[styles.panel, {backgroundColor: ui.surface, borderColor: ui.hairline}, panelShadow(ui.isDark), style]}>
      {children}
    </View>
  );
}

export function PanelHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  const ui = useUi();
  return (
    <View style={styles.panelHeader}>
      <View style={{flex: 1}}>
        <Text style={[styles.panelTitle, {color: ui.text}]}>{title}</Text>
        {!!description && <Text style={[styles.panelDescription, {color: ui.muted}]}>{description}</Text>}
      </View>
      {action}
    </View>
  );
}

/** "Attendance ↗" style link to the module's own page (web PanelLink). */
export function PanelLink({label, onPress}: {label: string; onPress?: () => void}) {
  const ui = useUi();
  if (!onPress) return null;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="link"
      accessibilityLabel={`Open ${label.toLowerCase()}`}
      style={({pressed}) => [styles.panelLink, pressed && {opacity: 0.6}]}>
      <Text style={[styles.panelLinkText, {color: ui.muted}]}>{label}</Text>
      <Ionicons name="arrow-forward" size={13} color={ui.muted} style={{transform: [{rotate: '-45deg'}]}} />
    </Pressable>
  );
}

export function Dot({color, size = 7}: {color: string; size?: number}) {
  return <View style={{width: size, height: size, borderRadius: size / 2, backgroundColor: color}} />;
}

export function Legend({color, label, value}: {color: string; label: string; value?: number | string}) {
  const ui = useUi();
  return (
    <View style={styles.legend}>
      <Dot color={color} />
      <Text style={[styles.legendText, {color: ui.muted}]}>{label}</Text>
      {value !== undefined &&
        (typeof value === 'number' ? (
          <CountUp value={value} style={[styles.legendText, {color: ui.text, fontWeight: '600'}]} />
        ) : (
          <Text style={[styles.legendText, tabular, {color: ui.text, fontWeight: '600'}]}>{value}</Text>
        ))}
    </View>
  );
}

export function LegendRow({children, style}: {children: React.ReactNode; style?: StyleProp<ViewStyle>}) {
  return <View style={[styles.legendRow, style]}>{children}</View>;
}

/** Horizontal bar split into proportional coloured parts (web stacked progress bars). */
export function SegmentBar({
  parts,
  height = 8,
  widthPercent = 100,
  accessibilityLabel,
}: {
  parts: {value: number; color: string}[];
  height?: number;
  widthPercent?: number;
  accessibilityLabel?: string;
}) {
  const ui = useUi();
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  return (
    <View
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
      style={[styles.bar, {height, borderRadius: height / 2, backgroundColor: ui.track, width: `${widthPercent}%`}]}>
      {total > 0 &&
        parts.map((part, index) =>
          part.value > 0 ? <View key={index} style={{flex: part.value, backgroundColor: part.color, marginLeft: index ? 1 : 0}} /> : null,
        )}
    </View>
  );
}

/** One filled track; `ratio` is 0..1. */
export function Meter({ratio, color, height = 6}: {ratio: number; color: string; height?: number}) {
  const ui = useUi();
  const width = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(width, {toValue: Math.max(0, Math.min(1, ratio)), duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: false}).start();
  }, [ratio, width]);
  return (
    <View style={[styles.bar, {height, borderRadius: height / 2, backgroundColor: ui.track}]}>
      <Animated.View
        style={{
          height,
          borderRadius: height / 2,
          backgroundColor: color,
          width: width.interpolate({inputRange: [0, 1], outputRange: ['0%', '100%']}),
        }}
      />
    </View>
  );
}

/** Pulsing placeholder block (web Skeleton). */
export function Skeleton({width = '100%', height = 14, style}: {width?: number | `${number}%`; height?: number; style?: StyleProp<ViewStyle>}) {
  const ui = useUi();
  const opacity = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {toValue: 1, duration: 700, useNativeDriver: true}),
        Animated.timing(opacity, {toValue: 0.5, duration: 700, useNativeDriver: true}),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return <Animated.View style={[{width, height, borderRadius: 6, backgroundColor: ui.track, opacity}, style]} />;
}

/**
 * Cells separated by hairlines inside one panel (web `gap-px bg-border` grids). Children marked
 * `full` take a whole row; others pair up two per row.
 */
export function CellGrid({cells}: {cells: {key: string; full?: boolean; node: React.ReactNode}[]}) {
  const ui = useUi();
  const rows: {key: string; items: typeof cells}[] = [];
  let pending: (typeof cells)[number] | null = null;
  for (const cell of cells) {
    if (cell.full) {
      rows.push({key: cell.key, items: [cell]});
      continue;
    }
    if (pending) {
      rows.push({key: `${pending.key}-${cell.key}`, items: [pending, cell]});
      pending = null;
    } else {
      pending = cell;
    }
  }
  if (pending) rows.push({key: pending.key, items: [pending]});
  return (
    <View>
      {rows.map((row, index) => (
        <View key={row.key} style={[styles.cellRow, index > 0 && {borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: ui.hairline}]}>
          {row.items.map((item, i) => (
            <View key={item.key} style={[styles.cell, i > 0 && {borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: ui.hairline}]}>
              {item.node}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {borderWidth: 1, borderRadius: radius.lg, marginBottom: spacing.lg, overflow: 'visible'},
  panelHeader: {flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md},
  panelTitle: {fontSize: 15, fontWeight: '700', letterSpacing: -0.15},
  panelDescription: {fontSize: 12, lineHeight: 17, marginTop: 3},
  panelLink: {flexDirection: 'row', alignItems: 'center', gap: 3, paddingTop: 2},
  panelLinkText: {fontSize: 12, fontWeight: '600'},
  legendRow: {flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4},
  legend: {flexDirection: 'row', alignItems: 'center', gap: 5},
  legendText: {fontSize: 11},
  bar: {flexDirection: 'row', overflow: 'hidden'},
  cellRow: {flexDirection: 'row'},
  cell: {flex: 1, minWidth: 0},
});
