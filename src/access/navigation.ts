// Ported verbatim from floty-frontend-new/lib/access/navigation.ts — keep the two in sync.
// Web paths are used as stable area keys: mobile routes declare the web path they mirror,
// so a permission change on the backend gates the same screens on both platforms.

interface Area {
  pattern: string
  permission?: readonly string[]
}

export const AREAS: readonly Area[] = [
  { pattern: "/live-tracking", permission: ["vehicle:live_tracking:view"] },
  { pattern: "/playback", permission: ["vehicle:playback:view"] },
  { pattern: "/playbook", permission: ["vehicle:playback:view"] },
  { pattern: "/ai-chat", permission: ["interaction:view"] },
  { pattern: "/queries-requests", permission: ["complaint:view"] },

  { pattern: "/drivers", permission: ["driver:view", "driver:detail:view"] },
  { pattern: "/drivers/add", permission: ["driver:create"] },
  { pattern: "/drivers/edit", permission: ["driver:update"] },
  { pattern: "/drivers/*", permission: ["driver:detail:view"] },
  { pattern: "/leaderboard", permission: ["driver:analytics:view"] },

  { pattern: "/vehicles", permission: ["vehicle:view"] },
  { pattern: "/vehicles/add", permission: ["vehicle:create"] },
  { pattern: "/vehicles/*/edit", permission: ["vehicle:update"] },
  { pattern: "/devices", permission: ["device:view"] },
  { pattern: "/temperature", permission: ["vehicle:tracking:view", "vehicle:view"] },

  { pattern: "/geofence", permission: ["geofence:view"] },
  { pattern: "/geofence/add", permission: ["geofence:create"] },
  { pattern: "/geofence/edit", permission: ["geofence:update"] },

  { pattern: "/jobs-management", permission: ["job:view", "job:list_mine"] },
  { pattern: "/jobs-management/dashboard", permission: ["job:view"] },
  { pattern: "/jobs-management/create", permission: ["job:create"] },
  { pattern: "/jobs-management/*/edit", permission: ["job:update"] },
  { pattern: "/routes", permission: ["route:view"] },
  { pattern: "/routes/create", permission: ["route:create"] },
  { pattern: "/routes/*/edit", permission: ["route:update"] },
  { pattern: "/tolls", permission: ["toll:view"] },

  { pattern: "/attendance", permission: ["attendance:view"] },
  { pattern: "/attendance/shifts", permission: ["shift:view"] },
  { pattern: "/attendance/arrivals", permission: ["attendance:arrivals:view"] },
  { pattern: "/attendance/setup", permission: ["attendance:config:view", "holiday:view"] },

  { pattern: "/employees", permission: ["employee:view"] },
  { pattern: "/employees/add", permission: ["employee:create"] },
  { pattern: "/employees/edit", permission: ["employee:update"] },
  { pattern: "/my-vehicle", permission: ["employee:self:vehicle"] },

  { pattern: "/fuel", permission: ["client:fuel:view", "vehicle:analytics:view"] },

  { pattern: "/maintenance", permission: ["maintenance:view"] },
  { pattern: "/maintenance/schedules/add", permission: ["maintenance:schedule:create"] },
  { pattern: "/maintenance/schedules/*/edit", permission: ["maintenance:schedule:update"] },
  { pattern: "/maintenance/records/add", permission: ["maintenance:record:create"] },
  { pattern: "/maintenance/records/*/edit", permission: ["maintenance:record:update"] },
  { pattern: "/maintenance/alerts/add", permission: ["maintenance:alert:create"] },
  { pattern: "/maintenance/alerts/*/edit", permission: ["maintenance:alert:update"] },

  { pattern: "/rules", permission: ["rule:view"] },
  { pattern: "/rules/add", permission: ["rule:create"] },
  { pattern: "/rules/edit", permission: ["rule:update"] },
  { pattern: "/violations", permission: ["violation:view"] },

  { pattern: "/alerts", permission: ["alert:view"] },
  { pattern: "/alerts/add", permission: ["alert:create"] },
  { pattern: "/alerts/edit", permission: ["alert:update_status"] },
  { pattern: "/alerts-notifications", permission: ["alert:view"] },
  { pattern: "/incidents", permission: ["incident:view"] },

  { pattern: "/report", permission: ["job:export", "analytics:view", "vehicle:analytics:view"] },
  { pattern: "/sales-report", permission: ["job:export", "analytics:view", "vehicle:analytics:view"] },
  { pattern: "/analytics", permission: ["analytics:view"] },

  { pattern: "/access", permission: ["access:roles:view", "access:users:assign"] },

  { pattern: "/super-admin/live-tracking", permission: ["vehicle:live_tracking:view"] },
  { pattern: "/super-admin/clients", permission: ["platform:clients:view", "client:list"] },
  { pattern: "/super-admin/clients/form", permission: ["platform:clients:create", "platform:clients:update"] },
  { pattern: "/super-admin/clients/*", permission: ["platform:clients:view"] },
  { pattern: "/super-admin/vehicles", permission: ["vehicle:view"] },
  { pattern: "/super-admin/vehicles/form", permission: ["vehicle:create", "vehicle:update"] },
  { pattern: "/super-admin/sims", permission: ["simcard:view"] },
  { pattern: "/super-admin/sims/form", permission: ["simcard:create", "simcard:update"] },
  { pattern: "/super-admin/sims/*", permission: ["simcard:detail:view", "simcard:view"] },
  { pattern: "/super-admin/devices", permission: ["device:view"] },
  { pattern: "/super-admin/devices/form", permission: ["device:create", "device:update"] },
  { pattern: "/super-admin/devices/*", permission: ["device:view"] },
  { pattern: "/super-admin/users", permission: ["user:list", "user:view"] },
  { pattern: "/super-admin/users/form", permission: ["user:create", "user:update"] },
  { pattern: "/super-admin/subscriptions", permission: ["subscription:view"] },
  { pattern: "/super-admin/subscriptions/form", permission: ["platform:subscriptions:create", "platform:subscriptions:update"] },
  { pattern: "/super-admin/queries-requests", permission: ["complaint:view"] },
  { pattern: "/super-admin/reports", permission: ["platform:analytics:view"] },
  { pattern: "/super-admin/analytics", permission: ["platform:analytics:view"] },
  { pattern: "/super-admin/monitoring", permission: ["monitoring:view"] },
  { pattern: "/super-admin/settings", permission: ["platform:clients:features", "platform:clients:limits", "vehicle:refresh_view", "user:list"] },
  { pattern: "/super-admin/settings/features", permission: ["platform:clients:features", "platform:clients:limits"] },
  { pattern: "/super-admin/settings/users", permission: ["user:list"] },
  { pattern: "/super-admin/access", permission: ["access:roles:view", "access:users:assign"] },
]

