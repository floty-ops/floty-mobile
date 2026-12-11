// Port of floty-frontend-new/lib/services/insights.service.ts (operations overview on the dashboard).
import { apiService } from "./api.service"

export interface RouteArea {
  code: string
  name: string
}

export interface InsightsSettings {
  areas: RouteArea[]
}

export interface Variance {
  comparablePlanned: number
  variance: number | null
  variancePercent: number | null
}

export interface JobCounts {
  total: number
  completed: number
  inProgress: number
  incomplete: number
  notStarted: number
  cancelled: number
}

export interface InsightTotals {
  vehicles: number
  jobs: JobCounts
  km: Variance & { planned: number; actual: number; measuredJobs: number }
  fuel: Variance & { plannedCost: number; actualCost: number; plannedLiters: number; actualLiters: number }
  tolls: { passed: number; cost: number }
  deviations: number
  violations: number
  attendance: { onTime: number; late: number; absent: number }
  onTimeRate: number | null
  completionRate: number | null
}

export interface VendorInsight extends InsightTotals {
  vendorId: number | null
  name: string
}

export interface RouteInsight extends InsightTotals {
  routeId: number | null
  name: string
  area: string | null
  status: "active" | "idle" | "archived"
}

export interface AreaInsight {
  code: string | null
  name: string
  routes: number
  activeRoutes: number
  jobs: number
  plannedKm: number
  actualKm: number
  deviations: number
}

export interface TrendPoint {
  date: string
  jobs: number
  completed: number
  plannedKm: number
  actualKm: number
  onTime: number
  late: number
  absent: number
}

export interface InsightsOverview {
  period: { from: string; to: string; days: number }
  filters: {
    vendors: { id: number | null; name: string }[]
    routes: { id: number; name: string; area: string | null }[]
    areas: RouteArea[]
  }
  kpis: InsightTotals & {
    routes: { active: number; idle: number; archived: number }
  }
  trend: TrendPoint[]
  vendors: VendorInsight[]
  routes: RouteInsight[]
  areas: AreaInsight[]
}

export interface InsightsQuery {
  from: string
  to: string
  vendorId?: string
  routeId?: string
  area?: string
}

class InsightsService {
  async overview(query: InsightsQuery): Promise<InsightsOverview> {
    const params: Record<string, string> = { from: query.from, to: query.to }
    if (query.vendorId) params.vendorId = query.vendorId
    if (query.routeId) params.routeId = query.routeId
    if (query.area) params.area = query.area
    const response = await apiService.get<InsightsOverview>("/insights/overview", params)
    return response.data
  }

  async settings(): Promise<InsightsSettings> {
    const response = await apiService.get<InsightsSettings>("/insights/settings")
    return response.data
  }

  async updateAreas(areas: RouteArea[]): Promise<InsightsSettings> {
    const response = await apiService.put<InsightsSettings>("/insights/settings/areas", { areas })
    return response.data
  }
}

export const insightsService = new InsightsService()
