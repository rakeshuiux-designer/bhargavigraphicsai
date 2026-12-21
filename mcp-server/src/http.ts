/**
 * Bhargavi Graphics MCP Server - Streamable HTTP transport entry point.
 *
 * Run:  node dist/http.js
 * Exposes POST /mcp for MCP clients (Streamable HTTP, stateless JSON mode)
 * and GET /health. Intended for local testing or your own host; the public
 * production endpoint is the Next.js app at https://<domain>/api/mcp.
 */

import { createServer as createHttpServer, type IncomingMessage, type ServerResponse } from "http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "./server.js";

const port = Number(process.env.PORT) || 3333;

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID",
  "Access-Control-Max-Age": "86400",
};

function sendJson(res: ServerResponse, status: number, body: unknown, extra: Record<string, string> = {}) {
  res.writeHead(status, { "Content-Type": "application/json", ...CORS_HEADERS, ...extra });
  res.end(JSON.stringify(body));
}

const httpServer = createHttpServer(async (req: IncomingMessage, res: ServerResponse) => {
  const url = (req.url || "/").split("?")[0];

  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  // Health check
  if (url === "/health") {
    sendJson(res, 200, { status: "ok", service: "bhargavi-graphics-mcp" });
    return;
  }

  // MCP Streamable HTTP endpoint (stateless: fresh server + transport per request)
  if (url === "/mcp") {
    if (req.method !== "POST") {
      sendJson(
        res,
        405,
        { jsonrpc: "2.0", error: { code: -32000, message: "This endpoint is stateless. Use POST /mcp." }, id: null },
        { Allow: "POST, OPTIONS" },
      );
      return;
    }

    const server = createServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // stateless mode
      enableJsonResponse: true,
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res);
    } catch (err: any) {
      console.error("MCP transport error:", err);
      if (!res.headersSent) {
        sendJson(res, 500, { jsonrpc: "2.0", error: { code: -32603, message: "Internal MCP error." }, id: null });
      } else {
        res.end();
      }
    }
    return;
  }

  sendJson(res, 404, { error: "Not found" });
});

httpServer.listen(port, () => {
  console.error(`Bhargavi Graphics MCP HTTP server listening on http://localhost:${port}/mcp`);
});