const LANDING_ORDER = [
  "/dashboard",
  "/my-vehicle",
  "/queries-requests",
  "/live-tracking",
  "/jobs-management",
  "/vehicles",
  "/drivers",
  "/geofence",
  "/alerts",
  "/maintenance",
  "/attendance",
  "/incidents",
  "/analytics",
]

function matchLength(path: string[], pattern: string): number {
  const parts = pattern.split("/").filter(Boolean)
  if (parts.length > path.length) return -1
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] !== "*" && parts[i] !== path[i]) return -1
  }
  return parts.length
}

export function areaFor(href: string): Area | undefined {
  const path = href.split(/[?#]/)[0].split("/").filter(Boolean)
  let best: Area | undefined
  let bestLength = -1
  for (const area of AREAS) {
    const length = matchLength(path, area.pattern)
    if (length > bestLength) {
      best = area
      bestLength = length
    }
  }
  return best
}

export function canOpen(href: string, allows: (permission: string) => boolean): boolean {
  const required = areaFor(href)?.permission
  if (!required || required.length === 0) return true
  return required.some(allows)
}

const STAFF_LANDING_ORDER = [
  "/super-admin/dashboard",
  "/super-admin/clients",
  "/super-admin/vehicles",
  "/super-admin/devices",
  "/super-admin/sims",
  "/super-admin/subscriptions",
  "/super-admin/queries-requests",
  "/super-admin/users",
  "/super-admin/live-tracking",
  "/super-admin/analytics",
  "/super-admin/monitoring",
  "/super-admin/reports",
  "/super-admin/settings",
]

export function firstAllowedStaffPath(allows: (permission: string) => boolean): string {
  return STAFF_LANDING_ORDER.find((href) => canOpen(href, allows)) ?? "/super-admin/dashboard"
}

export function firstAllowedPath(allows: (permission: string) => boolean): string | null {
  const found = LANDING_ORDER.find((href) => canOpen(href, allows))
  if (found) return found
  return allows("access:roles:view") || allows("access:users:assign") ? "/access" : null
}
