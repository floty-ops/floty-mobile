// Alert Service for React Native - Matches Frontend Implementation
import { apiService } from './api.service';

export type AlertType = 'geofence' | 'rule' | 'maintenance' | 'system' | 'other';
export type AlertStatus = 'active' | 'acknowledged' | 'resolved' | 'dismissed';
export type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface Vehicle {
  id: number;
  name: string;
  licensePlate: string;
  type: string;
}

export interface Driver {
  id: number;
  name: string;
  phone?: string;
}

export interface Alert {
  id: number;
  type: AlertType;
  status: AlertStatus;
  severity: AlertSeverity;
  title: string;
  message: string;
  vehicleId?: number;
  driverId?: number;
  vehicle?: Vehicle;
  driver?: Driver;
  clientId: number;
  geofenceId?: number;
  ruleId?: number;
  location?: {
    latitude: number;
    longitude: number;
    address?: string;
    speed?: number;
    heading?: number;
  };
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface ListAlertsParams {
  clientId: number;
  type?: AlertType;
  status?: AlertStatus;
  severity?: AlertSeverity;
  vehicleId?: number;
  driverId?: number;
  geofenceId?: number;
  ruleId?: number;
  page?: number;
  limit?: number;
  search?: string;
}

export interface ListAlertsResponse {
  data: Alert[];
  total: number;
  page: number;
  totalPages: number;
  hasNextPage: boolean;
}

export class AlertService {
  private baseUrl = '/alerts';

  async getAlerts(params: ListAlertsParams): Promise<ListAlertsResponse> {
    try {
      // Ensure numeric parameters are properly typed
      const processedParams = {
        ...params,
        clientId: Number(params.clientId),
        page: params.page ? Number(params.page) : undefined,
        limit: params.limit ? Number(params.limit) : undefined,
        vehicleId: params.vehicleId ? Number(params.vehicleId) : undefined,
        driverId: params.driverId ? Number(params.driverId) : undefined,
        geofenceId: params.geofenceId ? Number(params.geofenceId) : undefined,
        ruleId: params.ruleId ? Number(params.ruleId) : undefined,
      };
      
      const response = await apiService.get<ListAlertsResponse>(`${this.baseUrl}`, processedParams);
      console.log('📋 Alerts fetched successfully:', {
        count: response.data.data?.length || 0,
        total: response.data.total,
        page: response.data.page,
        timestamp: new Date().toISOString(),
      });
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching alerts:', error);
      throw error;
    }
  }

  async updateAlertStatus(id: number, status: AlertStatus): Promise<Alert> {
    try {
      const response = await apiService.patch<Alert>(`${this.baseUrl}/${id}/status`, { status });
      console.log('✅ Alert status updated:', {
        id,
        status,
        timestamp: new Date().toISOString(),
      });
      return response.data;
    } catch (error) {
      console.error('❌ Error updating alert status:', error);
      throw error;
    }
  }

  async getUnreadCount(clientId: number): Promise<number> {
    try {
      const response = await apiService.get<{ count: number }>(`${this.baseUrl}/unread-count`, { clientId: Number(clientId) });
      console.log('📊 Unread count fetched:', {
        count: response.data.count,
        clientId,
        timestamp: new Date().toISOString(),
      });
      return response.data.count;
    } catch (error) {
      console.error('❌ Error fetching unread count:', error);
      return 0;
    }
  }

  async getAlert(id: number): Promise<Alert> {
    try {
      const response = await apiService.get<Alert>(`${this.baseUrl}/${id}`);
      console.log('📋 Alert details fetched:', {
        id,
        title: response.data.title,
        timestamp: new Date().toISOString(),
      });
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching alert details:', error);
      throw error;
    }
  }
}

export const alertService = new AlertService(); 