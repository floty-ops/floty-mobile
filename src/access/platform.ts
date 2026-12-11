// Ported verbatim from floty-frontend-new/lib/access/platform.ts — keep the two in sync.

interface AccountLike {
  role?: string | null
  clientId?: unknown
}

export function isSuperAdminAccount(user: AccountLike | null | undefined): boolean {
  return user?.role === "super_admin"
}

export function isPlatformStaffUser(user: AccountLike | null | undefined): boolean {
  if (!user) return false
  if (user.role === "super_admin") return true
  return user.role === "customer_support" && !user.clientId
}
