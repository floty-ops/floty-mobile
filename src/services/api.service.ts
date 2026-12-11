// API Service for React Native - mirrors the web client's (floty-frontend-new/lib/services/api.service.ts)
// response handling so both apps surface the same errors for the same server responses.
import { getApiUrl } from '../config/app.config';

const API_BASE_URL = getApiUrl();
const REQUEST_TIMEOUT_MS = 30000;
const UPLOAD_TIMEOUT_MS = 60000;
// Only idempotent reads are retried. Retrying a POST after a timeout can create duplicates
// (the server may have processed the first attempt), so writes fail fast instead.
const RETRY_DELAYS_MS = [1000, 2000, 4000];

export interface ApiResponse<T = any> {
  data: T;
  message?: string;
  status: number;
}

export interface ApiError {
  message: string;
  status: number;
  errors?: any;
}

type Params = Record<string, any>;

const log = (...args: unknown[]) => {
  if (__DEV__) console.log(...args);
};

/** Same wording rules as the web client so users see identical messages on both platforms. */
function formatFriendlyErrorMessage(rawMessage: unknown, status?: number): string {
  if (Array.isArray(rawMessage)) {
    // Nest's ValidationPipe returns an array of messages.
    const joined = rawMessage.filter(item => typeof item === 'string').join('. ');
    if (joined) return joined;
  }
  if (!rawMessage || typeof rawMessage !== 'string') {
    return status ? defaultMessageFor(status) : 'An unexpected error occurred';
  }
  if (
    rawMessage.includes('violates foreign key constraint') ||
    rawMessage.includes('is still referenced from table') ||
    rawMessage.includes('FOREIGN_KEY_VIOLATION')
  ) {
    const referencedMatch =
      rawMessage.match(/is still referenced from table ["']?(\w+)["']?/i) ||
      rawMessage.match(/violates foreign key constraint .* on table ["']?(\w+)["']?/i);
    const related = referencedMatch ? ` (${referencedMatch[1].replace(/_/g, ' ')})` : '';
    return `Cannot delete or modify this item because it is still linked to other records in the system${related}. Please remove or reassign the associated records first.`;
  }
  if (rawMessage.includes('duplicate key value violates unique constraint') || rawMessage.includes('DUPLICATE_ENTRY')) {
    return 'A record with these details already exists. Please check your entries and try again.';
  }
  return rawMessage;
}

function defaultMessageFor(status: number): string {
  switch (status) {
    case 400: return 'Please check your input and try again.';
    case 401: return 'Your session has expired. Please sign in again.';
    case 403: return "You don't have permission to do this.";
    case 404: return 'The requested item was not found.';
    case 409: return 'This conflicts with the current state. Refresh and try again.';
    case 422: return 'Please check your input and try again.';
    case 429: return 'Too many requests. Please wait a moment and try again.';
    case 502:
    case 503: return 'The server is temporarily unavailable. Please try again shortly.';
    case 504: return 'The server took too long to respond. Please try again.';
    default: return status >= 500 ? 'Something went wrong on the server. Please try again later.' : `Request failed with status ${status}`;
  }
}

function isNetworkFailure(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    error.name === 'AbortError' ||
    message.includes('network request failed') ||
    message.includes('timeout') ||
    message.includes('aborted')
  );
}

/** Normalises anything thrown by a request into the ApiError shape screens rely on. */
export function toApiError(error: unknown): ApiError {
  if (error && typeof error === 'object' && 'status' in error && 'message' in error) {
    return error as ApiError;
  }
  if (isNetworkFailure(error)) {
    return { message: 'Unable to reach the server. Check your internet connection and try again.', status: 0 };
  }
  return { message: error instanceof Error ? error.message : 'An unexpected error occurred', status: 0 };
}

export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const message = toApiError(error).message;
  return message || fallback;
}

class ApiService {
  private static instance: ApiService;
  private baseURL: string;
  private accessToken: string | null = null;
  private unauthorizedListeners = new Set<() => void>();

  private constructor() {
    this.baseURL = API_BASE_URL;
    log('🚀 API Service initialized', { baseURL: this.baseURL });
  }

  static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  getBaseUrl(): string {
    return this.baseURL;
  }

  /**
   * Called when an authenticated request is rejected with 401 (expired or revoked token),
   * the mobile equivalent of the web client's redirect to /login?expired=true.
   */
  onUnauthorized(listener: () => void): () => void {
    this.unauthorizedListeners.add(listener);
    return () => this.unauthorizedListeners.delete(listener);
  }

  private headers(json = true): Record<string, string> {
    const headers: Record<string, string> = {};
    if (json) headers['Content-Type'] = 'application/json';
    if (this.accessToken) headers.Authorization = `Bearer ${this.accessToken}`;
    return headers;
  }

  private buildUrl(endpoint: string, params?: Params): string {
    const url = `${this.baseURL}${endpoint}`;
    if (!params) return url;
    const query = Object.keys(params)
      .filter(key => params[key] !== undefined && params[key] !== null && params[key] !== '')
      .map(key => {
        const value = params[key];
        const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
        return `${encodeURIComponent(key)}=${encodeURIComponent(stringValue)}`;
      })
      .join('&');
    if (!query) return url;
    return `${url}${url.includes('?') ? '&' : '?'}${query}`;
  }

  private async handleResponse<T>(response: Response, hadToken: boolean): Promise<ApiResponse<T>> {
    if (!response.ok) {
      const errorData: any = await response.json().catch(() => ({}));
      if (response.status === 401 && hadToken) {
        this.unauthorizedListeners.forEach(listener => listener());
      }
      const error: ApiError = {
        message: formatFriendlyErrorMessage(errorData?.message, response.status),
        status: response.status,
        errors: errorData?.errors,
      };
      log('❌ API error', { url: response.url, status: response.status, message: error.message });
      throw error;
    }

    if (response.status === 204) {
      return { data: null as T, status: response.status };
    }

    const text = await response.text();
    let data: T;
    try {
      data = text ? JSON.parse(text) : (null as T);
    } catch {
      data = text as unknown as T;
    }
    return { data, status: response.status };
  }

  private async send<T>(method: string, url: string, body?: string | FormData, json = true, timeoutMs = REQUEST_TIMEOUT_MS): Promise<ApiResponse<T>> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    const hadToken = !!this.accessToken;
    log(`🌐 ${method} ${url}`);
    try {
      const response = await fetch(url, { method, headers: this.headers(json), body, signal: controller.signal });
      return await this.handleResponse<T>(response, hadToken);
    } catch (error) {
      throw toApiError(error);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private async withRetry<T>(request: () => Promise<ApiResponse<T>>, attempt = 0): Promise<ApiResponse<T>> {
    try {
      return await request();
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.status === 0 && attempt < RETRY_DELAYS_MS.length) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
        return this.withRetry(request, attempt + 1);
      }
      throw apiError;
    }
  }

  async get<T>(endpoint: string, params?: Params): Promise<ApiResponse<T>> {
    const url = this.buildUrl(endpoint, params);
    return this.withRetry(() => this.send<T>('GET', url));
  }

  async post<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.send<T>('POST', this.buildUrl(endpoint), data !== undefined ? JSON.stringify(data) : undefined);
  }

  async put<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.send<T>('PUT', this.buildUrl(endpoint), data !== undefined ? JSON.stringify(data) : undefined);
  }

  async patch<T>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.send<T>('PATCH', this.buildUrl(endpoint), data !== undefined ? JSON.stringify(data) : undefined);
  }

  async delete<T>(endpoint: string, params?: Params): Promise<ApiResponse<T>> {
    return this.send<T>('DELETE', this.buildUrl(endpoint, params));
  }

  /** Multipart upload; fetch sets the multipart boundary itself, so no Content-Type header. */
  async upload<T>(endpoint: string, formData: FormData): Promise<ApiResponse<T>> {
    return this.send<T>('POST', this.buildUrl(endpoint), formData, false, UPLOAD_TIMEOUT_MS);
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.send('GET', `${this.baseURL}/health`, undefined, true, 10000);
      return true;
    } catch {
      return false;
    }
  }

  testConnectivity(): Promise<boolean> {
    return this.healthCheck();
  }
}

export const apiService = ApiService.getInstance();
export default apiService;
