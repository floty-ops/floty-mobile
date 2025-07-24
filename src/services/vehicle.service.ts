import { apiService } from './api.service';

export interface Vehicle {
  id: number;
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
    id: number;
    name: string;
    phone?: string;
    email: string;
  } | null;
  driverAssigned?: {
    id: number;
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
  createdAt: string;
  updatedAt: string;
}

export interface VehicleFilters {
  status?: string;
  type?: string;
  fuelType?: string;
  search?: string;
}

export interface VehicleListResponse {
  data: Vehicle[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class VehicleService {
  private static instance: VehicleService;
  private baseUrl = '/vehicles';

  private constructor() {}

  static getInstance(): VehicleService {
    if (!VehicleService.instance) {
      VehicleService.instance = new VehicleService();
    }
    return VehicleService.instance;
  }

  async getAllVehiclesForClient(clientId: number, filters?: VehicleFilters): Promise<Vehicle[]> {
    if (!clientId) {
      throw new Error('Client ID is required');
    }
    
    console.log('VehicleService.getAllVehiclesForClient - clientId:', clientId, 'filters:', filters);
    
    const params: Record<string, any> = { clientId: Number(clientId) };
    
    // Add filter parameters if provided
    if (filters?.status) {
      params.status = filters.status;
    }
    if (filters?.type) {
      params.type = filters.type;
    }
    if (filters?.fuelType) {
      params.fuelType = filters.fuelType;
    }
    if (filters?.search) {
      params.search = filters.search;
    }
    
    const response = await apiService.get<Vehicle[]>(`${this.baseUrl}/get-all`, params);
    return response.data;
  }

  async getVehiclesWithPagination(params?: {
    clientId?: number;
    page?: number;
    limit?: number;
    status?: string;
    type?: string;
    fuelType?: string;
    search?: string;
  }): Promise<VehicleListResponse> {
    const cleanParams: Record<string, any> = {};
    
    if (params?.clientId) {
      cleanParams.clientId = Number(params.clientId);
    }
    if (params?.page !== undefined && params.page !== null) {
      cleanParams.page = Number(params.page);
    }
    if (params?.limit !== undefined && params.limit !== null) {
      cleanParams.limit = Number(params.limit);
    }
    if (params?.status) {
      cleanParams.status = params.status;
    }
    if (params?.type) {
      cleanParams.type = params.type;
    }
    if (params?.fuelType) {
      cleanParams.fuelType = params.fuelType;
    }
    if (params?.search) {
      cleanParams.search = params.search;
    }
    
    console.log('Vehicle Service - Clean Params:', cleanParams);
    
    const response = await apiService.get<VehicleListResponse>(this.baseUrl, cleanParams);
    return response.data;
  }

  async getVehicleById(id: number): Promise<Vehicle> {
    const response = await apiService.get<Vehicle>(`${this.baseUrl}/${id}`);
    return response.data;
  }

  async getClientVehicles(clientId: number): Promise<Vehicle[]> {
    const response = await apiService.get<Vehicle[]>(`${this.baseUrl}/client/${clientId}`);
    return response.data;
  }
}

export const vehicleService = VehicleService.getInstance(); 