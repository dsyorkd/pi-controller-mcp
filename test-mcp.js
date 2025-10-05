#!/usr/bin/env node

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

async function test() {
  const transport = new StdioClientTransport({
    command: "node",
    args: ["dist/index.js"],
    env: {
      ...process.env,
      PI_CONTROLLER_URL: "https://localhost:9443",
      PI_CONTROLLER_USERNAME: "admin",
      PI_CONTROLLER_PASSWORD: "admin123",
      PI_CONTROLLER_TLS_VERIFY: "false",
      LOG_LEVEL: "info"
    }
  });

  const client = new Client({
    name: "test-client",
    version: "1.0.0",
  }, {
    capabilities: {}
  });

  await client.connect(transport);

  // List available tools
  const tools = await client.listTools();
  console.log("Available tools:", tools.tools.map(t => t.name));

  // Test list_clusters tool
  console.log("\nTesting list_clusters...");
  const result = await client.callTool({
    name: "list_clusters",
    arguments: {}
  });
  console.log("Result:", JSON.stringify(result, null, 2));

  await client.close();
}

test().catch(console.error);
