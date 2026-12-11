// Mirrors the parts of floty-frontend-new/lib/services/user.service.ts the mobile app uses.
import {apiService} from './api.service';

export interface DirectoryUser {
  id: number;
  name: string;
  email: string;
  role: string;
  status?: string;
  phone?: string;
}

export interface UserListResponse {
  data: DirectoryUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

class UserService {
  async listUsers(params: {page: number; limit: number; search?: string; role?: string; status?: string}): Promise<UserListResponse> {
    const response = await apiService.get<UserListResponse>('/users/management/list', params);
    return response.data;
  }
}

export const userService = new UserService();
export default userService;
