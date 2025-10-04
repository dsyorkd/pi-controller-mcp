import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { PiControllerClient } from "../client/pi-controller-client.js";
import type { Node } from "../types/pi-controller.js";

export function registerNodeTools(
  server: Server,
  client: PiControllerClient,
  tools: Map<string, any>
) {
  // discover_nodes
  tools.set("discover_nodes", {
    name: "discover_nodes",
    description: "List all discovered Raspberry Pi nodes",
    inputSchema: {
      type: "object",
      properties: {
        cluster_id: {
          type: "number",
          description: "Filter by cluster ID",
        },
        status: {
          type: "string",
          enum: ["discovered", "provisioning", "ready", "error"],
          description: "Filter by node status",
        },
        role: {
          type: "string",
          enum: ["master", "worker"],
          description: "Filter by node role",
        },
        include_gpio: {
          type: "boolean",
          default: false,
          description: "Include GPIO devices in response",
        },
        limit: {
          type: "number",
          default: 50,
        },
        offset: {
          type: "number",
          default: 0,
        },
      },
    },
    handler: async (args: any) => {
      const params = new URLSearchParams();
      if (args.cluster_id) params.append("cluster_id", args.cluster_id.toString());
      if (args.status) params.append("status", args.status);
      if (args.role) params.append("role", args.role);
      if (args.include_gpio) params.append("include_gpio", "true");
      if (args.limit) params.append("limit", args.limit.toString());
      if (args.offset) params.append("offset", args.offset.toString());

      const response = await client.get<{ data: Node[]; total: number }>(
        `/api/v1/nodes?${params}`
      );
      return response;
    },
  });

  // get_node_info
  tools.set("get_node_info", {
    name: "get_node_info",
    description: "Get detailed information about a specific node",
    inputSchema: {
      type: "object",
      properties: {
        node_id: {
          type: "number",
          description: "Node ID",
        },
        include_gpio: {
          type: "boolean",
          default: false,
          description: "Include GPIO devices",
        },
      },
      required: ["node_id"],
    },
    handler: async (args: any) => {
      const params = args.include_gpio ? "?include_gpio=true" : "";
      const response = await client.get<{ data: Node }>(
        `/api/v1/nodes/${args.node_id}${params}`
      );
      return response.data;
    },
  });

  // register_node
  tools.set("register_node", {
    name: "register_node",
    description: "Manually register a Raspberry Pi node",
    inputSchema: {
      type: "object",
      properties: {
        name: {
          type: "string",
          description: "Node name",
        },
        ip_address: {
          type: "string",
          description: "Node IP address",
        },
        architecture: {
          type: "string",
          enum: ["arm64", "armv7"],
          description: "CPU architecture",
        },
        cluster_id: {
          type: "number",
          description: "Cluster ID to assign node to",
        },
        role: {
          type: "string",
          enum: ["master", "worker"],
          description: "Node role",
        },
      },
      required: ["name", "ip_address", "architecture"],
    },
    handler: async (args: any) => {
      const response = await client.post<{ data: Node }>("/api/v1/nodes", {
        name: args.name,
        ip_address: args.ip_address,
        architecture: args.architecture,
        cluster_id: args.cluster_id,
        role: args.role,
      });
      return response.data;
    },
  });

  // provision_node
  tools.set("provision_node", {
    name: "provision_node",
    description: "Provision K3s on a single node",
    inputSchema: {
      type: "object",
      properties: {
        node_id: {
          type: "number",
          description: "Node ID",
        },
        role: {
          type: "string",
          enum: ["master", "worker"],
          description: "Node role (master or worker)",
        },
        join_token: {
          type: "string",
          description: "Cluster join token (required for worker nodes)",
        },
        ssh_config: {
          type: "object",
          description: "SSH configuration",
        },
      },
      required: ["node_id", "role"],
    },
    handler: async (args: any) => {
      const response = await client.post(`/api/v1/nodes/${args.node_id}/provision`, {
        role: args.role,
        join_token: args.join_token,
        ssh_config: args.ssh_config || {},
      });
      return response;
    },
  });

  // deprovision_node
  tools.set("deprovision_node", {
    name: "deprovision_node",
    description: "Remove K3s from a node and return to discovered state",
    inputSchema: {
      type: "object",
      properties: {
        node_id: {
          type: "number",
          description: "Node ID",
        },
        ssh_config: {
          type: "object",
          description: "SSH configuration",
        },
      },
      required: ["node_id"],
    },
    handler: async (args: any) => {
      const response = await client.post(
        `/api/v1/nodes/${args.node_id}/deprovision`,
        {
          ssh_config: args.ssh_config || {},
        }
      );
      return response;
    },
  });
}
