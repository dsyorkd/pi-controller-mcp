import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { PiControllerClient } from "../client/pi-controller-client.js";
import type { Cluster, ClusterStatus, SSHConfig, K3sConfig } from "../types/pi-controller.js";

export function registerClusterTools(
  server: Server,
  client: PiControllerClient,
  tools: Map<string, any>
) {
  // create_cluster
  tools.set("create_cluster", {
    name: "create_cluster",
    description: "Create a new K3s cluster definition",
    inputSchema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Cluster name (required)",
        },
        description: {
          type: "string",
          description: "Cluster description",
        },
        k3s_version: {
          type: "string",
          description: "K3s version (e.g., 'v1.28.5+k3s1')",
        },
      },
      required: ["name"],
    },
    handler: async (args: any) => {
      const response = await client.post<{ data: Cluster }>("/api/v1/clusters", {
        name: args.name,
        description: args.description,
        k3s_version: args.k3s_version || "latest",
      });
      return response.data;
    },
  });

  // list_clusters
  tools.set("list_clusters", {
    name: "list_clusters",
    description: "List all K3s clusters",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum number of results",
          default: 50,
        },
        offset: {
          type: "number",
          description: "Offset for pagination",
          default: 0,
        },
      },
    },
    handler: async (args: any) => {
      const params = new URLSearchParams();
      if (args.limit) params.append("limit", args.limit.toString());
      if (args.offset) params.append("offset", args.offset.toString());

      const response = await client.get<{ data: Cluster[]; total: number }>(
        `/api/v1/clusters?${params}`
      );
      return response;
    },
  });

  // get_cluster_status
  tools.set("get_cluster_status", {
    name: "get_cluster_status",
    description: "Get detailed status of a cluster including nodes, workloads, and health",
    inputSchema: {
      type: "object",
      properties: {
        cluster_id: {
          type: "number",
          description: "Cluster ID",
        },
      },
      required: ["cluster_id"],
    },
    handler: async (args: any) => {
      const response = await client.get<ClusterStatus>(
        `/api/v1/clusters/${args.cluster_id}/status`
      );
      return response;
    },
  });

  // provision_cluster
  tools.set("provision_cluster", {
    name: "provision_cluster",
    description: "Provision a K3s cluster on Raspberry Pi nodes (async operation)",
    inputSchema: {
      type: "object",
      properties: {
        cluster_id: {
          type: "number",
          description: "Cluster ID",
        },
        master_node_id: {
          type: "number",
          description: "Master node ID",
        },
        worker_node_ids: {
          type: "array",
          items: { type: "number" },
          description: "Array of worker node IDs",
        },
        k3s_config: {
          type: "object",
          description: "K3s configuration options",
          properties: {
            version: { type: "string" },
            cluster_cidr: { type: "string" },
            service_cidr: { type: "string" },
          },
        },
        ssh_config: {
          type: "object",
          description: "SSH configuration for node access",
          properties: {
            username: { type: "string", default: "pi" },
            port: { type: "number", default: 22 },
            private_key_path: { type: "string" },
            password: { type: "string" },
            use_agent: { type: "boolean", default: false },
            timeout_seconds: { type: "number", default: 30 },
          },
        },
      },
      required: ["cluster_id", "master_node_id", "ssh_config"],
    },
    handler: async (args: any) => {
      const response = await client.post(
        `/api/v1/clusters/${args.cluster_id}/provision`,
        {
          master_node_id: args.master_node_id,
          worker_node_ids: args.worker_node_ids || [],
          k3s_config: args.k3s_config || {},
          ssh_config: args.ssh_config,
        }
      );
      return response;
    },
  });

  // scale_cluster
  tools.set("scale_cluster", {
    name: "scale_cluster",
    description: "Scale a cluster by adding or removing worker nodes",
    inputSchema: {
      type: "object",
      properties: {
        cluster_id: {
          type: "number",
          description: "Cluster ID",
        },
        node_count: {
          type: "number",
          description: "Desired total number of worker nodes",
          minimum: 1,
        },
        ssh_config: {
          type: "object",
          description: "SSH configuration",
        },
      },
      required: ["cluster_id", "node_count"],
    },
    handler: async (args: any) => {
      const response = await client.post(
        `/api/v1/clusters/${args.cluster_id}/scale`,
        {
          node_count: args.node_count,
          ssh_config: args.ssh_config || {},
        }
      );
      return response;
    },
  });

  // delete_cluster
  tools.set("delete_cluster", {
    name: "delete_cluster",
    description: "Delete a cluster (must be deprovisioned first)",
    inputSchema: {
      type: "object",
      properties: {
        cluster_id: {
          type: "number",
          description: "Cluster ID",
        },
      },
      required: ["cluster_id"],
    },
    handler: async (args: any) => {
      await client.delete(`/api/v1/clusters/${args.cluster_id}`);
      return {
        success: true,
        message: `Cluster ${args.cluster_id} deleted successfully`,
      };
    },
  });
}
