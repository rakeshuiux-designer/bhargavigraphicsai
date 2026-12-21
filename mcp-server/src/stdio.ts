/**
 * Bhargavi Graphics MCP Server - Stdio transport entry point.
 *
 * For Claude Desktop and other MCP clients that use stdio.
 *
 * Config example (Claude Desktop):
 * {
 *   "mcpServers": {
 *     "bhargavi-graphics": {
 *       "command": "node",
 *       "args": ["/absolute/path/to/bhargavigraphicsai/mcp-server/dist/stdio.js"]
 *     }
 *   }
 * }
 */

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { server } from "./server.js";

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Bhargavi Graphics MCP server running on stdio");
}

main().catch((err) => {
  console.error("MCP stdio server error:", err);
  process.exit(1);
});
