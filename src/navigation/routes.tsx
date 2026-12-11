import React, {useState} from 'react';
import type {RouteName, RouteParams} from './types';
import {useHeaderRight, useNavigation} from './NavigationContext';
import {HeaderButton} from './HeaderButton';
import {useAuth} from '../contexts/AuthContext';

import FleetOverviewScreen from '../screens/DashboardScreen';
import ClientDashboardScreen from '../screens/dashboard/DashboardScreen';
import {isPlatformStaffUser} from '../access/platform';
import LiveTrackingScreen from '../screens/LiveTrackingScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import VehiclesScreen from '../screens/VehiclesScreen';
import VehicleDetailScreen from '../screens/VehicleDetailScreen';
import RoutePlaybackScreen from '../screens/RoutePlaybackScreen';
import DriverJobsScreen from '../screens/DriverJobsScreen';
import DriverJobDetailScreen from '../screens/DriverJobDetailScreen';
import DriverDashboardScreen from '../screens/DriverDashboardScreen';
import ProfileScreen from '../screens/ProfileScreen';
import AdminAttendanceScreen from '../screens/AdminAttendanceScreen';
import DriverIncidentsScreen from '../screens/DriverIncidentsScreen';
import EmployeeDashboardScreen from '../screens/EmployeeDashboardScreen';
import QueriesScreen from '../screens/queries/QueriesScreen';
import QueryDetailScreen from '../screens/queries/QueryDetailScreen';
import NewQueryScreen from '../screens/queries/NewQueryScreen';
import IncidentsScreen from '../screens/incidents/IncidentsScreen';
import IncidentDetailScreen from '../screens/incidents/IncidentDetailScreen';
import DriversScreen from '../screens/drivers/DriversScreen';
import DriverDetailScreen from '../screens/drivers/DriverDetailScreen';

export interface RouteDefinition<N extends RouteName = RouteName> {
  title: string;
  subtitle?: string;
  /**
   * The web route this screen mirrors. Its permission rule (src/access/navigation.ts AREAS)
   * decides whether the signed-in user may open the screen.
   */
  area?: string;
  /** Screens that manage their own scrolling and full-bleed layout (maps) skip the tab-bar inset. */
  fullBleed?: boolean;
  render: (params: RouteParams[N]) => React.ReactElement;
}

// --- Adapters: connect existing screens' callback props to the navigator ---------------------

/**
 * Client users get the web client dashboard (app/dashboard/page.tsx). Platform staff land on the
 * super-admin dashboard on the web, which is not on mobile yet, so they keep the fleet overview.
 */
function DashboardRoute() {
  const nav = useNavigation();
  const {user} = useAuth();
  if (!isPlatformStaffUser(user)) return <ClientDashboardScreen />;
  return <FleetOverviewScreen onViewLiveTracking={() => nav.reset('live-tracking')} />;
}

function VehiclesRoute() {
  const nav = useNavigation();
  return <VehiclesScreen onVehiclePress={vehicleId => nav.navigate('vehicle-detail', {vehicleId})} />;
}

function VehicleDetailRoute({vehicleId}: {vehicleId: number}) {
  const nav = useNavigation();
  const [showFilter, setShowFilter] = useState(false);
  useHeaderRight(<HeaderButton icon="filter" accessibilityLabel="Filter vehicle data" onPress={() => setShowFilter(true)} />, []);
  return (
    <VehicleDetailScreen vehicleId={vehicleId} onBack={nav.goBack} showFilter={showFilter} onFilterClose={() => setShowFilter(false)} />
  );
}

function RoutePlaybackRoute() {
  const nav = useNavigation();
  const [showFilter, setShowFilter] = useState(false);
  useHeaderRight(<HeaderButton icon="filter" accessibilityLabel="Playback filters" onPress={() => setShowFilter(true)} />, []);
  return (
    <RoutePlaybackScreen
      onBack={() => (nav.canGoBack ? nav.goBack() : nav.reset('dashboard'))}
      showFilter={showFilter}
      onFilterClose={() => setShowFilter(false)}
    />
  );
}

function DriverDashboardRoute() {
  const nav = useNavigation();
  return <DriverDashboardScreen onViewLiveTracking={() => nav.reset('driver-live-tracking')} onViewJobs={() => nav.reset('driver-jobs')} />;
}

function DriverJobsRoute() {
  const nav = useNavigation();
  return <DriverJobsScreen onJobPress={jobId => nav.navigate('driver-job-detail', {jobId})} />;
}

