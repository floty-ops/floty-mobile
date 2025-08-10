import { apiService } from './api.service';

export interface Vehicle {
  id: string | number;
  licensePlate: string;
  model?: string;
  year?: number;
  type: string;
  vin?: string;
  status: 'active' | 'inactive' | 'maintenance' | 'idle';
  fuelLevel?: number;
  batteryLevel?: number;
  mileage?: number;
  location?: {
    coordinates: [number, number];
    address: string;
  };
  driver?: {
    id: string | number;
    name: string;
    phone?: string;
    email: string;
  } | null;
  driverAssigned?: {
    id: string | number;
    name: string;
    phone?: string;
    email: string;
  } | null;
  name?: string;
  makeModel?: string;
  color?: string;
  fuelType?: string;
  odometer?: number;
  fuelTankCapacity?: number;
  engineSize?: number;
  batteryCapacity?: number;
  clientId?: number;
  client?: {
    id?: number;
    name: string;
  };
}

// New detailed vehicle interfaces
export interface VehicleDetailResponse {
  id: number;
  name: string;
  licensePlate: string;
  model: string;
  type: string;
  fuelType: string;
  vin: string;
  color: string;
  year: number;
  status: string;
  driver?: {
    id: number;
    name: string;
    email: string;
    phone: string;
    score: number;
    rating: number;
  };
  currentLocation: {
    address: string;
    coordinates: [number, number];
    lastUpdate: string;
    speed: number;
    heading: number;
    accuracy: number;
  };
  realTimeData: {
    isOnline: boolean;
    ignition: boolean;
    fuel: number;
    battery: number;
    temperature: number;
    odometer: number;
    engineHours: number;
    lastHeartbeat: string;
  };
  maintenance: {
    lastService: string;
    nextService: string;
    odometerAtService: number;
    serviceInterval: number;
    alerts: Array<{
      type: string;
      message: string;
      priority: string;
    }>;
  };
}

export interface PerformanceDataResponse {
  totalDistance: number;
  totalRouteDistance: number;
  averageSpeed: number;
  maxSpeed: number;
  fuelConsumption: number;
  fuelEfficiency: number;
  tripCount: number;
  drivingTime: number;
  idleTime: number;
  engineHours: number;
  period: string;
  startDate: string;
  endDate: string;
}

export interface ViolationsDataResponse {
  speedViolations: number;
  geofenceViolations: number;
  harshBraking: number;
  rapidAcceleration: number;
  idleViolations: number;
  details: Array<{
    type: string;
    time: string;
    location: string;
    value: string;
    severity: string;
    coordinates?: [number, number];
  }>;
  period: string;
  startDate: string;
  endDate: string;
}

export interface TripResponse {
  id: number;
  startTime: string;
  endTime: string;
  startLocation: string;
  endLocation: string;
  startCoordinates: [number, number];
  endCoordinates: [number, number];
  distance: number;
  duration: number;
  avgSpeed: number;
  maxSpeed: number;
  fuelUsed: number;
  route?: [number, number][];
}

