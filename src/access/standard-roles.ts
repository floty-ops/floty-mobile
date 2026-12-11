// Ported verbatim from floty-frontend-new/lib/access/standard-roles.ts — keep the two in sync.

export interface StandardRoleOption {
  value: string
  label: string
  hint?: string
}

export const STANDARD_ROLES: Record<string, StandardRoleOption> = {
  super_admin: { value: "super_admin", label: "Super Admin", hint: "Full access to everything on the platform." },
  customer_support: {
    value: "customer_support",
    label: "Customer Support",
    hint: "Floty team member who works across all clients. Leave the client empty, then give them a staff role in Access Control.",
  },
  admin: { value: "admin", label: "Admin", hint: "Runs a client. Full access to everything inside it." },
  manager: { value: "manager", label: "Manager", hint: "Manages day-to-day operations of a client." },
  viewer: { value: "viewer", label: "Viewer", hint: "Can look at information but not change anything." },
  driver: { value: "driver", label: "Driver", hint: "Sees only their own trips and records." },
  editor: { value: "editor", label: "Editor", hint: "Older role. Works like a Viewer who can manage jobs." },
  employee: { value: "employee", label: "Employee", hint: "Staff member of a client with basic access." },
}

export const CLIENT_STANDARD_ROLES: StandardRoleOption[] = ["admin", "manager", "viewer", "driver"].map((key) => STANDARD_ROLES[key])
export const STAFF_STANDARD_ROLES: StandardRoleOption[] = ["super_admin", "customer_support"].map((key) => STANDARD_ROLES[key])

export function standardRoleLabel(role: string): string {
  return STANDARD_ROLES[role]?.label ?? role.replace(/_/g, " ")
}

export function standardOptionFor(role: string): StandardRoleOption {
  return STANDARD_ROLES[role] ?? { value: role, label: standardRoleLabel(role) }
}