function DriverJobDetailRoute({jobId}: {jobId: number}) {
  const nav = useNavigation();
  return <DriverJobDetailScreen jobId={jobId} onBack={nav.goBack} />;
}

function EmployeeDashboardRoute() {
  const nav = useNavigation();
  return <EmployeeDashboardScreen onViewLiveTracking={() => nav.reset('employee-live-tracking')} />;
}

/** Web /incidents is one page with a driver view and a fleet-staff view; mobile keeps both. */
function IncidentsRoute() {
  const {user} = useAuth();
  return user?.role === 'driver' ? <DriverIncidentsScreen /> : <IncidentsScreen />;
}

function IncidentReportRoute() {
  const nav = useNavigation();
  return (
    <DriverIncidentsScreen
      startInForm
      onClose={created => (created ? nav.replace('incident-detail', {id: created.id}) : nav.goBack())}
    />
  );
}

// --- Registry ---------------------------------------------------------------------------------

type Registry = {[N in RouteName]: RouteDefinition<N>};

export const ROUTES: Registry = {
  dashboard: {title: 'Dashboard', subtitle: 'Fleet and operations overview', area: '/dashboard', render: () => <DashboardRoute />},
  'live-tracking': {title: 'Live Tracking', subtitle: 'Real-time monitoring', area: '/live-tracking', fullBleed: true, render: () => <LiveTrackingScreen />},
  'route-playback': {title: 'Route Playback', subtitle: 'Historical route analysis', area: '/playback', fullBleed: true, render: () => <RoutePlaybackRoute />},
  vehicles: {title: 'Vehicles', subtitle: 'Manage your fleet', area: '/vehicles', render: () => <VehiclesRoute />},
  'vehicle-detail': {title: 'Vehicle Details', subtitle: 'Vehicle information & status', area: '/vehicles/detail', render: p => <VehicleDetailRoute vehicleId={p.vehicleId} />},
  notifications: {title: 'Notifications', subtitle: 'Alerts & updates', area: '/alerts-notifications', render: () => <NotificationsScreen />},

  'driver-dashboard': {title: 'Driver Dashboard', subtitle: 'Your live work overview', area: '/dashboard', render: () => <DriverDashboardRoute />},
  'driver-live-tracking': {title: 'My Live Tracking', subtitle: 'Your assigned vehicles', area: '/live-tracking', fullBleed: true, render: () => <LiveTrackingScreen assignedOnly />},
  'driver-jobs': {title: 'My Jobs', subtitle: 'Your assigned work', area: '/jobs-management', render: () => <DriverJobsRoute />},
  'driver-job-detail': {title: 'Job Details', subtitle: 'Route, checkpoints and progress', area: '/jobs-management', render: p => <DriverJobDetailRoute jobId={p.jobId} />},

  'employee-dashboard': {title: 'My Dashboard', subtitle: 'Your assigned vehicle overview', area: '/my-vehicle', render: () => <EmployeeDashboardRoute />},
  'employee-live-tracking': {title: 'My Vehicle', subtitle: 'Live location of your assigned vehicle', area: '/my-vehicle', fullBleed: true, render: () => <LiveTrackingScreen assignedOnly />},

  incidents: {title: 'Incidents', subtitle: 'Review, assign and resolve reports', area: '/incidents', render: () => <IncidentsRoute />},
  'incident-detail': {title: 'Incident', subtitle: 'Report, workflow and timeline', area: '/incidents', render: p => <IncidentDetailScreen id={p.id} />},
  'incident-report': {title: 'Report Incident', subtitle: 'Log an accident, breakdown or road issue', area: '/incidents', render: () => <IncidentReportRoute />},

  drivers: {title: 'Drivers', subtitle: 'Your driver roster', area: '/drivers', render: () => <DriversScreen />},
  'driver-detail': {title: 'Driver', subtitle: 'Profile, performance and trips', area: '/drivers/detail', render: p => <DriverDetailScreen id={p.id} />},
  attendance: {title: 'Vehicle Attendance', subtitle: 'Daily attendance and overtime overview', area: '/attendance', render: () => <AdminAttendanceScreen />},

  queries: {title: 'Queries & Requests', subtitle: 'Raise and follow support requests', area: '/queries-requests', render: () => <QueriesScreen />},
  'query-detail': {title: 'Request', subtitle: 'Conversation and status', area: '/queries-requests', render: p => <QueryDetailScreen id={p.id} />},
  'query-new': {title: 'New Request', subtitle: 'Tell your support team what you need', area: '/queries-requests', render: () => <NewQueryScreen />},

  profile: {title: 'My Profile', subtitle: 'Manage your account information', render: () => <ProfileScreen />},
};
