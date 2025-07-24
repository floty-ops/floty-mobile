// Auth Service for React Native - Matches Frontend Implementation

import {apiService} from './api.service';
import socketService from './socket.service';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'super_admin' | 'admin' | 'manager' | 'driver' | 'viewer';
  clientId?: string | null;
  userId: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

class AuthService {
  private static instance: AuthService;
  private tokenKey = 'accessToken';
  private userKey = 'user';
  private currentUser: User | null = null;

  private constructor() {}

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await apiService.post<AuthResponse>('/auth/login', credentials);
      this.setToken(response.data.token);
      this.setUser(response.data.user);
      apiService.setAccessToken(response.data.token);
      
      // Initialize socket service with the new token
      await socketService.initializeWithToken(response.data.token);
      
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      // Call logout endpoint if available
      await apiService.post('/auth/logout');
    } catch (error) {
      console.warn('Logout endpoint failed, continuing with local cleanup');
    } finally {
      // Disconnect socket service
      socketService.disconnect();
      
      this.clearAuth();
      apiService.setAccessToken(null);
    }
  }

  getAccessToken(): string | null {
    // For React Native, we'll use a simple in-memory storage for now
    // In production, you'd want to use SecureStore or similar
    return apiService.getAccessToken();
  }

  getUser(): User | null {
    // Return the current user from memory
    return this.currentUser;
  }

  private setToken(token: string): void {
    // For React Native, we'll use API service to store token
    apiService.setAccessToken(token);
  }

  private setUser(user: User): void {
    // Store user in memory
    this.currentUser = user;
  }

  private clearAuth(): void {
    // Clear from API service and memory
    apiService.setAccessToken(null);
    this.currentUser = null;
  }
}

export const authService = AuthService.getInstance();
export default authService; 