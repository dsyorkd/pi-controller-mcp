import { AxiosInstance } from "axios";
import { Config } from "../config.js";

interface AuthResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
}

/**
 * Manages authentication with pi-controller
 */
export class AuthManager {
  private token: string | null = null;
  private refreshTokenValue: string | null = null;
  private tokenExpiry: number | null = null;

  constructor(
    private client: AxiosInstance,
    private config: Config
  ) {}

  /**
   * Authenticate with pi-controller
   */
  async authenticate(): Promise<void> {
    if (this.config.apiKey) {
      // Use API key authentication
      this.token = this.config.apiKey;
      return;
    }

    if (this.config.username && this.config.password) {
      // Use username/password authentication
      try {
        const response = await this.client.post<AuthResponse>(
          "/api/v1/auth/login",
          {
            username: this.config.username,
            password: this.config.password,
          }
        );

        this.token = response.data.access_token;
        this.refreshTokenValue = response.data.refresh_token || null;

        // Calculate token expiry (default to 15 minutes if not provided)
        const expiresIn = response.data.expires_in || 900;
        this.tokenExpiry = Date.now() + (expiresIn * 1000);
      } catch (error: any) {
        throw new Error(
          `Authentication failed: ${error.response?.data?.message || error.message}`
        );
      }
    } else {
      throw new Error(
        "No authentication method configured. Set either PI_CONTROLLER_API_KEY or both PI_CONTROLLER_USERNAME and PI_CONTROLLER_PASSWORD"
      );
    }
  }

  /**
   * Get current auth token (authenticates if needed)
   */
  async getToken(): Promise<string | null> {
    // If using API key, return it directly
    if (this.config.apiKey) {
      return this.config.apiKey;
    }

    // Check if token exists and is not expired
    if (this.token && this.tokenExpiry) {
      const now = Date.now();
      const timeUntilExpiry = this.tokenExpiry - now;

      // Refresh if less than 5 minutes until expiry
      if (timeUntilExpiry < 5 * 60 * 1000) {
        try {
          await this.refreshToken();
        } catch (error) {
          // If refresh fails, re-authenticate
          await this.authenticate();
        }
      }
    } else if (!this.token) {
      // No token, authenticate
      await this.authenticate();
    }

    return this.token;
  }

  /**
   * Refresh the auth token
   */
  async refreshToken(): Promise<void> {
    if (!this.refreshTokenValue) {
      throw new Error("No refresh token available");
    }

    try {
      const response = await this.client.post<AuthResponse>(
        "/api/v1/auth/refresh",
        {
          refresh_token: this.refreshTokenValue,
        }
      );

      this.token = response.data.access_token;
      this.refreshTokenValue = response.data.refresh_token || this.refreshTokenValue;

      const expiresIn = response.data.expires_in || 900;
      this.tokenExpiry = Date.now() + (expiresIn * 1000);
    } catch (error: any) {
      throw new Error(
        `Token refresh failed: ${error.response?.data?.message || error.message}`
      );
    }
  }

  /**
   * Check if currently authenticated
   */
  isAuthenticated(): boolean {
    if (this.config.apiKey) {
      return true;
    }

    return this.token !== null && (
      this.tokenExpiry === null || this.tokenExpiry > Date.now()
    );
  }

  /**
   * Clear authentication state
   */
  clear(): void {
    this.token = null;
    this.refreshTokenValue = null;
    this.tokenExpiry = null;
  }
}
