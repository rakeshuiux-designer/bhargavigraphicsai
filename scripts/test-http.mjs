/**
 * End-to-end HTTP integration test against the production build.
 *
 * Starts a mock Supabase, boots `next start` with test env vars, then verifies:
 *  - /api/mcp (Streamable HTTP, stateless JSON): initialize, tools/list, tool calls, submit_enquiry
 *  - /api/quote (website form): validation, honeypot, persistence
 *  - /admin and /api/admin/enquiries: Basic Auth, dynamic rendering, status/revenue persistence
 *  - security headers, robots, llms.txt, sitemap
 *
 * Requires: npm run build  (and mcp-server build not needed for this test)
 * Run:  npm run test:http
 */

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createServer as createNetServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ADMIN_USER = "admin";
const ADMIN_PASSWORD = "test-admin-password-123";
const AUTH = "Basic " + Buffer.from(`${ADMIN_USER}:${ADMIN_PASSWORD}`).toString("base64");
const WRONG_AUTH = "Basic " + Buffer.from("admin:wrong-password").toString("base64");

// ---------------------------------------------------------------------------
// Mock Supabase
// ---------------------------------------------------------------------------

const rows = [];
let nextId = 1;

function send(res, status, body, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(body);
}

const mock = createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const raw = Buffer.concat(chunks).toString("utf8");
    const url = new URL(req.url || "/", "http://mock");
    const p = url.pathname;

    try {
      if (req.method === "POST" && p === "/rest/v1/enquiries") {
        const row = { id: nextId++, created_at: new Date().toISOString(), ...JSON.parse(raw) };
        rows.push(row);
        send(res, 201, "");
        return;
      }
      if (req.method === "GET" && p === "/rest/v1/enquiries") {
        send(res, 200, JSON.stringify([...rows].reverse()));
        return;
      }
      if (req.method === "PATCH" && p === "/rest/v1/enquiries") {
        const id = Number((url.searchParams.get("id") || "").replace("eq.", ""));
        const patch = JSON.parse(raw);
        const row = rows.find((r) => r.id === id);
        if (row) Object.assign(row, patch);
        send(res, 200, JSON.stringify(row ? [row] : []));
        return;
      }
      if (req.method === "POST" && p.startsWith("/storage/v1/object/quotes/")) {
        send(res, 200, JSON.stringify({ Key: p }));
        return;
      }
      send(res, 404, JSON.stringify({ message: "not found" }));
    } catch (err) {
      send(res, 500, JSON.stringify({ message: String(err) }));
    }
  });
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createNetServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let base = "";
let child = null;
let childLogs = "";

