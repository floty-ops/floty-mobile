// Fleet-side driver management. Mirrors floty-frontend-new/lib/services/driver.service.ts and
// driver-detail.service.ts. (src/services/driver.service.ts is the driver's own "my work" API.)
//
// Unlike the web detail service, missing scores are left undefined instead of being filled with
// placeholder numbers, so the app never shows a score the server didn't report.
import {apiService} from './api.service';

export type DriverAccountStatus = 'active' | 'inactive' | 'suspended';
export type TimePeriod = 'today' | 'week' | 'month' | 'sixMonths' | 'year';

export interface FleetDriver {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  status: DriverAccountStatus;
  role: string;
  createdAt?: string;
  licenseNumber?: string;
  licenseExpiry?: string;
  profileImage?: string;
  driverStatus?: 'active' | 'inactive' | 'on_leave' | 'suspended' | null;
  assignedVehicle?: {id: number; name: string; licensePlate: string; type: string; status: string};
  vehiclesDriven?: Array<{id: number; name?: string; licensePlate?: string}>;
  vendor?: {id: number; name: string} | null;
  metadata?: {totalTrips?: number; totalDistance?: number; safetyScore?: number; violations?: number; lastActiveDate?: string};
}

export interface DriverStats {
  totalDrivers: number;
  activeDrivers: number;
  onDutyDrivers: number;
  availableDrivers: number;
  suspendedDrivers: number;
}

export interface DriverDetail extends FleetDriver {
  photo?: string;
  isOnline?: boolean;
  hireDate?: string;
  currentVehicle?: {id: number; name: string; licensePlate: string; type: string};
  personalInfo?: {
    address?: string;
    licenseClass?: string;
    backgroundCheck?: {status?: string; lastCheck?: string};
  };
  assignments?: {currentShift?: string; route?: string; supervisor?: string};
}

export interface DriverPerformance {
  totalTrips: number;
  totalDistance: number;
  averageSpeed: number;
  maxSpeed: number;
  drivingTime: number;
  idleTime: number;
  safetyScore?: number;
  overallScore?: number;
  complianceScore?: number;
}

export interface DriverViolations {
  speedViolations: number;
  harshBraking: number;
  rapidAcceleration: number;
  idleViolations: number;
  otherViolations: number;
  totalViolations: number;
  details: Array<{type: string; time: string; location: string; value: string; severity?: 'low' | 'medium' | 'high'}>;
}

export interface DriverTrip {
  id: number;
  startTime: string;
  endTime?: string;
  startLocation?: string;
  endLocation?: string;
  distance?: number;
  duration?: number;
  vehicleName?: string;
  deliveryStatus?: string;
}

export interface DriverAnalytics {
  profile?: {score?: number; rating?: number; rank?: number; totalDrivers?: number};
  performance?: {safeDriving?: number; fuelEfficiency?: number; onTimePerformance?: number; speedCompliance?: number};
  comparisons?: {avgDriverScore?: number; topDriverScore?: number};
  achievements?: Array<{id: number; title: string; description: string}>;
}

const num = (value: unknown): number | undefined => {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
};

class DriversService {
  async listDrivers(params: {page: number; limit: number; search?: string; status?: string; driverStatus?: string}) {
    const response = await apiService.post<{drivers: FleetDriver[]; total: number}>('/drivers/list-drivers', {
      pageNo: params.page,
      rowsPerPage: params.limit,
      search: params.search || '',
      status: params.status,
      driverStatus: params.driverStatus,
    });
    return {drivers: response.data?.drivers || [], total: response.data?.total || 0};
  }

  async getStats(clientId?: number): Promise<DriverStats> {
    return (await apiService.get<DriverStats>('/drivers/stats', clientId ? {clientId: String(clientId)} : undefined)).data;
  }

  async getDriver(id: number): Promise<DriverDetail> {
    const data = (await apiService.get<any>(`/drivers/${id}`)).data || {};
    return {...data, photo: data.photo || data.profileImage, hireDate: data.hireDate || data.createdAt};
  }

  async getPerformance(id: number, period: TimePeriod): Promise<DriverPerformance> {
    const data = (await apiService.get<any>(`/drivers/${id}/performance`, {period})).data || {};
    return {
      totalTrips: num(data.tripCount ?? data.totalTrips) ?? 0,
      totalDistance: num(data.totalDistance) ?? 0,
      averageSpeed: num(data.avgSpeed ?? data.averageSpeed) ?? 0,
      maxSpeed: num(data.maxSpeed) ?? 0,
      drivingTime: num(data.drivingHours ?? data.drivingTime) ?? 0,
      idleTime: num(data.idleHours ?? data.idleTime) ?? 0,
      safetyScore: num(data.safeDrivingScore ?? data.safetyScore),
      overallScore: num(data.overallScore),
      complianceScore: num(data.speedComplianceScore ?? data.complianceScore),
    };
  }

  async getViolations(id: number, period: TimePeriod): Promise<DriverViolations> {
    const data = (await apiService.get<any>(`/drivers/${id}/violations`, {period})).data || {};
    return {
      speedViolations: num(data.speedViolations) ?? 0,
      harshBraking: num(data.harshBraking ?? data.harshBrakingCount) ?? 0,
      rapidAcceleration: num(data.rapidAcceleration ?? data.rapidAccelerationCount) ?? 0,
      idleViolations: num(data.idleViolations) ?? 0,
      otherViolations: num(data.otherViolations) ?? 0,
      totalViolations: num(data.totalViolations) ?? 0,
      details: Array.isArray(data.details) ? data.details : [],
    };
  }

  async getTrips(id: number, period: TimePeriod, page = 1, limit = 20): Promise<{trips: DriverTrip[]; total: number}> {
    const data = (await apiService.get<any>(`/drivers/${id}/trips`, {page, limit, period})).data || {};
    const trips = Array.isArray(data.trips) ? data.trips : [];
    return {trips, total: num(data.total) ?? trips.length};
  }

  async getAnalytics(id: number, period: TimePeriod): Promise<DriverAnalytics> {
    return (await apiService.get<DriverAnalytics>(`/drivers/${id}/analytics`, {period})).data || {};
  }
}

export const driversService = new DriversService();
export default driversService;
