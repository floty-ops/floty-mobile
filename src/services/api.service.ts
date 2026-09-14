// API Service for React Native - Matches Frontend Implementation
import { getApiUrl } from '../config/app.config';

const API_BASE_URL = getApiUrl();

interface ApiResponse<T = any> {
  data: T;
  message?: string;
  status: number;
}

interface ApiError {
  message: string;
  status: number;
  errors?: any;
}

interface NetworkStatus {
  isConnected: boolean;
  lastCheck: Date;
  responseTime: number;
  errorCount: number;
}

class ApiService {
  private static instance: ApiService;
  private baseURL: string;
  private accessToken: string | null = null;
  private networkStatus: NetworkStatus = {
    isConnected: false,
    lastCheck: new Date(),
    responseTime: 0,
    errorCount: 0,
  };
  private retryDelays = [1000, 2000, 4000]; // Progressive retry delays

  private constructor() {
    this.baseURL = API_BASE_URL;
    console.log('🚀 API Service initialized', {
      baseURL: this.baseURL,
      timestamp: new Date().toISOString(),
    });
  }

  static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  setAccessToken(token: string | null): void {
    this.accessToken = token;
    console.log('🔑 Access token updated', {
      hasToken: !!token,
      tokenPreview: token ? `***${token.slice(-4)}` : 'null',
      timestamp: new Date().toISOString(),
    });
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  private getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }
    
