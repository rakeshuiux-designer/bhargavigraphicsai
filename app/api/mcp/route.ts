import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createMcpServer } from "@/lib/mcp";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/**
 * Production MCP endpoint (Streamable HTTP, stateless).
 *
 * AI clients connect to:  https://<site-domain>/api/mcp
 *
 * Stateless mode means every request gets a fresh transport + server, so it
 * works correctly on Vercel serverless/edge-style scaling without shared
 * session storage. `enableJsonResponse` returns plain JSON instead of SSE,
 * which is friendlier to connectors and proxies.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Authorization, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
};

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) headers.set(key, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function methodNotAllowed(message: string): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32000, message }, id: null }), {
    status: 405,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json", Allow: "POST, OPTIONS" },
  });
}

export async function POST(req: Request): Promise<Response> {
  if (!rateLimit(`mcp:${clientIp(req)}`, 60, 60_000)) {
    return new Response(
      JSON.stringify({ jsonrpc: "2.0", error: { code: -32000, message: "Too many requests." }, id: null }),
      { status: 429, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Retry-After": "60" } },
    );
  }

  const server = createMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    return withCors(await transport.handleRequest(req));
  } catch (error) {
    console.error("MCP request failed:", error);
    return new Response(
      JSON.stringify({ jsonrpc: "2.0", error: { code: -32603, message: "Internal MCP error." }, id: null }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
    );
  }
}

/** Stateless servers do not offer a standalone SSE stream. */
export async function GET(): Promise<Response> {
  return methodNotAllowed("This MCP endpoint is stateless. Use POST for JSON-RPC requests.");
}

/** There is no session to terminate in stateless mode. */
export async function DELETE(): Promise<Response> {
  return methodNotAllowed("This MCP endpoint is stateless; there is no session to delete.");
}

export async function OPTIONS(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
