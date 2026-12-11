// Read-only list calls the dashboard's fleet band makes. Endpoints, parameters and shapes mirror
// floty-frontend-new/lib/services/{vendor,route,geofence,attendance}.service.ts.
import {apiService} from './api.service';

/** A vehicle group (web "vendor"): a contractor or branch the vehicles belong to. */
export interface Vendor {
  id: number;
  clientId: number;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  isActive: boolean;
  vehicleCount: number;
  userCount: number;
}

export interface RouteSummary {
  id: number;
  name: string;
  description: string | null;
  isTwoWay: boolean;
  distance: number;
  duration: number;
  isArchived: boolean;
  pointCount: number;
  startName: string | null;
  endName: string | null;
  templateCount: number;
}

export interface Geofence {
  id: number;
  name: string;
  description?: string;
  type?: string;
  status?: string;
  vehicleAssignmentType?: 'all' | 'select' | string;
  driverAssignmentType?: 'all' | 'select' | string;
  vehicles?: unknown[];
  drivers?: unknown[];
  selectedVehicles?: unknown[];
  selectedDrivers?: unknown[];
}

export interface Shift {
  id: number;
  name: string;
  startTime: string;
  endTime: string;
  geofences: string[];
  vehicles: number;
  active: boolean;
  description?: string;
}

export interface VehicleShift {
  id: number;
  vehicleId: number;
  shiftId: number;
  dayOfWeek: number | null;
  isActive: boolean;
}

export interface Paged<T> {
  data: T[];
  total: number;
}

class FleetService {
  async listVendors(clientId?: number): Promise<Vendor[]> {
    const response = await apiService.get<Vendor[]>('/vendors', {clientId});
    return response.data ?? [];
  }

  async listRoutes(): Promise<RouteSummary[]> {
    const response = await apiService.get<RouteSummary[]>('/routes');
    return response.data ?? [];
  }

  async listGeofences(params: {page?: number; limit?: number} = {}): Promise<Paged<Geofence>> {
    const response = await apiService.get<Paged<Geofence> | Geofence[]>('/geofences', params);
    const body = response.data;
    if (Array.isArray(body)) return {data: body, total: body.length};
    return {data: body?.data ?? [], total: body?.total ?? body?.data?.length ?? 0};
  }

  async listShifts(): Promise<Shift[]> {
    const response = await apiService.get<Shift[]>('/attendance/shifts');
    return response.data ?? [];
  }

  async listVehicleShifts(): Promise<VehicleShift[]> {
    const response = await apiService.get<VehicleShift[]>('/vehicle-shifts');
    return response.data ?? [];
  }

  /** Web vehicleService.getAllVehicles: GET /vehicles?page&limit -> {data, total}. */
  async listVehicles(params: {page?: number; limit?: number} = {}): Promise<Paged<any>> {
    const response = await apiService.get<Paged<any>>('/vehicles', params);
    return {data: response.data?.data ?? [], total: response.data?.total ?? response.data?.data?.length ?? 0};
  }
}

export const fleetService = new FleetService();
