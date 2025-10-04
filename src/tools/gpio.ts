import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { PiControllerClient } from "../client/pi-controller-client.js";

export function registerGPIOTools(
  server: Server,
  client: PiControllerClient,
  tools: Map<string, any>
) {
  // Placeholder implementations - will be completed in Phase 3
  tools.set("list_gpio_devices", {
    name: "list_gpio_devices",
    description: "List all GPIO devices across all nodes",
    inputSchema: {
      type: "object",
      properties: {
        node_id: { type: "number", description: "Filter by node ID" },
        limit: { type: "number", default: 50 },
        offset: { type: "number", default: 0 },
      },
    },
    handler: async (args: any) => {
      // TODO: Implement GPIO listing
      return { message: "GPIO tools coming in Phase 3" };
    },
  });
}
