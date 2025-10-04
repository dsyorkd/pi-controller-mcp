import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { PiControllerClient } from "../client/pi-controller-client.js";

export function registerGPIOResources(
  server: Server,
  client: PiControllerClient,
  resources: Map<string, any>
) {
  // gpio://{gpio_id}/state
  resources.set("gpio://{gpio_id}/state", {
    uri: "gpio://{gpio_id}/state",
    name: "GPIO State",
    description: "Current value and configuration of GPIO device",
    mimeType: "application/json",
    handler: async (params: { gpio_id: string }) => {
      const response = await client.get(`/api/v1/gpio/${params.gpio_id}`);
      return response;
    },
  });
}
