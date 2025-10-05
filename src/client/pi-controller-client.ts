import axios, { AxiosInstance, AxiosRequestConfig } from "axios";
import https from "https";
import { Config } from "../config.js";
import { AuthManager } from "./auth.js";

/**
 * Pi-Controller REST API client
 */
export class PiControllerClient {
  private client: AxiosInstance;
  private authManager: AuthManager;

  constructor(private config: Config) {
    // Create axios instance with base configuration
    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout,
      headers: {
        "Content-Type": "application/json",
      },
      // TLS configuration
      httpsAgent: config.tlsVerify
        ? undefined
        : new https.Agent({
            rejectUnauthorized: false,
          }),
    });

    // Initialize auth manager
    this.authManager = new AuthManager(this.client, config);

    // Add request interceptor to attach auth token
    this.client.interceptors.request.use(
      async (config) => {
        // Skip auth for login and refresh endpoints to avoid circular dependency
        const url = config.url || "";
        if (url.includes("/auth/login") || url.includes("/auth/refresh")) {
          return config;
        }

        const token = await this.authManager.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Add response interceptor to handle token expiration
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // If 401 and we haven't already retried
        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            // Try to refresh token
            await this.authManager.refreshToken();
            // Retry original request with new token
            const token = await this.authManager.getToken();
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return this.client(originalRequest);
          } catch (refreshError) {
            // Refresh failed, need to re-authenticate
            await this.authManager.authenticate();
            const token = await this.authManager.getToken();
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return this.client(originalRequest);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  /**
   * Initialize authentication
   */
  async initialize(): Promise<void> {
    await this.authManager.authenticate();
  }

  /**
   * Make GET request
   */
  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  /**
   * Make POST request
   */
  async post<T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }

  /**
   * Make PUT request
   */
  async put<T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }

  /**
   * Make DELETE request
   */
  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }

  /**
   * Get the underlying axios instance (for advanced usage)
   */
  getAxiosInstance(): AxiosInstance {
    return this.client;
  }
}
