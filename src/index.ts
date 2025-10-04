#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { loadConfig } from "./config.js";
import { PiControllerClient } from "./client/pi-controller-client.js";
import { registerClusterTools } from "./tools/cluster.js";
import { registerNodeTools } from "./tools/node.js";
import { registerGPIOTools } from "./tools/gpio.js";
import { registerDeploymentTools } from "./tools/deployment.js";
import { registerCATools } from "./tools/ca.js";
import { registerClusterResources } from "./resources/cluster-status.js";
import { registerNodeResources } from "./resources/node-info.js";
import { registerGPIOResources } from "./resources/gpio-state.js";
import { registerSystemResources } from "./resources/metrics.js";

// Load configuration
const config = loadConfig();

// Initialize pi-controller API client
const client = new PiControllerClient(config);

// Create MCP server
const server = new Server(
  {
    name: "pi-controller-mcp",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

// Store registered tools and resources for routing
const tools = new Map<string, any>();
const resources = new Map<string, any>();

// Register all tools
registerClusterTools(server, client, tools);
registerNodeTools(server, client, tools);
registerGPIOTools(server, client, tools);
registerDeploymentTools(server, client, tools);
registerCATools(server, client, tools);

// Register all resources
registerClusterResources(server, client, resources);
registerNodeResources(server, client, resources);
registerGPIOResources(server, client, resources);
registerSystemResources(server, client, resources);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: Array.from(tools.values()),
  };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const toolName = request.params.name;
  const tool = tools.get(toolName);

  if (!tool) {
    throw new Error(`Unknown tool: ${toolName}`);
  }

  try {
    const result = await tool.handler(request.params.arguments ?? {});
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error: any) {
    // Format error for AI consumption
    const errorMessage = error.response?.data?.message || error.message;
    const statusCode = error.response?.status;

    let userMessage = errorMessage;

    // Add helpful context based on error type
    if (statusCode === 401) {
      userMessage = `Authentication failed: ${errorMessage}\n\nPlease check your PI_CONTROLLER_USERNAME and PI_CONTROLLER_PASSWORD in .mcp.json`;
    } else if (statusCode === 403) {
      userMessage = `Permission denied: ${errorMessage}\n\nYour user role may not have sufficient permissions for this operation.`;
    } else if (statusCode === 404) {
      userMessage = `Resource not found: ${errorMessage}`;
    } else if (error.code === "ECONNREFUSED") {
      userMessage = `Cannot connect to pi-controller at ${config.baseUrl}\n\nIs the server running?`;
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              error: true,
              message: userMessage,
              details: {
                tool: toolName,
                statusCode,
                originalError: errorMessage,
              },
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

// List available resources
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: Array.from(resources.values()).map((r) => ({
      uri: r.uri,
      name: r.name,
      description: r.description,
      mimeType: r.mimeType || "application/json",
    })),
  };
});

// Handle resource reading
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const uri = request.params.uri;
  const resource = resources.get(uri) || Array.from(resources.values()).find(
    (r) => {
      // Handle dynamic URIs with parameters
      const pattern = r.uri.replace(/\{[^}]+\}/g, "([^/]+)");
      const regex = new RegExp(`^${pattern}$`);
      return regex.test(uri);
    }
  );

  if (!resource) {
    throw new Error(`Unknown resource: ${uri}`);
  }

  try {
    // Extract parameters from URI if dynamic
    const params: Record<string, string> = {};
    if (resource.uri.includes("{")) {
      const pattern = resource.uri.replace(/\{([^}]+)\}/g, "(?<$1>[^/]+)");
      const regex = new RegExp(`^${pattern}$`);
      const match = uri.match(regex);
      if (match?.groups) {
        Object.assign(params, match.groups);
      }
    }

    const result = await resource.handler(params);
    return {
      contents: [
        {
          uri,
          mimeType: resource.mimeType || "application/json",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || error.message;
    return {
      contents: [
        {
          uri,
          mimeType: "application/json",
          text: JSON.stringify(
            {
              error: true,
              message: errorMessage,
              resource: uri,
            },
            null,
            2
          ),
        },
      ],
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // Log startup (goes to stderr, won't interfere with MCP protocol)
  console.error("Pi-Controller MCP server running");
  console.error(`Connected to: ${config.baseUrl}`);
  console.error(`Tools registered: ${tools.size}`);
  console.error(`Resources registered: ${resources.size}`);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
