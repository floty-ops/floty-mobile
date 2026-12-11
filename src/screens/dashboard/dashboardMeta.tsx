// Labels, colours and calculations shared by the dashboard, ported from
// floty-frontend-new/components/dashboard/{fleet-band,data-sheet}.tsx and
// operations/operations-dashboard.tsx so both apps show the same figures.
import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {CHART, Tone, useUi} from '../../components/ui';
import {toIsoDate} from '../../utils/format';
import type {JobCounts, RouteInsight} from '../../services/insights.service';
import type {Shift} from '../../services/fleet.service';

// --- Status dots (web data-sheet StatusDot) ----------------------------------------------------

const STATUS_TONE: Record<string, {dot: string; tone: Tone}> = {
  active: {dot: CHART.emerald, tone: 'success'},
  available: {dot: CHART.emerald, tone: 'success'},
  moving: {dot: CHART.emerald, tone: 'success'},
  on_duty: {dot: CHART.sky, tone: 'info'},
  idle: {dot: CHART.amber, tone: 'warning'},
  break: {dot: CHART.amber, tone: 'warning'},
  maintenance: {dot: CHART.amber, tone: 'warning'},
  suspended: {dot: CHART.rose, tone: 'danger'},
};

export function StatusDot({status, label}: {status: string | null | undefined; label?: string}) {
  const ui = useUi();
  const key = String(status ?? '').toLowerCase();
  const tone = STATUS_TONE[key];
  const text = label ?? (key ? key.replace(/[_-]/g, ' ').replace(/^\w/, char => char.toUpperCase()) : 'Unknown');
  return (
    <View style={styles.status}>
      <View style={[styles.statusDot, {backgroundColor: tone?.dot ?? CHART.zinc}]} />
      <Text style={[styles.statusText, {color: tone ? ui.tone(tone.tone).fg : ui.muted}]} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}

// --- Numbers ------------------------------------------------------------------------------------

const whole = (value: number) => Math.round(value).toLocaleString();
export const plural = (count: number, one: string, many: string) => `${whole(count)} ${count === 1 ? one : many}`;
export const km = (value: number) => `${whole(value)} km`;
export const percent = (value: number | null) => (value === null ? '—' : `${value}%`);
export const pct = (value: number) => `${value.toFixed(1)}%`;
export const wholePercent = (value: number) => `${Math.round(value)}%`;
export type Format = (value: number) => string;

export function signed(value: number, format: Format) {
  if (value === 0) return format(0);
  return `${value > 0 ? '+' : '−'}${format(Math.abs(value))}`;
}

/** Over plan is amber (red past 15%), under plan is blue, within 5% is neutral. */
export function varianceTone(value: number): Tone {
  const size = Math.abs(value);
  if (size <= 5) return 'neutral';
  if (value < 0) return 'info';
  return size > 15 ? 'danger' : 'warning';
}

// --- Time ---------------------------------------------------------------------------------------

/** "17:30:00" -> "05:30 PM" (web formatTimeAMPM). */
export function clock(value?: string | null, fallback = '—'): string {
  if (!value) return fallback;
  const clean = String(value).trim();
  if (!clean || clean === '—' || clean === '-') return fallback;
  if (/AM|PM/i.test(clean)) return clean;
  const parts = clean.split(':');
  if (parts.length < 2) return clean;
  let hours = parseInt(parts[0], 10);
  if (isNaN(hours)) return clean;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, '0')}:${parts[1].padStart(2, '0')} ${ampm}`;
}

const timeOf = (value: string) => {
  const [hours, minutes] = String(value || '').split(':').map(Number);
  return Number.isFinite(hours) ? hours * 60 + (Number.isFinite(minutes) ? minutes : 0) : null;
};

/** The shift running now, else the next one to start (overnight shifts wrap past midnight). */
export function shiftNow(shifts: Shift[], now = new Date()) {
  const minute = now.getHours() * 60 + now.getMinutes();
  const active = shifts.filter(shift => shift.active);
  const running = active.find(shift => {
    const start = timeOf(shift.startTime);
    const end = timeOf(shift.endTime);
    if (start === null || end === null) return false;
    return start <= end ? minute >= start && minute < end : minute >= start || minute < end;
  });
  if (running) return {kind: 'running' as const, shift: running};
  const upcoming = active
    .map(shift => ({shift, start: timeOf(shift.startTime)}))
    .filter((item): item is {shift: Shift; start: number} => item.start !== null)
    .sort((a, b) => ((a.start - minute + 1440) % 1440) - ((b.start - minute + 1440) % 1440))[0];
  return upcoming ? {kind: 'next' as const, shift: upcoming.shift} : null;
}

// --- Period ------------------------------------------------------------------------------------

export type Preset = 'today' | 'week' | 'month' | 'lastMonth' | 'custom';

export const PRESETS: {value: Preset; label: string}[] = [
  {value: 'today', label: 'Today'},
  {value: 'week', label: 'This week'},
  {value: 'month', label: 'This month'},
  {value: 'lastMonth', label: 'Last month'},
  {value: 'custom', label: 'Custom'},
];

/** Weeks start on Monday, like the web. */
export function presetRange(preset: Preset): {from: string; to: string} {
  const today = new Date();
  const to = toIsoDate(today);
  if (preset === 'today') return {from: to, to};
  if (preset === 'week') {
    const start = new Date(today);
    start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    return {from: toIsoDate(start), to};
  }
  if (preset === 'lastMonth') {
    return {
      from: toIsoDate(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
      to: toIsoDate(new Date(today.getFullYear(), today.getMonth(), 0)),
    };
  }
  return {from: toIsoDate(new Date(today.getFullYear(), today.getMonth(), 1)), to};
}

export const shortDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {day: 'numeric', month: 'short'});
export const longDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {weekday: 'short', day: 'numeric', month: 'short'});

// --- Operations ---------------------------------------------------------------------------------

export const ALL = 'all';
export const NO_GROUP = 'none';

export const ATTENDANCE_TONE = {onTime: CHART.emerald, late: CHART.amber, absent: CHART.rose};

export function jobSegments(neutral: string): {key: keyof Omit<JobCounts, 'total' | 'cancelled'>; label: string; color: string}[] {
  return [
    {key: 'completed', label: 'Completed', color: CHART.emerald},
    {key: 'inProgress', label: 'In progress', color: CHART.sky},
    {key: 'incomplete', label: 'Delayed', color: CHART.amber},
    {key: 'notStarted', label: 'Not started', color: neutral},
  ];
}

export const ROUTE_STATUS: Record<string, {label: string; dot: string; tone: Tone}> = {
  active: {label: 'Active', dot: CHART.emerald, tone: 'success'},
  idle: {label: 'Inactive', dot: CHART.zinc, tone: 'neutral'},
  archived: {label: 'Archived', dot: CHART.zincLight, tone: 'neutral'},
};

export type RouteView = 'attention' | 'busiest' | 'inactive';

export const ROUTE_VIEWS: {value: RouteView; label: string}[] = [
  {value: 'attention', label: 'Needs attention'},
  {value: 'busiest', label: 'Busiest'},
  {value: 'inactive', label: 'Inactive'},
];

export const WATCH_LIMIT = 6;

export function attentionReasons(route: RouteInsight): string[] {
  const reasons: string[] = [];
  if (route.deviations > 0) reasons.push(`${route.deviations} route deviation${route.deviations === 1 ? '' : 's'}`);
  if (route.km.variancePercent !== null && route.km.variancePercent > 5) reasons.push(`${signed(route.km.variancePercent, pct)} km over plan`);
  if (route.jobs.incomplete > 0) reasons.push(`${route.jobs.incomplete} delayed job${route.jobs.incomplete === 1 ? '' : 's'}`);
  return reasons;
}

export function attentionScore(route: RouteInsight) {
  return route.deviations * 3 + Math.max(0, route.km.variancePercent ?? 0) / 5 + route.jobs.incomplete * 2;
}

const styles = StyleSheet.create({
  status: {flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1},
  statusDot: {width: 7, height: 7, borderRadius: 4},
  statusText: {fontSize: 12, fontWeight: '600'},
});
