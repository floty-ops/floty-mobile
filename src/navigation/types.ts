/** Every screen in the signed-in app and the params it takes. */
export type RouteParams = {
  // Fleet
  dashboard: undefined;
  'live-tracking': undefined;
  'route-playback': undefined;
  vehicles: undefined;
  'vehicle-detail': {vehicleId: number};
  notifications: undefined;

  // Driver
  'driver-dashboard': undefined;
  'driver-live-tracking': undefined;
  'driver-jobs': undefined;
  'driver-job-detail': {jobId: number};

  // Employee
  'employee-dashboard': undefined;
  'employee-live-tracking': undefined;

  // Safety
  incidents: undefined;
  'incident-detail': {id: number};
  'incident-report': undefined;

  // People
  drivers: undefined;
  'driver-detail': {id: number};
  attendance: undefined;

  // Support
  queries: undefined;
  'query-detail': {id: number};
  'query-new': undefined;

  // Account
  profile: undefined;
};

export type RouteName = keyof RouteParams;
