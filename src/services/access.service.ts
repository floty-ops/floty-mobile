// Mirrors floty-frontend-new/lib/services/access.service.ts (the parts the mobile app uses).
import {apiService} from './api.service';

export interface MyAccess {
  role: string;
  source: 'legacy' | 'custom';
  roleId: number | null;
  roleName?: string | null;
  scoped: boolean;
  groups: {id: number; name: string}[];
  vendor: {id: number; name: string} | null;
  permissions: string[];
}

export interface AccessUser {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  roleId: number | null;
  roleName: string | null;
  isSelf: boolean;
}

class AccessService {
  /** The signed-in user's effective permissions (legacy role defaults or a custom role). */
  async getMe(): Promise<MyAccess> {
    const response = await apiService.get<MyAccess>('/access/me');
    return response.data;
  }

  async getUsers(params?: {clientId?: number; search?: string}): Promise<AccessUser[]> {
    const response = await apiService.get<AccessUser[]>('/access/users', params);
    return response.data;
  }
}

export const accessService = new AccessService();
export default accessService;
