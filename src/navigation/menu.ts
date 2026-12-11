// Mobile mirror of floty-frontend-new/components/sidebar.tsx: which modules each kind of user
// sees, in the web order, filtered by permission (canOpen) and the client's feature flags.
import type {RouteName} from './types';
import {ROUTES} from './routes';
import {canOpen} from '../access/navigation';
import {isPlatformStaffUser} from '../access/platform';
import type {User} from '../services/auth.service';

export interface MenuItem {
  title: string;
  icon: string;
  route: RouteName;
  /** Client feature flag (web sidebar `feature`) that must be enabled for the item to show. */
  feature?: string;
}

export interface MenuSection {
  title?: string;
  items: MenuItem[];
}

export type Audience = 'staff' | 'client' | 'driver' | 'employee';

export function audienceFor(user: Pick<User, 'role' | 'clientId'> | null): Audience {
  if (isPlatformStaffUser(user)) return 'staff';
  if (user?.role === 'driver') return 'driver';
  if (user?.role === 'employee') return 'employee';
  return 'client';
}

/** Landing screen per audience (web useHomePath equivalent for the modules mobile has). */
export const HOME_ROUTE: Record<Audience, RouteName> = {
  staff: 'dashboard',
  client: 'dashboard',
  driver: 'driver-dashboard',
  employee: 'employee-dashboard',
};

export const TRACKING_ROUTE: Record<Audience, RouteName> = {
  staff: 'live-tracking',
  client: 'live-tracking',
  driver: 'driver-live-tracking',
  employee: 'employee-live-tracking',
};

const MENUS: Record<Audience, MenuSection[]> = {
  client: [
    {
      items: [
        {title: 'Dashboard', icon: 'bar-chart', route: 'dashboard', feature: 'dashboard'},
        {title: 'Live Tracking', icon: 'radio-button-on', route: 'live-tracking', feature: 'live_tracking'},
        {title: 'Route Playback', icon: 'refresh-circle', route: 'route-playback', feature: 'route_playback'},
        {title: 'Queries & Requests', icon: 'ticket', route: 'queries'},
      ],
    },
    {
      title: 'Fleet',
      items: [
        {title: 'Drivers', icon: 'person', route: 'drivers', feature: 'driver_management'},
        {title: 'Vehicles', icon: 'car', route: 'vehicles', feature: 'vehicle_management'},
      ],
    },
    {
      title: 'People',
      items: [{title: 'Attendance', icon: 'time', route: 'attendance', feature: 'attendance_management'}],
    },
    {
      title: 'Safety',
      items: [
        {title: 'Alerts & Notifications', icon: 'notifications', route: 'notifications', feature: 'alerts'},
        {title: 'Incidents', icon: 'warning', route: 'incidents', feature: 'incidents'},
      ],
    },
  ],
  driver: [
    {
      items: [
        {title: 'Dashboard', icon: 'bar-chart', route: 'driver-dashboard'},
        {title: 'My Jobs', icon: 'briefcase', route: 'driver-jobs'},
        {title: 'Live Tracking', icon: 'radio-button-on', route: 'driver-live-tracking'},
        {title: 'Alerts', icon: 'notifications', route: 'notifications'},
        {title: 'Incidents', icon: 'warning', route: 'incidents'},
        {title: 'Queries & Requests', icon: 'ticket', route: 'queries'},
      ],
    },
  ],
  employee: [
    {
      items: [
        {title: 'My Vehicle', icon: 'car', route: 'employee-dashboard'},
        {title: 'Live Location', icon: 'radio-button-on', route: 'employee-live-tracking'},
        {title: 'Queries & Requests', icon: 'ticket', route: 'queries'},
      ],
    },
  ],
  staff: [
    {
      items: [
        {title: 'Dashboard', icon: 'bar-chart', route: 'dashboard'},
        {title: 'Live Tracking', icon: 'radio-button-on', route: 'live-tracking'},
        {title: 'Route Playback', icon: 'refresh-circle', route: 'route-playback'},
        {title: 'Vehicles', icon: 'car', route: 'vehicles'},
        {title: 'Queries & Requests', icon: 'ticket', route: 'queries'},
      ],
    },
  ],
};

export interface MenuGate {
  allows: (permission: string) => boolean;
  /** Feature flags are enforced once the client is loaded (platform staff have none). */
  isFeatureEnabled: (feature: string) => boolean;
  clientLoaded: boolean;
}

export function canOpenRoute(route: RouteName, allows: (permission: string) => boolean): boolean {
  const area = ROUTES[route].area;
  return !area || canOpen(area, allows);
}

export function isItemVisible(item: MenuItem, audience: Audience, gate: MenuGate): boolean {
  if (!canOpenRoute(item.route, gate.allows)) return false;
  if (audience !== 'client' || !item.feature || !gate.clientLoaded) return true;
  return gate.isFeatureEnabled(item.feature);
}

export function buildMenu(audience: Audience, gate: MenuGate): MenuSection[] {
  return MENUS[audience]
    .map(section => ({...section, items: section.items.filter(item => isItemVisible(item, audience, gate))}))
    .filter(section => section.items.length > 0);
}