    return headers;
  }

  // Network connectivity test
  async testConnectivity(): Promise<boolean> {
    const startTime = Date.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
    
    try {
      const response = await fetch(`${this.baseURL}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      const responseTime = Date.now() - startTime;
      this.networkStatus = {
        isConnected: response.ok,
        lastCheck: new Date(),
        responseTime,
        errorCount: response.ok ? 0 : this.networkStatus.errorCount + 1,
      };
      
      console.log('🌐 Network connectivity test:', {
        isConnected: this.networkStatus.isConnected,
        responseTime: `${responseTime}ms`,
        status: response.status,
        timestamp: new Date().toISOString(),
      });
      
      return response.ok;
    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.networkStatus = {
        isConnected: false,
        lastCheck: new Date(),
        responseTime,
        errorCount: this.networkStatus.errorCount + 1,
      };
      
      console.error('❌ Network connectivity test failed:', {
        error: error instanceof Error ? error.message : String(error),
        responseTime: `${responseTime}ms`,
        errorCount: this.networkStatus.errorCount,
        timestamp: new Date().toISOString(),
      });
      
      return false;
    }
  }

  // Get current network status
  getNetworkStatus(): NetworkStatus {
    return { ...this.networkStatus };
  }

  // Helper function to create a timeout controller
  private createTimeoutController(timeoutMs: number): { controller: AbortController; timeoutId: NodeJS.Timeout } {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    return { controller, timeoutId };
  }

  // Retry logic with exponential backoff
  private async retryRequest<T>(
    requestFn: () => Promise<ApiResponse<T>>,
    retryCount: number = 0
  ): Promise<ApiResponse<T>> {
    try {
      return await requestFn();
    } catch (error) {
      const isNetworkError = error instanceof Error && 
        (error.message.includes('Network request failed') || 
         error.message.includes('fetch') ||
         error.message.includes('timeout') ||
         error.message.includes('aborted'));
      
      if (isNetworkError && retryCount < this.retryDelays.length) {
        const delay = this.retryDelays[retryCount];
        console.log(`🔄 Retrying request in ${delay}ms (attempt ${retryCount + 1}/${this.retryDelays.length})`);
        
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.retryRequest(requestFn, retryCount + 1);
      }
      
      throw error;
    }
  }

  private async handleResponse<T>(response: Response): Promise<ApiResponse<T>> {
    console.log('📡 Response status:', response.status);
    console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));
    
    if (!response.ok) {
      let errorData: any = {};
      try {
        errorData = await response.json();
      } catch (e) {
        console.warn('⚠️ Could not parse error response as JSON, using fallback error message');
      }
      
      // Enhanced error messages based on status codes
      let errorMessage = errorData.message || this.getErrorMessage(response.status);
      
      const error: ApiError = {
        message: errorMessage,
        status: response.status,
        errors: errorData.errors,
      };
      
      console.error('❌ API Error Details:', {
        status: response.status,
        statusText: response.statusText,
        url: response.url,
        message: errorMessage,
        serverErrors: errorData.errors,
        timestamp: new Date().toISOString(),
      });
      
      throw error;
    }

    let data: T;
    try {
      data = await response.json();
      console.log('✅ API Response Success:', {
        status: response.status,
        dataType: typeof data,
        dataKeys: data && typeof data === 'object' ? Object.keys(data) : 'primitive',
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      console.error('❌ Failed to parse response JSON:', e);
      throw new Error('Invalid JSON response from server');
    }
    
    return {
      data,
      status: response.status,
    };
  }

  private getErrorMessage(status: number): string {
    switch (status) {
      case 400:
        return 'Bad Request - Please check your input data';
      case 401:
        return 'Unauthorized - Please log in again';
      case 403:
        return 'Forbidden - You don\'t have permission to access this resource';
      case 404:
        return 'Not Found - The requested resource was not found';
      case 409:
        return 'Conflict - The request conflicts with current state';
      case 422:
        return 'Validation Error - Please check your input data';
      case 429:
        return 'Too Many Requests - Please try again later';
      case 500:
        return 'Internal Server Error - Please try again later';
      case 502:
        return 'Bad Gateway - Server is temporarily unavailable';
      case 503:
        return 'Service Unavailable - Server is temporarily unavailable';
      case 504:
        return 'Gateway Timeout - Request timed out';
      default:
        return `HTTP Error ${status} - An unexpected error occurred`;
    }
  }

  async get<T>(endpoint: string, params?: Record<string, any>): Promise<ApiResponse<T>> {
    return this.retryRequest(async () => {
    const url = new URL(`${this.baseURL}${endpoint}`);
    
    if (params) {
      Object.keys(params).forEach(key => {
        const value = params[key];
        if (value !== undefined && value !== null && value !== '') {
          const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
          url.searchParams.append(key, stringValue);
        }
      });
    }

    console.log('🌐 GET Request URL:', url.toString());
    console.log('🌐 GET Request headers:', this.getAuthHeaders());

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: this.getAuthHeaders(),
          signal: controller.signal,
      });

        clearTimeout(timeoutId);
      return this.handleResponse<T>(response);
    } catch (error) {
        clearTimeout(timeoutId);
      throw error;
    }
    });
  }

  async post<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.retryRequest(async () => {
    const url = `${this.baseURL}${endpoint}`;
    console.log('🌐 POST Request URL:', url);
    console.log('🌐 POST Request headers:', this.getAuthHeaders());
    console.log('🌐 POST Request data:', data);
      
      const { controller, timeoutId } = this.createTimeoutController(30000);
    
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: data ? JSON.stringify(data) : undefined,
          signal: controller.signal,
      });

        clearTimeout(timeoutId);
      return this.handleResponse<T>(response);
    } catch (error) {
        clearTimeout(timeoutId);
      throw error;
    }
    });
  }

  async put<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.retryRequest(async () => {
    const url = `${this.baseURL}${endpoint}`;
    console.log('🌐 PUT Request URL:', url);
    console.log('🌐 PUT Request data:', data);
    
      const {controller, timeoutId} = this.createTimeoutController(30000);
      try {
        const response = await fetch(url, {
          method: 'PUT',
          headers: this.getAuthHeaders(),
          body: data ? JSON.stringify(data) : undefined,
          signal: controller.signal,
        });
        return await this.handleResponse<T>(response);
      } finally {
        clearTimeout(timeoutId);
      }
    });
  }

  async patch<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.retryRequest(async () => {
    const url = `${this.baseURL}${endpoint}`;
    console.log('🌐 PATCH Request URL:', url);
    console.log('🌐 PATCH Request data:', data);
    
      const {controller, timeoutId} = this.createTimeoutController(30000);
      try {
        const response = await fetch(url, {
          method: 'PATCH',
          headers: this.getAuthHeaders(),
          body: data ? JSON.stringify(data) : undefined,
          signal: controller.signal,
        });
        return await this.handleResponse<T>(response);
      } finally {
        clearTimeout(timeoutId);
      }
    });
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.retryRequest(async () => {
    const url = `${this.baseURL}${endpoint}`;
    console.log('🌐 DELETE Request URL:', url);
    
      const {controller, timeoutId} = this.createTimeoutController(30000);
      try {
        const response = await fetch(url, {
          method: 'DELETE',
          headers: this.getAuthHeaders(),
          signal: controller.signal,
        });
        return await this.handleResponse<T>(response);
      } finally {
        clearTimeout(timeoutId);
      }
    });
  }

  async upload<T>(endpoint: string, formData: FormData): Promise<ApiResponse<T>> {
    return this.retryRequest(async () => {
      const url = `${this.baseURL}${endpoint}`;
      const headers: Record<string, string> = {};
      if (this.accessToken) headers.Authorization = `Bearer ${this.accessToken}`;
      const {controller, timeoutId} = this.createTimeoutController(60000);
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers,
          body: formData,
          signal: controller.signal,
        });
        return await this.handleResponse<T>(response);
      } finally {
        clearTimeout(timeoutId);
      }
    });
  }

  // Health check method to test API connectivity
  async healthCheck(): Promise<boolean> {
    try {
      console.log('🏥 Testing API health...', {
        baseURL: this.baseURL,
        healthEndpoint: `${this.baseURL}/health`,
        timestamp: new Date().toISOString(),
      });
      
      const {controller, timeoutId} = this.createTimeoutController(10000);
      const response = await fetch(`${this.baseURL}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      
      if (response.ok) {
        console.log('✅ API health check passed', {
          status: response.status,
          statusText: response.statusText,
          timestamp: new Date().toISOString(),
        });
        return true;
      } else {
        console.log('❌ API health check failed', {
          status: response.status,
          statusText: response.statusText,
          url: response.url,
          timestamp: new Date().toISOString(),
        });
        return false;
      }
    } catch (error) {
      console.error('❌ API health check error', {
        error: error instanceof Error ? error.message : String(error),
        baseURL: this.baseURL,
        timestamp: new Date().toISOString(),
      });
      return false;
    }
  }
}

export const apiService = ApiService.getInstance();
export default apiService; 
