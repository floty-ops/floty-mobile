import {apiService} from './api.service';

export interface DriverVehicle {
  id: number;
  name?: string;
  licensePlate?: string;
}

export interface DriverLiveVehicle {
  id: string;
  licensePlate: string;
  status: 'active' | 'idle' | 'inactive';
  location?: {coordinates: [number, number]; address: string};
  speed: number;
  fuel: number;
  battery: number;
  lastUpdated: string;
  ignition?: string;
  movement?: string;
}

export interface DriverCheckpoint {
  id?: string;
  name: string;
  type?: string;
  address?: string;
  location?: {
    address?: string;
    coordinates?: [number, number];
  };
  scheduledTime?: string;
  stayDuration?: number;
  status?: string;
  actualArrival?: string;
  actualDeparture?: string;
}

export interface DriverJob {
  id: number;
  jobTitle: string;
  description?: string;
  notes?: string;
  status: string;
  priority: string;
  startTime?: string;
  completionTime?: string;
  actualStartTime?: string;
  actualCompletionTime?: string;
  distance?: number;
  duration?: number;
  repeatJob?: boolean;
  repeatFrequency?: string;
  checkpoints: DriverCheckpoint[];
  assignedVehicle?: DriverVehicle;
  logs?: Array<{id: number; eventType: string; timestamp: string}>;
  geofenceBreaches?: Array<{id: number; createdAt: string}>;
}

export interface DriverJobListResponse {
  jobs: DriverJob[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface DriverJobStats {
  totalJobs: number;
  completedJobs: number;
  inProgressJobs: number;
  scheduledJobs: number;
  delayedJobs: number;
  todayJobs: number;
  overdueJobs: number;
  activeJobs: number;
}

export interface DriverAttendance {
  id: number;
  vehicleId: number;
  driverId?: number;
  date: string;
  checkInTime?: string;
  checkOutTime?: string;
  status: 'present' | 'absent' | 'late' | 'on_leave';
  geofence?: string;
  lateBy?: string;
  duration?: string;
  regularHours?: string;
  overtimeHours?: string;
  vehicle?: DriverVehicle & {plateNumber?: string};
  shift?: {id: number; name: string; startTime: string; endTime: string};
}

class DriverService {
  async getAssignedVehicles(clientId?: string | null): Promise<DriverLiveVehicle[]> {
    const response = await apiService.get<DriverLiveVehicle[]>('/vehicles/live-tracking', {
      ...(clientId ? {clientId: Number(clientId)} : {}),
    });
    return Array.isArray(response.data) ? response.data : [];
  }

  async getMyJobs(status?: string): Promise<DriverJobListResponse> {
    const params: Record<string, string | number> = {
      page: 1,
      limit: 100,
      sortBy: 'startTime',
      sortOrder: 'DESC',
    };
    if (status && status !== 'all') {
      params.status = status;
    }
    const response = await apiService.get<DriverJobListResponse>('/jobs/enhanced-list', params);
    return response.data;
  }

  async getJobStats(): Promise<DriverJobStats> {
    const response = await apiService.get<DriverJobStats>('/jobs/stats');
    return response.data;
  }

  async getJob(jobId: number): Promise<DriverJob> {
    const response = await apiService.get<DriverJob>(`/jobs/fetch-job/${jobId}`);
    return response.data;
  }

  async startJob(jobId: number): Promise<DriverJob> {
    const response = await apiService.post<DriverJob>('/jobs/start-job', {jobId});
    return response.data;
  }

  async endJob(jobId: number): Promise<DriverJob> {
    const response = await apiService.post<DriverJob>('/jobs/end-job', {jobId});
    return response.data;
  }

  async getMyAttendance(date: string, driverId: string | number, clientId?: string | null): Promise<DriverAttendance[]> {
    const response = await apiService.get<DriverAttendance[]>('/attendance/by-date', {
      date,
      ...(clientId ? {clientId} : {}),
    });
    return response.data.filter(record => String(record.driverId) === String(driverId));
  }
}

export const driverService = new DriverService();
export default driverService;