function rpc(method, params, id = 1) {
  return fetch(`${base}/api/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
}

async function toolCall(name, args) {
  const res = await rpc("tools/call", { name, arguments: args }, 7);
  const json = await res.json();
  assert.equal(res.status, 200);
  const text = json.result?.content?.[0]?.text;
  assert.equal(typeof text, "string", `tool ${name} returned no text: ${JSON.stringify(json)}`);
  return { json, isError: Boolean(json.result?.isError), text, data: json.result?.isError ? null : JSON.parse(text) };
}

const passed = [];
async function test(name, fn) {
  await fn();
  passed.push(name);
  console.log(`  ✓ ${name}`);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  await new Promise((resolve) => mock.listen(0, "127.0.0.1", resolve));
  const mockPort = mock.address().port;
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;

  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  child = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: "production",
      SUPABASE_URL: `http://127.0.0.1:${mockPort}`,
      SUPABASE_SERVICE_KEY: "test-service-key",
      ADMIN_USER,
      ADMIN_PASSWORD,
      RESEND_API_KEY: "",
      NOTIFY_EMAIL: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", (d) => (childLogs += d));
  child.stderr.on("data", (d) => (childLogs += d));

  // Wait for the server to accept requests.
  const deadline = Date.now() + 45_000;
  let ready = false;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) break;
    try {
      const res = await fetch(`${base}/api/mcp`);
      if (res.status === 405) {
        ready = true;
        break;
      }
    } catch {
      // not up yet
    }
    await sleep(300);
  }
  if (!ready) throw new Error(`Next server did not start in time.\n${childLogs}`);

  console.log(`HTTP integration tests against ${base}`);

  // --- MCP endpoint -------------------------------------------------------
  await test("POST /api/mcp initialize returns server info + instructions (stateless, JSON)", async () => {
    const res = await rpc("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "integration-test", version: "1.0.0" },
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") || "", /application\/json/);
    assert.equal(res.headers.get("access-control-allow-origin"), "*");
    assert.equal(res.headers.get("mcp-session-id"), null, "expected stateless response without session id");
    const json = await res.json();
    assert.equal(json.jsonrpc, "2.0");
    assert.equal(json.result.serverInfo.name, "bhargavi-graphics");
    assert.match(json.result.instructions, /Bhargavi Graphics/);
    assert.equal(typeof json.result.protocolVersion, "string");
  });

  await test("POST /api/mcp tools/list exposes the 7 Bhargavi tools", async () => {
    const res = await rpc("tools/list", {});
    const json = await res.json();
    const names = json.result.tools.map((t) => t.name).sort();
    assert.deepEqual(names, [
      "get_contact_info",
      "get_faqs",
      "get_pricing_guide",
      "get_service_details",
      "get_service_recommendations",
      "list_services",
      "submit_enquiry",
    ]);
  });

  await test("tools/call list_services + get_service_details + get_service_recommendations", async () => {
    const list = await toolCall("list_services", {});
    assert.equal(list.data.count, 18);

    const details = await toolCall("get_service_details", { slug: "packaging-cardboard-bulk-printing" });
    assert.match(details.data.moq, /500\+/);

    const recs = await toolCall("get_service_recommendations", { useCase: "cardboard boxes for a cosmetics brand" });
    assert.ok(recs.data.recommendedServices.some((s) => s.slug === "packaging-cardboard-bulk-printing"));

    const bad = await toolCall("get_service_details", { slug: "nope" });
    assert.equal(bad.isError, true);
  });

  await test("tools/call submit_enquiry persists a high-quality MCP lead with attribution", async () => {
    const before = rows.length;
    const result = await toolCall("submit_enquiry", {
      name: "Test Buyer",
      company: "Test Co",
      mobile: "+91 98765 43210",
      email: "buyer@example.com",
      products: ["Packaging / Cardboard Bulk Printing"],
      quantity: "2000 pieces",
      size: "500 ml carton",
      material: "Carton 300 GSM",
      location: "Hyderabad",
      notes: "Need by Friday",
      channel: "chatgpt",
    });
    assert.equal(result.isError, false, result.text);
    assert.equal(result.data.status, "received");
    assert.equal(result.data.leadQuality, "high");
    assert.equal(rows.length, before + 1);
    const row = rows[rows.length - 1];
    assert.equal(row.channel, "chatgpt");
    assert.equal(row.mobile, "9876543210");
    assert.equal(row.lead_quality, "high");
    assert.equal(row.status, "new");
    assert.equal(row.conversion_status, "new");
    assert.equal(row.utm_source, null);
  });

  await test("tools/call submit_enquiry rejects invalid input via schema/validation", async () => {
    const before = rows.length;
    const result = await toolCall("submit_enquiry", {
      name: "Bad Buyer",
      mobile: "12345",
      email: "not-an-email",
      products: [],
      quantity: "10",
      location: "Hyderabad",
    });
    assert.equal(result.isError, true);
    assert.equal(rows.length, before);
  });

  await test("GET /api/mcp returns 405 JSON, OPTIONS returns 204 CORS preflight", async () => {
    const get = await fetch(`${base}/api/mcp`);
    assert.equal(get.status, 405);
    assert.equal(get.headers.get("allow"), "POST, OPTIONS");
    const json = await get.json();
    assert.equal(json.jsonrpc, "2.0");

    const opt = await fetch(`${base}/api/mcp`, { method: "OPTIONS" });
    assert.equal(opt.status, 204);
    assert.equal(opt.headers.get("access-control-allow-origin"), "*");
    assert.match(opt.headers.get("access-control-allow-methods") || "", /POST/);
  });

  // --- Website quote API ----------------------------------------------------
  await test("POST /api/quote stores a website enquiry with channel + landing page", async () => {
    const before = rows.length;
    const fd = new FormData();
    fd.append("name", "Web Buyer");
    fd.append("mobile", "9123456789");
    fd.append("email", "web@example.com");
    fd.append("products", "Visiting Cards");
    fd.append("quantity", "500");
    fd.append("location", "Hyderabad");
    fd.append("website", "");
    fd.append("channel", "direct");
    fd.append("landing_page", "/request-a-quote");
    fd.append("utm_source", "");

    const res = await fetch(`${base}/api/quote`, { method: "POST", body: fd });
    const json = await res.json();
    assert.equal(res.status, 200, JSON.stringify(json));
    assert.deepEqual(json, { ok: true, lead_quality: "low" });
    assert.equal(rows.length, before + 1);
    const row = rows[rows.length - 1];
    assert.equal(row.channel, "direct");
    assert.equal(row.landing_page, "/request-a-quote");
    assert.equal(row.lead_quality, "low");
    assert.equal(row.status, "new");
  });

  await test("POST /api/quote silently accepts honeypot spam without storing", async () => {
    const before = rows.length;
    const fd = new FormData();
    fd.append("name", "Bot");
    fd.append("mobile", "9123456789");
    fd.append("email", "bot@example.com");
    fd.append("products", "Visiting Cards");
    fd.append("quantity", "500");
    fd.append("location", "Hyderabad");
    fd.append("website", "http://spam.example");
    const res = await fetch(`${base}/api/quote`, { method: "POST", body: fd });
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(json.lead_quality, "spam");
    assert.equal(rows.length, before);
  });

  await test("POST /api/quote rejects missing required fields with 400", async () => {
    const fd = new FormData();
    fd.append("name", "Incomplete");
    const res = await fetch(`${base}/api/quote`, { method: "POST", body: fd });
    const json = await res.json();
    assert.equal(res.status, 400);
    assert.match(json.error, /required fields/i);
  });

  // --- Admin auth + persistence --------------------------------------------
  await test("GET /admin without auth returns 401 with Basic challenge", async () => {
    const res = await fetch(`${base}/admin`, { redirect: "manual" });
    assert.equal(res.status, 401);
    assert.match(res.headers.get("www-authenticate") || "", /^Basic realm=/);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal(await res.text(), "Authentication required.");
  });

  await test("GET /admin with wrong credentials returns 401", async () => {
    const res = await fetch(`${base}/admin`, { headers: { Authorization: WRONG_AUTH } });
    assert.equal(res.status, 401);
  });

  await test("GET /admin with valid credentials is dynamic and renders enquiries + KPIs", async () => {
    const res = await fetch(`${base}/admin`, { headers: { Authorization: AUTH } });
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("Enquiry &amp; Attribution Dashboard") || html.includes("Enquiry & Attribution Dashboard"));
    assert.ok(html.includes("Test Buyer"), "expected MCP enquiry in dashboard");
    assert.ok(html.includes("buyer@example.com"));
    assert.ok(html.includes("Web Buyer"));
    assert.ok(html.includes("Via MCP / AI"));
    assert.ok(html.includes("noindex"), "admin page should be noindex");
  });

  await test("PATCH /api/admin/enquiries requires auth", async () => {
    const body = JSON.stringify({ id: 1, conversion_status: "contacted" });
    const none = await fetch(`${base}/api/admin/enquiries`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body,
    });
    assert.equal(none.status, 401);
    const wrong = await fetch(`${base}/api/admin/enquiries`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: WRONG_AUTH },
      body,
    });
    assert.equal(wrong.status, 401);
  });

  await test("PATCH /api/admin/enquiries persists conversion status + revenue", async () => {
    const target = rows.find((r) => r.name === "Test Buyer");
    assert.ok(target, "expected Test Buyer row");
    const res = await fetch(`${base}/api/admin/enquiries`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ id: target.id, conversion_status: "converted", revenue_value: 12500.55 }),
    });
    const json = await res.json();
    assert.equal(res.status, 200, JSON.stringify(json));
    assert.equal(json.ok, true);
    assert.equal(json.enquiry.conversion_status, "converted");
    assert.equal(json.enquiry.revenue_value, 12500.55);
    // Mock row was actually updated via the service-role key.
    assert.equal(target.conversion_status, "converted");
    assert.equal(target.revenue_value, 12500.55);

    // The dashboard now reflects the persisted conversion + revenue.
    const page = await fetch(`${base}/admin`, { headers: { Authorization: AUTH } });
    const html = await page.text();
    assert.ok(html.includes("12,500.55"), "expected tracked revenue to render on dashboard");
  });

  await test("PATCH /api/admin/enquiries validates input", async () => {
    const target = rows[0];
    const patch = async (body) => {
      const res = await fetch(`${base}/api/admin/enquiries`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: AUTH },
        body: JSON.stringify(body),
      });
      return res.status;
    };
    assert.equal(await patch({ id: target.id, conversion_status: "hacked" }), 400);
    assert.equal(await patch({ id: target.id, revenue_value: -5 }), 400);
    assert.equal(await patch({ id: target.id }), 400);
    assert.equal(await patch({ id: "abc", conversion_status: "new" }), 400);
    assert.equal(await patch({ id: target.id, revenue_value: null, conversion_status: "new" }), 200);
    assert.equal(target.revenue_value, null);
  });

  // --- SEO / security / static assets --------------------------------------
  await test("home page carries security headers and no x-powered-by", async () => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN");
    assert.equal(res.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.match(res.headers.get("permissions-policy") || "", /camera=\(\)/);
    assert.match(res.headers.get("strict-transport-security") || "", /max-age=/);
    assert.equal(res.headers.get("x-powered-by"), null);
  });

  await test("robots.txt disallows admin/api; llms.txt and sitemap.xml are served", async () => {
    const robots = await (await fetch(`${base}/robots.txt`)).text();
    assert.match(robots, /Disallow: \/admin/);
    assert.match(robots, /Disallow: \/api\//);
    assert.match(robots, /Sitemap:/);

    const llms = await fetch(`${base}/llms.txt`);
    assert.equal(llms.status, 200);
    const llmsText = await llms.text();
    assert.match(llmsText, /Bhargavi Graphics/);
    assert.match(llmsText, /\/api\/mcp/);

    const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
    assert.match(sitemap, /packaging-cardboard-bulk-printing/);
    assert.match(sitemap, /\/blog\/bulk-cardboard-box-printing-guide-hyderabad/);
  });

  await test("key pages render: quote page, service page with JSON-LD, blog index", async () => {
    const quote = await fetch(`${base}/request-a-quote`);
    assert.equal(quote.status, 200);
    assert.match(await quote.text(), /Request a Quotation/);

    const service = await fetch(`${base}/packaging-cardboard-bulk-printing`);
    assert.equal(service.status, 200);
    const serviceHtml = await service.text();
    assert.match(serviceHtml, /application\/ld\+json/);
    assert.match(serviceHtml, /FAQPage|Product/);

    const blog = await fetch(`${base}/blog`);
    assert.equal(blog.status, 200);

    const privacy = await fetch(`${base}/privacy`);
    assert.equal(privacy.status, 200);
    assert.match(await privacy.text(), /Privacy Policy/);
  });

  console.log(`\n${passed.length} HTTP integration tests passed.`);
}

main()
  .catch((err) => {
    console.error("\nHTTP integration test failed:", err);
    if (childLogs) console.error("\n--- server logs ---\n" + childLogs.slice(-4000));
    process.exitCode = 1;
  })
  .finally(async () => {
    if (child && child.exitCode === null) {
      child.kill();
      await sleep(300);
      if (child.exitCode === null) child.kill("SIGKILL");
    }
    mock.close();
  });
