/**
 * Type definitions for pi-controller API responses
 */

export interface Cluster {
  id: number;
  name: string;
  description?: string;
  k3s_version: string;
  status: "pending" | "provisioning" | "ready" | "error";
  created_at: string;
  updated_at: string;
}

export interface ClusterStatus {
  cluster_id: number;
  name: string;
  status: string;
  nodes: {
    total: number;
    ready: number;
    masters: number;
    workers: number;
  };
  health: {
    status: string;
    api_server: string;
    etcd?: string;
  };
  version: string;
}

export interface Node {
  id: number;
  cluster_id?: number;
  name: string;
  ip_address: string;
  architecture: "arm64" | "armv7";
  role?: "master" | "worker";
  status: "discovered" | "provisioning" | "ready" | "error";
  created_at: string;
  updated_at: string;
  gpio_devices?: GPIODevice[];
}

export interface NodeMetrics {
  cpu_usage_percent: number;
  memory_usage_percent: number;
  temperature_celsius: number;
  disk_usage_percent: number;
  network: {
    rx_bytes: number;
    tx_bytes: number;
  };
  timestamp: string;
}

export interface GPIODevice {
  id: number;
  node_id: number;
  pin_number: number;
  name: string;
  mode: "input" | "output" | "pwm";
  value?: number;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface GPIOReading {
  id: number;
  device_id: number;
  value: number;
  timestamp: string;
}

export interface Certificate {
  id: number;
  common_name: string;
  certificate_type: "node" | "service" | "user";
  serial_number: string;
  status: "active" | "expired" | "revoked";
  valid_from: string;
  valid_to: string;
  created_at: string;
}

export interface SSHConfig {
  port?: number;
  username?: string;
  private_key_path?: string;
  password?: string;
  use_agent?: boolean;
  timeout_seconds?: number;
}

export interface K3sConfig {
  version?: string;
  token?: string;
  cluster_cidr?: string;
  service_cidr?: string;
  cluster_dns?: string;
  disable?: string[];
  tls_san?: string[];
}

// API Response wrappers
export interface APIResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface ListResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface SystemHealth {
  status: "healthy" | "degraded" | "unhealthy";
  database: string;
  api_version: string;
  uptime_seconds: number;
  clusters: number;
  nodes: number;
  gpio_devices: number;
}
