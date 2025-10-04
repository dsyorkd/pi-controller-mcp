import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { PiControllerClient } from "../client/pi-controller-client.js";

export function registerNodeResources(
  server: Server,
  client: PiControllerClient,
  resources: Map<string, any>
) {
  // node://{node_id}/info
  resources.set("node://{node_id}/info", {
    uri: "node://{node_id}/info",
    name: "Node Information",
    description: "Hardware specs, OS info, and capabilities",
    mimeType: "application/json",
    handler: async (params: { node_id: string }) => {
      const response = await client.get(
        `/api/v1/nodes/${params.node_id}?include_gpio=true`
      );
      return response;
    },
  });

  // node://{node_id}/metrics
  resources.set("node://{node_id}/metrics", {
    uri: "node://{node_id}/metrics",
    name: "Node Metrics",
    description: "CPU, memory, temperature, and network metrics",
    mimeType: "application/json",
    handler: async (params: { node_id: string }) => {
      // TODO: Implement metrics endpoint in pi-controller
      return {
        message: "Node metrics endpoint not yet implemented in pi-controller",
        node_id: params.node_id,
      };
    },
  });

  // node://{node_id}/gpio
  resources.set("node://{node_id}/gpio", {
    uri: "node://{node_id}/gpio",
    name: "GPIO Devices",
    description: "List of GPIO devices on this node with current states",
    mimeType: "application/json",
    handler: async (params: { node_id: string }) => {
      const response = await client.get(
        `/api/v1/nodes/${params.node_id}/gpio`
      );
      return response;
    },
  });
}
