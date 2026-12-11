import React from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Tone, radius, spacing, useUi} from './tokens';
import {initials} from '../../utils/format';

export function Card({
  children,
  style,
  onPress,
  padded = true,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padded?: boolean;
  accessibilityLabel?: string;
}) {
  const ui = useUi();
  const base = [
    styles.card,
    padded && styles.cardPadded,
    {backgroundColor: ui.surface, borderColor: ui.hairline},
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      android_ripple={{color: `${ui.primary}14`}}
      style={({pressed}) => [base, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

export function Pill({
  label,
  tone = 'neutral',
  icon,
  dot,
  style,
}: {
  label: string;
  tone?: Tone;
  icon?: string;
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const ui = useUi();
  const t = ui.tone(tone);
  return (
    <View style={[styles.pill, {backgroundColor: t.bg}, style]}>
      {dot && <View style={[styles.dot, {backgroundColor: t.solid}]} />}
      {icon && <Ionicons name={icon} size={12} color={t.fg} />}
      <Text style={[styles.pillText, {color: t.fg}]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'destructive' | 'secondary';

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  size = 'md',
  style,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: string;
  loading?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const ui = useUi();
  const palette: Record<ButtonVariant, {bg: string; fg: string; border: string}> = {
    primary: {bg: ui.primary, fg: '#ffffff', border: ui.primary},
    destructive: {bg: '#dc2626', fg: '#ffffff', border: '#dc2626'},
    secondary: {bg: ui.colors.secondary, fg: '#ffffff', border: ui.colors.secondary},
    outline: {bg: 'transparent', fg: ui.text, border: ui.hairline},
    ghost: {bg: 'transparent', fg: ui.primary, border: 'transparent'},
  };
  const p = palette[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{disabled: !!inactive, busy: !!loading}}
      style={({pressed}) => [
        styles.button,
        size === 'sm' && styles.buttonSm,
        {backgroundColor: p.bg, borderColor: p.border},
        inactive && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={p.fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={size === 'sm' ? 15 : 18} color={p.fg} />}
          <Text style={[styles.buttonText, size === 'sm' && styles.buttonTextSm, {color: p.fg}]} numberOfLines={1}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  color,
  size = 20,
  style,
  disabled,
}: {
  icon: string;
  onPress: () => void;
  accessibilityLabel: string;
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  const ui = useUi();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({pressed}) => [styles.iconButton, {borderColor: ui.hairline}, disabled && styles.disabled, pressed && styles.pressed, style]}>
      <Ionicons name={icon} size={size} color={color || ui.text} />
    </Pressable>
  );
}

export function SectionTitle({
  title,
  subtitle,
  right,
  style,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const ui = useUi();
  return (
    <View style={[styles.sectionTitle, style]}>
      <View style={{flex: 1}}>
        <Text style={[styles.sectionTitleText, {color: ui.text}]}>{title}</Text>
        {!!subtitle && <Text style={[styles.sectionSubtitle, {color: ui.muted}]}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

/** Label/value row for detail screens (web "Fact" rows). */
export function InfoRow({
  label,
  value,
  icon,
  last,
  valueStyle,
}: {
  label: string;
  value?: React.ReactNode;
  icon?: string;
  last?: boolean;
  valueStyle?: StyleProp<TextStyle>;
}) {
  const ui = useUi();
  return (
    <View style={[styles.infoRow, !last && {borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: ui.hairline}]}>
      {icon && <Ionicons name={icon} size={16} color={ui.muted} style={styles.infoIcon} />}
      <Text style={[styles.infoLabel, {color: ui.muted}]}>{label}</Text>
      <View style={styles.infoValueWrap}>
        {typeof value === 'string' || typeof value === 'number' || value === undefined || value === null ? (
          <Text style={[styles.infoValue, {color: ui.text}, valueStyle]} selectable>
            {value === undefined || value === null || value === '' ? '—' : String(value)}
          </Text>
        ) : (
          value
        )}
      </View>
    </View>
  );
}

export function Avatar({name, uri, size = 36, tone = 'neutral'}: {name?: string; uri?: string; size?: number; tone?: 'neutral' | 'primary'}) {
  const ui = useUi();
  const dimension = {width: size, height: size, borderRadius: size / 2};
  if (uri) return <Image source={{uri}} style={dimension} />;
  const bg = tone === 'primary' ? ui.primary : ui.subtle;
  const fg = tone === 'primary' ? '#ffffff' : ui.text;
  return (
    <View style={[dimension, styles.avatar, {backgroundColor: bg, borderColor: ui.hairline}]}>
      <Text style={{color: fg, fontWeight: '700', fontSize: Math.max(10, size * 0.34)}}>{initials(name)}</Text>
    </View>
  );
}

export function Divider({style}: {style?: StyleProp<ViewStyle>}) {
  const ui = useUi();
  return <View style={[{height: StyleSheet.hairlineWidth, backgroundColor: ui.hairline}, style]} />;
}

const styles = StyleSheet.create({
  card: {borderWidth: 1, borderRadius: radius.lg, marginBottom: spacing.md, overflow: 'hidden'},
  cardPadded: {padding: spacing.lg},
  pressed: {opacity: 0.75},
  disabled: {opacity: 0.5},
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  dot: {width: 6, height: 6, borderRadius: 3},
  pillText: {fontSize: 11, fontWeight: '600'},
  button: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  buttonSm: {minHeight: 36, paddingHorizontal: spacing.md, borderRadius: radius.sm},
  buttonText: {fontSize: 15, fontWeight: '700'},
  buttonTextSm: {fontSize: 13},
  iconButton: {width: 40, height: 40, borderRadius: radius.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  sectionTitle: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.sm},
  sectionTitleText: {fontSize: 16, fontWeight: '700'},
  sectionSubtitle: {fontSize: 12, marginTop: 2},
  infoRow: {flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 11, gap: spacing.sm},
  infoIcon: {marginTop: 1},
  infoLabel: {fontSize: 13, width: 112},
  infoValueWrap: {flex: 1, alignItems: 'flex-end'},
  infoValue: {fontSize: 14, fontWeight: '600', textAlign: 'right'},
  avatar: {alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth},
});
