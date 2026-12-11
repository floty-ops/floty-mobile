import {useMemo} from 'react';
import {Platform, ViewStyle} from 'react-native';
import {useTheme} from '../../contexts/ThemeContext';

/** Semantic tones shared by pills, stat tiles and banners (match the web's tailwind tones). */
export type Tone = 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'violet';

const TONES: Record<Tone, {fg: string; fgDark: string; bg: string}> = {
  neutral: {fg: '#475569', fgDark: '#cbd5e1', bg: '#64748b'},
  primary: {fg: '#911403', fgDark: '#fca5a5', bg: '#911403'},
  info: {fg: '#0369a1', fgDark: '#7dd3fc', bg: '#0ea5e9'},
  success: {fg: '#047857', fgDark: '#6ee7b7', bg: '#10b981'},
  warning: {fg: '#b45309', fgDark: '#fcd34d', bg: '#f59e0b'},
  danger: {fg: '#be123c', fgDark: '#fda4af', bg: '#f43f5e'},
  violet: {fg: '#6d28d9', fgDark: '#c4b5fd', bg: '#8b5cf6'},
};

/** Solid chart / bar colours (web tailwind emerald-500, amber-500, rose-500, sky-500, zinc). */
export const CHART = {
  emerald: '#10b981',
  amber: '#f59e0b',
  rose: '#f43f5e',
  sky: '#0ea5e9',
  zinc: '#a1a1aa',
  zincLight: '#d4d4d8',
  zincDark: '#52525b',
};

/**
 * Design tokens derived from the app theme, mirroring the web surfaces:
 * - `hairline` is the web `border-border/70` used around panels and between rows;
 * - `subtle` is the web `bg-muted/40` used for tracks, pressed rows and read-only inputs;
 * - `primaryInk` is the web `--primary-ink`: brand red for text, lightened on dark backgrounds.
 */
export function useUi() {
  const {colors, isDark} = useTheme();
  return useMemo(() => {
    const tone = (name: Tone) => {
      const t = TONES[name];
      return {fg: isDark ? t.fgDark : t.fg, bg: `${t.bg}${isDark ? '33' : '1A'}`, solid: t.bg};
    };
    return {
      colors,
      isDark,
      tone,
      background: colors.background,
      hairline: isDark ? '#535958' : '#dadddc',
      surface: colors.card,
      subtle: isDark ? '#2c302f' : '#f4f5f5',
      track: isDark ? '#454a49' : '#eceeee',
      text: colors.foreground,
      muted: colors.mutedForeground,
      primary: colors.primary,
      primaryInk: isDark ? '#c27e74' : colors.primary,
      danger: isDark ? '#f87171' : '#dc2626',
      inputBorder: colors.input,
      neutralBar: isDark ? CHART.zincDark : CHART.zincLight,
    };
  }, [colors, isDark]);
}

export type Ui = ReturnType<typeof useUi>;

export const spacing = {xs: 4, sm: 8, md: 12, lg: 16, xl: 24};
export const radius = {sm: 8, md: 12, lg: 16, xl: 20, pill: 999};
/** Breathing room at the end of scrollable screens (they already stop above the tab bar). */
export const TAB_BAR_CLEARANCE = 28;

/** The web `panelClass` soft shadow (rounded-2xl card lifted off the page). */
export function panelShadow(isDark: boolean): ViewStyle {
  return Platform.select<ViewStyle>({
    ios: {shadowColor: '#101828', shadowOpacity: isDark ? 0.4 : 0.08, shadowRadius: 12, shadowOffset: {width: 0, height: 6}},
    default: {elevation: isDark ? 0 : 2},
  });
}

/** Tabular figures so counts don't jitter while they animate. */
export const tabular = {fontVariant: ['tabular-nums' as const]};
