// Ported from floty-frontend-new/components/drivers/driver-pills.tsx.
import type {Tone} from '../../components/ui';
import {sentenceCase} from '../../utils/format';

interface ToneInfo {
  label: string;
  tone: Tone;
  hint: string;
}

const ACCOUNT: Record<string, ToneInfo> = {
  active: {label: 'Active', tone: 'success', hint: 'Can sign in and be assigned to vehicles and jobs'},
  inactive: {label: 'Inactive', tone: 'neutral', hint: "Not working at the moment and can't be assigned"},
  suspended: {label: 'Suspended', tone: 'danger', hint: 'Blocked from driving until the suspension is lifted'},
};

const DUTY: Record<string, ToneInfo> = {
  on_duty: {label: 'On duty', tone: 'info', hint: 'Has a vehicle or is marked as working'},
  available: {label: 'Available', tone: 'success', hint: 'Active, with no vehicle, ready to be assigned'},
  on_leave: {label: 'On leave', tone: 'warning', hint: 'Away and not driving'},
};

const fallback = (value?: string | null): ToneInfo => ({label: value ? sentenceCase(value) : 'Unknown', tone: 'neutral', hint: ''});

export const driverAccountTone = (status?: string | null) => (status && ACCOUNT[status]) || fallback(status);
export const driverDutyTone = (status?: string | null) => (status && DUTY[status]) || fallback(status);

export function driverDuty(driver: {status?: string | null; driverStatus?: string | null; hasVehicle: boolean}): string | null {
  if (driver.driverStatus === 'on_leave') return 'on_leave';
  if (driver.status !== 'active') return null;
  if (driver.hasVehicle || driver.driverStatus === 'active') return 'on_duty';
  return 'available';
}

export type LicenseState = {kind: 'none' | 'ok' | 'soon' | 'expired'; days: number | null};

export function licenseState(expiry?: string | null, soonDays = 30): LicenseState {
  if (!expiry) return {kind: 'none', days: null};
  const date = new Date(expiry);
  if (Number.isNaN(date.getTime())) return {kind: 'none', days: null};
  const days = Math.ceil((date.getTime() - Date.now()) / 86400000);
  if (days < 0) return {kind: 'expired', days};
  if (days <= soonDays) return {kind: 'soon', days};
  return {kind: 'ok', days};
}

export function licenseFlagLabel(state: LicenseState): string | null {
  if (state.kind === 'expired') return 'License expired';
  if (state.kind === 'soon') return state.days === 0 ? 'License expires today' : `License: ${state.days}d left`;
  return null;
}
