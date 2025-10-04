import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { PiControllerClient } from "../client/pi-controller-client.js";
import type { ClusterStatus } from "../types/pi-controller.js";

export function registerClusterResources(
  server: Server,
  client: PiControllerClient,
  resources: Map<string, any>
) {
  // cluster://{cluster_id}/status
  resources.set("cluster://{cluster_id}/status", {
    uri: "cluster://{cluster_id}/status",
    name: "Cluster Status",
    description: "Current cluster state, node count, and health metrics",
    mimeType: "application/json",
    handler: async (params: { cluster_id: string }) => {
      const response = await client.get<ClusterStatus>(
        `/api/v1/clusters/${params.cluster_id}/status`
      );
      return response;
    },
  });

  // cluster://{cluster_id}/nodes
  resources.set("cluster://{cluster_id}/nodes", {
    uri: "cluster://{cluster_id}/nodes",
    name: "Cluster Nodes",
    description: "Detailed node information for cluster",
    mimeType: "application/json",
    handler: async (params: { cluster_id: string }) => {
      const response = await client.get(
        `/api/v1/clusters/${params.cluster_id}/nodes`
      );
      return response;
    },
  });
}
