import { z } from "zod";

// Configuration schema
const configSchema = z.object({
  baseUrl: z.string().url(),
  apiKey: z.string().optional(),
  username: z.string().optional(),
  password: z.string().optional(),
  tlsVerify: z.boolean().default(true),
  tlsCaCert: z.string().optional(),
  timeout: z.number().default(30000),
  logLevel: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type Config = z.infer<typeof configSchema>;

/**
 * Load configuration from environment variables
 */
export function loadConfig(): Config {
  // Validate that we have authentication credentials
  const apiKey = process.env.PI_CONTROLLER_API_KEY;
  const username = process.env.PI_CONTROLLER_USERNAME;
  const password = process.env.PI_CONTROLLER_PASSWORD;

  if (!apiKey && !(username && password)) {
    throw new Error(
      "Authentication required: Set either PI_CONTROLLER_API_KEY or both PI_CONTROLLER_USERNAME and PI_CONTROLLER_PASSWORD"
    );
  }

  const config: Config = {
    baseUrl: process.env.PI_CONTROLLER_URL || "",
    apiKey,
    username,
    password,
    tlsVerify: process.env.PI_CONTROLLER_TLS_VERIFY !== "false",
    tlsCaCert: process.env.PI_CONTROLLER_TLS_CA_CERT,
    timeout: parseInt(process.env.PI_CONTROLLER_TIMEOUT || "30000", 10),
    logLevel: (process.env.LOG_LEVEL as any) || "info",
  };

  // Validate configuration
  return configSchema.parse(config);
}

/**
 * Get current configuration (for testing)
 */
export function getConfig(): Config {
  return loadConfig();
}