export interface TripsResponse {
  trips: TripResponse[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DriverAnalyticsResponse {
  profile: {
    id: number;
    name: string;
    email: string;
    phone: string;
    score: number;
    rating: number;
  };
  safeDriving: number;
  fuelEfficiency: number;
  onTimePerformance: number;
  speedCompliance: number;
  totalTrips: number;
  totalDistance: number;
  totalViolations: number;
  period: string;
  startDate: string;
  endDate: string;
}

export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
}

export interface DistanceChartResponse {
  data: ChartDataPoint[];
  routeData: ChartDataPoint[];
  totalDistance: number;
  totalRouteDistance: number;
  period: string;
  granularity: 'daily' | 'weekly' | 'monthly';
}

export interface FuelChartResponse {
  data: ChartDataPoint[];
  totalConsumption: number;
  averageEfficiency: number;
  period: string;
  granularity: 'daily' | 'weekly' | 'monthly';
}

export type TimePeriod = 'today' | 'week' | 'month' | 'sixMonths' | 'year' | 'custom';

export interface CustomDateRange {
  startDate: string;
  endDate: string;
}

export interface VehicleFilters {
  status?: string[];
  type?: string[];
  fuelType?: string[];
  search?: string;
  driverAssigned?: boolean;
}

export interface VehicleListResponse {
  vehicles: Vehicle[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class VehicleService {
  private baseUrl = '/vehicles';

  async getAllVehiclesForClient(
    clientId: number,
    filters?: Partial<VehicleFilters>
  ): Promise<Vehicle[]> {
    try {
      const params = new URLSearchParams();
      params.append('clientId', clientId.toString());
      
      if (filters?.status && filters.status.length > 0) {
        params.append('status', filters.status.join(','));
      }
      if (filters?.type && filters.type.length > 0) {
        params.append('type', filters.type.join(','));
      }
      if (filters?.fuelType && filters.fuelType.length > 0) {
        params.append('fuelType', filters.fuelType.join(','));
      }
      if (filters?.search) {
        params.append('search', filters.search);
      }

      const response = await apiService.get<Vehicle[]>(`${this.baseUrl}/get-all/?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error loading vehicles:', error);
      throw error;
    }
  }

  async getVehiclesWithPagination(
    clientId: number,
    page: number = 1,
    limit: number = 10,
    filters?: Partial<VehicleFilters>
  ): Promise<VehicleListResponse> {
    try {
      const params = new URLSearchParams();
      params.append('clientId', clientId.toString());
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      
      if (filters?.status && filters.status.length > 0) {
        params.append('status', filters.status.join(','));
      }
      if (filters?.type && filters.type.length > 0) {
        params.append('type', filters.type.join(','));
      }
      if (filters?.fuelType && filters.fuelType.length > 0) {
        params.append('fuelType', filters.fuelType.join(','));
      }
      if (filters?.search) {
        params.append('search', filters.search);
      }

      const response = await apiService.get<VehicleListResponse>(`${this.baseUrl}/?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error loading vehicles with pagination:', error);
      throw error;
    }
  }

  async getVehicleById(id: number): Promise<Vehicle> {
    try {
      const response = await apiService.get<Vehicle>(`${this.baseUrl}/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error loading vehicle:', error);
      throw error;
    }
  }

  async getClientVehicles(clientId: number): Promise<Vehicle[]> {
    try {
      const response = await apiService.get<Vehicle[]>(`${this.baseUrl}/client/${clientId}/vehicles`);
      return response.data;
    } catch (error) {
      console.error('Error loading client vehicles:', error);
      throw error;
    }
  }

  // New detailed vehicle methods
  async getVehicleDetail(vehicleId: number): Promise<VehicleDetailResponse> {
    try {
      const response = await apiService.get<VehicleDetailResponse>(`${this.baseUrl}/${vehicleId}/detail`);
      return response.data;
    } catch (error) {
      console.error('Error fetching vehicle details:', error);
      throw error;
    }
  }

  async getVehiclePerformance(
    vehicleId: number,
    period: TimePeriod = 'month',
    customRange?: CustomDateRange
  ): Promise<PerformanceDataResponse> {
    try {
      const params = new URLSearchParams();
      params.append('period', period);
      
      if (period === 'custom' && customRange) {
        params.append('startDate', customRange.startDate);
        params.append('endDate', customRange.endDate);
      }
      
      const response = await apiService.get<PerformanceDataResponse>(`${this.baseUrl}/${vehicleId}/performance`, {
        period: period,
        ...(period === 'custom' && customRange ? {
          startDate: customRange.startDate,
          endDate: customRange.endDate
        } : {})
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching performance data:', error);
      throw error;
    }
  }

  async getVehicleViolations(
    vehicleId: number,
    period: TimePeriod = 'month',
    customRange?: CustomDateRange
  ): Promise<ViolationsDataResponse> {
    try {
      const params = new URLSearchParams();
      params.append('period', period);
      
      if (period === 'custom' && customRange) {
        params.append('startDate', customRange.startDate);
        params.append('endDate', customRange.endDate);
      }
      
      const response = await apiService.get<ViolationsDataResponse>(`${this.baseUrl}/${vehicleId}/violations`, {
        period: period,
        ...(period === 'custom' && customRange ? {
          startDate: customRange.startDate,
          endDate: customRange.endDate
        } : {})
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching violations data:', error);
      throw error;
    }
  }

  async getVehicleTrips(
    vehicleId: number,
    page: number = 1,
    limit: number = 10,
    period?: TimePeriod,
    customRange?: CustomDateRange
  ): Promise<TripsResponse> {
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      
      if (period) {
        params.append('period', period);
        if (period === 'custom' && customRange) {
          params.append('startDate', customRange.startDate);
          params.append('endDate', customRange.endDate);
        }
      }
      
      const response = await apiService.get<TripsResponse>(`${this.baseUrl}/${vehicleId}/trips`, {
        page: page.toString(),
        limit: limit.toString(),
        ...(period ? {
          period: period,
          ...(period === 'custom' && customRange ? {
            startDate: customRange.startDate,
            endDate: customRange.endDate
          } : {})
        } : {})
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching trips data:', error);
      throw error;
    }
  }

  async getVehicleDriverAnalytics(
    vehicleId: number,
    period: TimePeriod = 'month',
    customRange?: CustomDateRange
  ): Promise<DriverAnalyticsResponse> {
    try {
      const params = new URLSearchParams();
      params.append('period', period);
      
      if (period === 'custom' && customRange) {
        params.append('startDate', customRange.startDate);
        params.append('endDate', customRange.endDate);
      }
      
      const response = await apiService.get<DriverAnalyticsResponse>(`${this.baseUrl}/${vehicleId}/driver-analytics`, {
        period: period,
        ...(period === 'custom' && customRange ? {
          startDate: customRange.startDate,
          endDate: customRange.endDate
        } : {})
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching driver analytics:', error);
      throw error;
    }
  }

  async refreshRealTimeData(vehicleId: number) {
    try {
      const response = await apiService.get<{
        currentLocation: VehicleDetailResponse['currentLocation'];
        realTimeData: VehicleDetailResponse['realTimeData'];
      }>(`${this.baseUrl}/${vehicleId}/real-time`);
      
      return response.data;
    } catch (error) {
      console.error('Error refreshing real-time data:', error);
      throw error;
    }
  }

  async getVehicleDistanceChart(
    vehicleId: number,
    period: TimePeriod = 'month',
    customRange?: CustomDateRange
  ): Promise<DistanceChartResponse> {
    try {
      const params = new URLSearchParams();
      params.append('period', period);
      
      if (period === 'custom' && customRange) {
        params.append('startDate', customRange.startDate);
        params.append('endDate', customRange.endDate);
      }
      
      const response = await apiService.get<DistanceChartResponse>(`${this.baseUrl}/${vehicleId}/chart/distance`, {
        period: period,
        ...(period === 'custom' && customRange ? {
          startDate: customRange.startDate,
          endDate: customRange.endDate
        } : {})
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching distance chart data:', error);
      throw error;
    }
  }

  async getVehicleFuelChart(
    vehicleId: number,
    period: TimePeriod = 'month',
    customRange?: CustomDateRange
  ): Promise<FuelChartResponse> {
    try {
      const params = new URLSearchParams();
      params.append('period', period);
      
      if (period === 'custom' && customRange) {
        params.append('startDate', customRange.startDate);
        params.append('endDate', customRange.endDate);
      }
      
      const response = await apiService.get<FuelChartResponse>(`${this.baseUrl}/${vehicleId}/chart/fuel`, {
        period: period,
        ...(period === 'custom' && customRange ? {
          startDate: customRange.startDate,
          endDate: customRange.endDate
        } : {})
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching fuel chart data:', error);
      throw error;
    }
  }

  async getOptimizedRoutePlaybackData(
    vehicleId: string,
    params: {
      startDate: string;
      endDate: string;
      includeEvents: boolean;
      compression: 'none' | 'medium' | 'high';
      page: number;
      limit: number;
    }
  ): Promise<any> {
    try {
      const queryParams = new URLSearchParams();
      queryParams.append('startDate', params.startDate);
      queryParams.append('endDate', params.endDate);
      queryParams.append('includeEvents', params.includeEvents.toString());
      queryParams.append('compression', params.compression);
      queryParams.append('page', params.page.toString());
      queryParams.append('limit', params.limit.toString());

      const response = await apiService.get(`${this.baseUrl}/${vehicleId}/playback/optimized?${queryParams.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching route playback data:', error);
      throw error;
    }
  }
}

export const vehicleService = new VehicleService(); 