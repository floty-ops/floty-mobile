// Mirrors floty-frontend-new/lib/services/client.service.ts (the parts the mobile app uses).
import {apiService} from './api.service';

export interface ClientFeatureFlag {
  enabled: boolean;
  customSettings?: any;
}

export interface Client {
  id: string;
  clientId: string;
  name: string;
  status: 'active' | 'inactive' | 'suspended' | 'pending';
  plan: 'basic' | 'premium' | 'enterprise' | 'custom';
  features: Record<string, ClientFeatureFlag>;
  limits: {
    maxVehicles?: number;
    maxDrivers?: number;
    maxGeofences?: number;
    dataRetentionDays?: number;
    maxSimCards?: number;
  };
  branding?: {logo?: string; primaryColor?: string; secondaryColor?: string; companyName?: string};
  settings?: {timezone?: string; currency?: string; language?: string; fuelPrice?: number};
}

class ClientService {
  async getMyClient(): Promise<Client> {
    const response = await apiService.get<Client>('/clients/my-client');
    return response.data;
  }

  isFeatureEnabled(client: Client, featureId: string): boolean {
    return client.features?.[featureId]?.enabled || false;
  }
}

export const clientService = new ClientService();
export default clientService;
