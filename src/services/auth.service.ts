// Auth Service for React Native - Matches Frontend Implementation

import {apiService} from './api.service';
import socketService from './socket.service';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'super_admin' | 'admin' | 'manager' | 'driver' | 'viewer' | 'employee';
  clientId?: string | null;
  userId: string;
  address?: string;
  country?: string;
  dob?: string;
  gender?: string;
  profileImage?: string;
  phone?: string;
  status?: string;
  /** Free-form preferences saved on the profile (web: currency, ...). */
  profileData?: Record<string, any>;
}

export type ProfileUpdate = Pick<User, 'name'> &
  Partial<Pick<User, 'email' | 'phone' | 'address' | 'dob' | 'gender'>>;

export interface MobileImageFile {
  uri: string;
  name: string;
  type: string;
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
  /** Set when the session ended because the server rejected the token (401). */
  sessionExpired?: boolean;
}

class AuthService {
  private static instance: AuthService;
  private tokenKey = 'floty_accessToken';
  private userKey = 'floty_user';
  private currentUser: User | null = null;

  private constructor() {
    // Initialize by loading stored auth data
    this.loadStoredAuth();
  }

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  private async loadStoredAuth(): Promise<void> {
    try {
      const [token, userData] = await Promise.all([
        AsyncStorage.getItem(this.tokenKey),
        AsyncStorage.getItem(this.userKey)
      ]);

      if (token && userData) {
        const user = JSON.parse(userData);
        this.currentUser = user;
        apiService.setAccessToken(token);
        console.log('🔐 Loaded stored auth data:', { hasToken: !!token, user: user?.name });
      } else {
        console.log('🔐 No stored auth data found');
      }
    } catch (error) {
      console.error('Error loading stored auth data:', error);
    }
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await apiService.post<AuthResponse>('/auth/login', credentials);
      await this.setToken(response.data.token);
      await this.setUser(response.data.user);
      apiService.setAccessToken(response.data.token);
      
      // Initialize socket service with the new token
      await socketService.initializeWithToken(response.data.token);
      
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /** Emails a reset link; the link itself is completed on the web reset-password page. */
  async forgotPassword(email: string): Promise<{message: string}> {
    const response = await apiService.post<{message: string}>('/users/forgot-password', {email});
    return response.data;
  }

  async getProfile(): Promise<User> {
    // /auth/profile is a legacy, unvalidated duplicate of this route (it also
    // leaks the password hash). /users/profile is the endpoint the web app
    // uses and the one with proper DTO validation - stay aligned with it.
    const response = await apiService.get<User>('/users/profile');
    const profile = {...this.currentUser, ...response.data} as User;
    await this.setUser(profile);
    return profile;
  }

  async updateProfile(update: ProfileUpdate): Promise<User> {
    const response = await apiService.put<User>('/users/profile', update);
    const profile = {...this.currentUser, ...response.data} as User;
    await this.setUser(profile);
    return profile;
  }

  async uploadProfileImage(image: MobileImageFile): Promise<User> {
    const form = new FormData();
    form.append('image', image as any);
    // Returns { success, url, message } rather than a full user - not a User shape.
    const response = await apiService.upload<{success: boolean; url: string; message: string}>('/users/profile-image', form);
    const profile = {...this.currentUser, profileImage: response.data.url} as User;
    await this.setUser(profile);
    return profile;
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
      
      await this.clearAuth();
      apiService.setAccessToken(null);
    }
  }

  /** Local-only sign-out for an already-invalid token (no point calling /auth/logout with it). */
  async expireSession(): Promise<void> {
    socketService.disconnect();
    await this.clearAuth();
  }

  getAccessToken(): string | null {
    return apiService.getAccessToken();
  }

  getUser(): User | null {
    return this.currentUser;
  }

  async isAuthenticated(): Promise<boolean> {
    try {
      const token = await AsyncStorage.getItem(this.tokenKey);
      const userData = await AsyncStorage.getItem(this.userKey);
      return !!(token && userData);
    } catch (error) {
      console.error('Error checking authentication status:', error);
      return false;
    }
  }

  private async setToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem(this.tokenKey, token);
    apiService.setAccessToken(token);
      console.log('🔐 Token saved to storage');
    } catch (error) {
      console.error('Error saving token:', error);
    }
  }

  private async setUser(user: User): Promise<void> {
    try {
      await AsyncStorage.setItem(this.userKey, JSON.stringify(user));
    this.currentUser = user;
      console.log('🔐 User data saved to storage:', user.name);
    } catch (error) {
      console.error('Error saving user data:', error);
    }
  }

  private async clearAuth(): Promise<void> {
    try {
      await Promise.all([
        AsyncStorage.removeItem(this.tokenKey),
        AsyncStorage.removeItem(this.userKey)
      ]);
    apiService.setAccessToken(null);
    this.currentUser = null;
      console.log('🔐 Auth data cleared from storage');
    } catch (error) {
      console.error('Error clearing auth data:', error);
    }
  }
}

export const authService = AuthService.getInstance();
export default authService; 
