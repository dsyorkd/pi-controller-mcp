import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { PiControllerClient } from "../client/pi-controller-client.js";
import type { SystemHealth } from "../types/pi-controller.js";

export function registerSystemResources(
  server: Server,
  client: PiControllerClient,
  resources: Map<string, any>
) {
  // system://health
  resources.set("system://health", {
    uri: "system://health",
    name: "System Health",
    description: "Overall pi-controller system health and API status",
    mimeType: "application/json",
    handler: async () => {
      const response = await client.get<SystemHealth>("/health");
      return response;
    },
  });
}
