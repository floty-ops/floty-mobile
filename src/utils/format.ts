// Formatting helpers. Formats match the web app (date-fns "d MMM yyyy, HH:mm" etc.).

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (value: number) => String(value).padStart(2, '0');

export function toDate(value?: string | number | Date | null): Date | null {
  if (value === undefined || value === null || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "4 Dec 2026" */
export function formatDate(value?: string | number | Date | null, fallback = '—'): string {
  const date = toDate(value);
  if (!date) return fallback;
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** "4 Dec 2026, 14:05" */
export function formatDateTime(value?: string | number | Date | null, fallback = '—'): string {
  const date = toDate(value);
  if (!date) return fallback;
  return `${formatDate(date)}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "14:05" */
export function formatTime(value?: string | number | Date | null, fallback = '—'): string {
  const date = toDate(value);
  if (!date) return fallback;
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "5 minutes ago" / "in 2 days" (date-fns formatDistanceToNow with addSuffix). */
export function formatRelative(value?: string | number | Date | null, fallback = '—'): string {
  const date = toDate(value);
  if (!date) return fallback;
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  const units: [number, string][] = [
    [60, 'second'],
    [60, 'minute'],
    [24, 'hour'],
    [30, 'day'],
    [12, 'month'],
    [Number.POSITIVE_INFINITY, 'year'],
  ];
  if (abs < 45) return seconds <= 0 ? 'just now' : 'in a few seconds';
  let amount = abs;
  for (let i = 0; i < units.length; i++) {
    const [size, unit] = units[i];
    if (amount < size || i === units.length - 1) {
      const rounded = Math.max(1, Math.round(amount));
      const label = `${rounded} ${unit}${rounded === 1 ? '' : 's'}`;
      return seconds < 0 ? `${label} ago` : `in ${label}`;
    }
    amount /= size;
  }
  return fallback;
}

/** YYYY-MM-DD in local time (for date-only API parameters). */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "in_progress" -> "In Progress" (web formatComplaintValue). */
export function titleCase(value?: string | null): string {
  if (!value) return '';
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase());
}

/** "in_progress" -> "In progress" */
export function sentenceCase(value?: string | null): string {
  if (!value) return '';
  const text = String(value).replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function initials(name?: string | null): string {
  const parts = (name || '').split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return parts
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase();
}

export function formatNumber(value?: number | string | null, digits = 0): string {
  const number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return number.toLocaleString(undefined, {maximumFractionDigits: digits, minimumFractionDigits: digits});
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, index)).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}
