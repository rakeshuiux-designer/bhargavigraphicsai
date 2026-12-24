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

const STATEMENTS = {
  moq: "Minimum order quantity varies depending on the product and specifications.",
  turnaround: "Production and delivery timelines are confirmed in the quotation.",
  pricing: "Pricing depends on quantity, material, GSM, size, printing and finishing requirements.",
};
const CATEGORY_SLUGS = [
  "packaging-labels",
  "commercial-printing",
  "business-stationery",
  "healthcare-printing",
  "signage-displays",
  "apparel-bags-promotional",
];
const OLD_CLAIMS = /500\+|500 pieces|around 3 days|~3 days|3 days after|Serving South India|South India/i;

// ---------------------------------------------------------------------------
// Mock Supabase
// ---------------------------------------------------------------------------

const rows = [];
let nextId = 1;

// In-memory platform tables (same shapes as the prepared migration) so the
// complete enquiry → quotation → order → production → artwork → follow-up
// journey can be exercised without touching a real database.
const opsTables = {
  quotations: [],
  orders: [],
  production_events: [],
  artwork_approvals: [],
  follow_ups: [],
  app_settings: [],
};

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
      if (req.method === "DELETE" && p === "/rest/v1/enquiries") {
        const id = Number((url.searchParams.get("id") || "").replace("eq.", ""));
        const idx = rows.findIndex((r) => r.id === id);
        if (idx >= 0) rows.splice(idx, 1);
        send(res, 200, "");
        return;
      }
      if (req.method === "POST" && p.startsWith("/storage/v1/object/quotes/")) {
        send(res, 200, JSON.stringify({ Key: p }));
        return;
      }
      const opsMatch = p.match(/^\/rest\/v1\/([a-z_]+)$/);
      if (opsMatch && opsTables[opsMatch[1]]) {
        const table = opsTables[opsMatch[1]];
        if (req.method === "GET") {
          let result = [...table];
          for (const [key, value] of url.searchParams) {
            if (value.startsWith("eq.")) {
              const expected = value.slice(3);
              result = result.filter((row) => String(row[key]) === expected);
            }
          }
          if (url.searchParams.get("order")?.startsWith("created_at")) {
            result.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
          }
          if (url.searchParams.get("order")?.startsWith("due_at")) {
            result.sort((a, b) => String(a.due_at).localeCompare(String(b.due_at)));
          }
          send(res, 200, JSON.stringify(result));
          return;
        }
        if (req.method === "POST") {
          const body = JSON.parse(raw);
          const incoming = Array.isArray(body) ? body : [body];
          const created = incoming.map((row) => {
            if (opsMatch[1] === "app_settings" && row.key) {
              const existing = table.find((r) => r.key === row.key);
              if (existing) {
                Object.assign(existing, row);
                return existing;
              }
            }
            const record = { id: nextId++, created_at: new Date().toISOString(), ...row };
            table.push(record);
            return record;
          });
          send(res, 201, JSON.stringify(created));
          return;
        }
        if (req.method === "PATCH") {
          const id = Number((url.searchParams.get("id") || "").replace("eq.", ""));
          const patch = JSON.parse(raw);
          const row = table.find((r) => r.id === id);
          if (row) Object.assign(row, patch);
          send(res, 200, JSON.stringify(row ? [row] : []));
          return;
        }
        if (req.method === "DELETE") {
          const id = Number((url.searchParams.get("id") || "").replace("eq.", ""));
          const idx = table.findIndex((r) => r.id === id);
          if (idx >= 0) table.splice(idx, 1);
          send(res, 200, "");
          return;
        }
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

  await test("tools/call list_services + get_service_details + get_pricing_guide + recommendations (approved wording)", async () => {
    const list = await toolCall("list_services", {});
    assert.equal(list.data.count, 18);
    assert.equal(list.data.categories.length, 6);
    assert.equal(list.data.serviceArea, "Andhra Pradesh and Telangana");
    assert.ok(list.data.services.every((s) => s.category && s.categoryName));
    assert.ok(list.data.services.every((s) => s.moq === STATEMENTS.moq && s.turnaround === STATEMENTS.turnaround));

    const details = await toolCall("get_service_details", { slug: "packaging-cardboard-bulk-printing" });
    assert.equal(details.data.moq, STATEMENTS.moq);
    assert.equal(details.data.turnaround, STATEMENTS.turnaround);
    assert.equal(details.data.pricing, STATEMENTS.pricing);
    assert.equal(details.data.category, "packaging-labels");
    assert.equal(details.data.categoryName, "Packaging & Labels");
    assert.ok(!OLD_CLAIMS.test(details.text), "service details should not contain old MOQ/turnaround claims");

    const pricing = await toolCall("get_pricing_guide", {});
    assert.equal(pricing.data.minimumOrderQuantity, STATEMENTS.moq);
    assert.equal(pricing.data.productionAndDeliveryTimelines, STATEMENTS.turnaround);
    assert.equal(pricing.data.pricing, STATEMENTS.pricing);

    const recs = await toolCall("get_service_recommendations", { useCase: "cardboard boxes for a cosmetics brand" });
    assert.ok(recs.data.recommendedServices.some((s) => s.slug === "packaging-cardboard-bulk-printing"));
    assert.ok(!recs.data.recommendedServices.some((s) => s.slug === "visiting-card-printing"));
    const rigid = await toolCall("get_service_recommendations", { useCase: "rigid boxes for skincare" });
    assert.ok(!rigid.data.recommendedServices.some((s) => s.slug === "id-cards"));
    const unknown = await toolCall("get_service_recommendations", { useCase: "quantum flux capacitor" });
    assert.equal(unknown.data.count, 0);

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

  await test("POST /api/quote rejects files larger than 4 MB with 413", async () => {
    const before = rows.length;
    const fd = new FormData();
    fd.append("name", "Big File Buyer");
    fd.append("mobile", "9123456789");
    fd.append("email", "big@example.com");
    fd.append("products", "Visiting Cards");
    fd.append("quantity", "500");
    fd.append("location", "Hyderabad");
    fd.append("file", new File([new Uint8Array(4 * 1024 * 1024 + 1)], "big.pdf", { type: "application/pdf" }));
    const res = await fetch(`${base}/api/quote`, { method: "POST", body: fd });
    const json = await res.json();
    assert.equal(res.status, 413, JSON.stringify(json));
    assert.match(json.error, /4 MB/);
    assert.equal(rows.length, before);
  });

  await test("POST /api/quote rejects a spoofed file signature with 400", async () => {
    const before = rows.length;
    const fd = new FormData();
    fd.append("name", "Spoof Buyer");
    fd.append("mobile", "9123456789");
    fd.append("email", "spoof@example.com");
    fd.append("products", "Visiting Cards");
    fd.append("quantity", "500");
    fd.append("location", "Hyderabad");
    fd.append("file", new File([new Uint8Array([0x4d, 0x5a, 0x90, 0x00])], "design.pdf", { type: "application/pdf" }));
    const res = await fetch(`${base}/api/quote`, { method: "POST", body: fd });
    const json = await res.json();
    assert.equal(res.status, 400, JSON.stringify(json));
    assert.match(json.error, /does not appear to be a valid/i);
    assert.equal(rows.length, before);
  });

  await test("POST /api/assistant answers from the catalogue and validates input", async () => {
    const ok = await fetch(`${base}/api/assistant`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "I need cardboard boxes for my brand" }),
    });
    assert.equal(ok.status, 200);
    const json = await ok.json();
    assert.match(json.reply, /cardboard|packaging/i);
    assert.ok(json.suggestions.some((s) => s.slug === "packaging-cardboard-bulk-printing"), "should suggest packaging");
    assert.ok(!json.suggestions.some((s) => s.slug === "visiting-card-printing"), "cardboard must not match cards");

    const moq = await fetch(`${base}/api/assistant`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "what is the minimum order quantity" }),
    });
    assert.equal((await moq.json()).reply, STATEMENTS.moq);

    const empty = await fetch(`${base}/api/assistant`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "" }),
    });
    assert.equal(empty.status, 400);

    const long = await fetch(`${base}/api/assistant`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "x".repeat(501) }),
    });
    assert.equal(long.status, 400);
  });

  await test("complete journey: rate card → quotation → order → production → artwork → follow-up", async () => {
    for (const path of ["/api/admin/rates", "/api/admin/quotations", "/api/admin/orders", "/api/admin/follow-ups"]) {
      const res = await fetch(`${base}${path}`);
      assert.equal(res.status, 401, `${path} must require admin auth`);
    }

    // 1. Rate card: file fallback first, then save to app_settings and reload from the database.
    const before = await (await fetch(`${base}/api/admin/rates`, { headers: { Authorization: AUTH } })).json();
    assert.equal(before.source, "file");

    const rate = {
      confirmed: true,
      updated: "2026-12-23",
      defaults: { wastagePct: 8, marginPct: 25 },
      services: {
        "visiting-card-printing": {
          setup: 100, perUnit: 2, perSqIn: 0.5, perGsm: 0.01, baseGsm: 100,
          perColour: 0.5, doubleSideMultiplier: 1.8, finishing: { lamination: 1 },
        },
      },
    };
    const put = await fetch(`${base}/api/admin/rates`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify(rate),
    });
    assert.equal(put.status, 200, JSON.stringify(await put.clone().json()));
    const after = await (await fetch(`${base}/api/admin/rates`, { headers: { Authorization: AUTH } })).json();
    assert.equal(after.source, "database");
    assert.equal(after.card.defaults.marginPct, 25);
    assert.equal(after.card.services["visiting-card-printing"].finishing.lamination, 1);

    const invalid = await fetch(`${base}/api/admin/rates`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ ...rate, defaults: { wastagePct: 150, marginPct: 10 } }),
    });
    assert.equal(invalid.status, 400, "out-of-range wastage must be rejected");

    // 2. Quotation: create, list, accept.
    const created = await fetch(`${base}/api/admin/quotations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ enquiry_id: rows[0].id, subtotal: 1600, margin_pct: 25, total: 2000, notes: "Journey test quotation" }),
    });
    assert.equal(created.status, 200, JSON.stringify(await created.clone().json()));
    const quotation = (await created.json()).quotation;
    assert.ok(quotation.id && quotation.quote_number);

    const listQuotes = await (await fetch(`${base}/api/admin/quotations`, { headers: { Authorization: AUTH } })).json();
    assert.equal(listQuotes.quotations.length, 1);

    const accepted = await fetch(`${base}/api/admin/quotations`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ id: quotation.id, status: "accepted" }),
    });
    assert.equal(accepted.status, 200);

    // Manual quotation editing: amount, validity and terms (no automatic pricing).
    const edited = await fetch(`${base}/api/admin/quotations`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ id: quotation.id, total: 2500, valid_until: "2027-01-15", notes: "50% advance, balance before dispatch." }),
    });
    assert.equal(edited.status, 200);
    const editedJson = await edited.json();
    assert.equal(editedJson.quotation.total, 2500);
    assert.equal(editedJson.quotation.valid_until, "2027-01-15");

    const docNoAuth = await fetch(`${base}/admin/quotations/${quotation.id}`, { redirect: "manual" });
    assert.equal(docNoAuth.status, 401, "quotation document must require admin auth");
    const doc = await fetch(`${base}/admin/quotations/${quotation.id}`, { headers: { Authorization: AUTH } });
    assert.equal(doc.status, 200);
    const docHtml = await doc.text();
    assert.ok(docHtml.includes(quotation.quote_number), "quotation document shows its number");
    assert.ok(docHtml.includes("50% advance, balance before dispatch."), "quotation document shows the terms");
    assert.ok(docHtml.includes("Share on WhatsApp"), "quotation offers WhatsApp sharing");

    // 3. Order from the accepted quotation.
    const orderRes = await fetch(`${base}/api/admin/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ quotation_id: quotation.id, advance_amount: 1000, balance_amount: 1000 }),
    });
    assert.equal(orderRes.status, 200, JSON.stringify(await orderRes.clone().json()));
    const order = (await orderRes.json()).order;
    assert.equal(order.quotation_id, quotation.id);
    assert.equal(order.enquiry_id, rows[0].id);
    assert.equal(order.total_amount, 2500);

    const orderPatch = await fetch(`${base}/api/admin/orders`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ id: order.id, status: "in_production", tracking_ref: "RTC-TEST-1" }),
    });
    assert.equal(orderPatch.status, 200);

    // 4. Production event.
    const event = await fetch(`${base}/api/admin/production`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ order_id: order.id, stage: "in_production", note: "Press started" }),
    });
    assert.equal(event.status, 200);
    const events = await (await fetch(`${base}/api/admin/production?order_id=${order.id}`, { headers: { Authorization: AUTH } })).json();
    assert.equal(events.events.length, 1);
    assert.equal(events.events[0].stage, "in_production");

    // 5. Artwork approval.
    const artwork = await fetch(`${base}/api/admin/artwork`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ order_id: order.id, file_path: "quotes/test-design.pdf", version: 1 }),
    });
    assert.equal(artwork.status, 200);
    const approval = (await artwork.json()).approval;
    assert.equal(approval.status, "pending");

    const approved = await fetch(`${base}/api/admin/artwork`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ id: approval.id, status: "approved" }),
    });
    assert.equal(approved.status, 200);
    assert.ok((await approved.json()).approval.approved_at);

    // 6. Follow-up: schedule, list with overdue flag, complete.
    const follow = await fetch(`${base}/api/admin/follow-ups`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ enquiry_id: rows[0].id, due_at: "2026-12-20", note: "Call back" }),
    });
    assert.equal(follow.status, 200);
    const followUp = (await follow.json()).followUp;

    const followList = await (await fetch(`${base}/api/admin/follow-ups`, { headers: { Authorization: AUTH } })).json();
    assert.equal(followList.followUps.length, 1);
    assert.equal(followList.followUps[0].overdue, true);

    const done = await fetch(`${base}/api/admin/follow-ups`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: AUTH },
      body: JSON.stringify({ id: followUp.id, done: true }),
    });
    assert.equal(done.status, 200);

    // 7. Everything remains connected to the same customer/enquiry.
    const orders = await (await fetch(`${base}/api/admin/orders`, { headers: { Authorization: AUTH } })).json();
    assert.equal(orders.orders.length, 1);
    assert.equal(orders.orders[0].enquiry_id, rows[0].id);

    // 8. Deletion works for records the owner manages (production history is kept as an audit trail).
    for (const [endpoint, id] of [
      ["/api/admin/follow-ups", followUp.id],
      ["/api/admin/artwork", approval.id],
      ["/api/admin/orders", order.id],
      ["/api/admin/quotations", quotation.id],
    ]) {
      const del = await fetch(`${base}${endpoint}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: AUTH },
        body: JSON.stringify({ id }),
      });
      assert.equal(del.status, 200, `delete ${endpoint}`);
    }
    const remaining = await (await fetch(`${base}/api/admin/quotations`, { headers: { Authorization: AUTH } })).json();
    assert.equal(remaining.quotations.length, 0);
  });

  // --- Admin auth + persistence --------------------------------------------
  await test("GET /admin without auth returns 401 with Basic challenge", async () => {
    const res = await fetch(`${base}/admin`, { redirect: "manual" });
    assert.equal(res.status, 401);
    assert.match(res.headers.get("www-authenticate") || "", /^Basic realm=/);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal(await res.text(), "Authentication required.");
    for (const sub of ["/admin/customers", "/admin/rates", "/admin/quotations", "/admin/operations", "/admin/settings"]) {
      const subRes = await fetch(`${base}${sub}`, { redirect: "manual" });
      assert.equal(subRes.status, 401, `${sub} must require admin auth`);
    }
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
      body: JSON.stringify({ id: target.id, conversion_status: "converted", revenue_value: 12500.55, status: "ready" }),
    });
    const json = await res.json();
    assert.equal(res.status, 200, JSON.stringify(json));
    assert.equal(json.ok, true);
    assert.equal(json.enquiry.conversion_status, "converted");
    assert.equal(json.enquiry.revenue_value, 12500.55);
    assert.equal(json.enquiry.status, "ready");
    // Mock row was actually updated via the service-role key.
    assert.equal(target.conversion_status, "converted");
    assert.equal(target.revenue_value, 12500.55);
    assert.equal(target.status, "ready");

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
    assert.equal(await patch({ id: target.id, status: "shipped-by-drone" }), 400);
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
    const csp = res.headers.get("content-security-policy") || "";
    assert.match(csp, /default-src 'self'/);
    assert.match(csp, /object-src 'none'/);
    assert.match(csp, /frame-ancestors 'self'/);
  });

  await test("robots.txt disallows admin/api; llms.txt and sitemap.xml are served with approved structure", async () => {
    const robots = await (await fetch(`${base}/robots.txt`)).text();
    assert.match(robots, /Disallow: \/admin/);
    assert.match(robots, /Disallow: \/api\//);
    assert.match(robots, /Sitemap:/);
    for (const agent of ["OAI-SearchBot", "ChatGPT-User", "GPTBot", "PerplexityBot", "ClaudeBot", "Claude-SearchBot", "Google-Extended"]) {
      assert.match(robots, new RegExp(`User-Agent: ${agent}\\s*\\nAllow: /\\s*\\nDisallow: /admin\\s*\\nDisallow: /api/`, "i"), `robots.txt missing explicit rules for ${agent}`);
    }

    const llms = await fetch(`${base}/llms.txt`);
    assert.equal(llms.status, 200);
    const llmsText = await llms.text();
    assert.match(llmsText, /Bhargavi Graphics/);
    assert.match(llmsText, /\/api\/mcp/);
    assert.ok(llmsText.includes(STATEMENTS.moq));
    assert.ok(llmsText.includes(STATEMENTS.turnaround));
    assert.ok(llmsText.includes(STATEMENTS.pricing));
    assert.match(llmsText, /Andhra Pradesh and Telangana/);
    assert.ok(llmsText.includes("rakesh@wedobulkprinting.in"), "llms.txt should carry the public email");
    assert.ok(!llmsText.includes("bhargavi.designprint@gmail.com"), "llms.txt should not carry the old Gmail address");
    assert.ok(llmsText.includes(`${base}/portfolio`) || llmsText.includes("https://www.wedobulkprinting.in/portfolio"), "llms.txt should link the portfolio page");
    assert.match(llmsText, /OAI-SearchBot/);
    for (const slug of CATEGORY_SLUGS) {
      assert.ok(llmsText.includes(`/services/${slug}`), `llms.txt should include category ${slug}`);
    }
    assert.ok(!OLD_CLAIMS.test(llmsText), "llms.txt should not contain old MOQ/turnaround or South India claims");

    const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
    assert.match(sitemap, /packaging-cardboard-bulk-printing/);
    assert.match(sitemap, /\/blog\/bulk-cardboard-box-printing-guide-hyderabad/);
    assert.match(sitemap, /\/services</);
    for (const slug of CATEGORY_SLUGS) {
      assert.ok(sitemap.includes(`/services/${slug}<`), `sitemap should include category ${slug}`);
    }
    const urlCount = (sitemap.match(/<loc>/g) || []).length;
    assert.equal(urlCount, 41, `expected 41 sitemap URLs (11 static + 6 categories + 18 services + 6 posts), got ${urlCount}`);
  });

  await test("structured data: LocalBusiness graph with 18-service catalog, WebSite, and portfolio ImageGallery", async () => {
    const html = await (await fetch(`${base}/`)).text();
    const scripts = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
    assert.equal(scripts.length, 1, "homepage should emit one JSON-LD graph script");
    const graph = JSON.parse(scripts[0][1]);
    assert.equal(graph["@context"], "https://schema.org");
    const nodes = graph["@graph"];
    assert.ok(Array.isArray(nodes), "expected @graph array");
    const business = nodes.find((n) => n["@type"] === "LocalBusiness");
    assert.ok(business, "LocalBusiness node missing");
    assert.ok(business["@id"].endsWith("#business"));
    assert.equal(business.email, "rakesh@wedobulkprinting.in");
    assert.equal(business.telephone, "+919441230700");
    assert.equal(business.address.addressLocality, "Hyderabad");
    assert.equal(business.address.addressRegion, "Telangana");
    assert.ok(business.areaServed.some((a) => a.name === "Andhra Pradesh"));
    assert.ok(business.areaServed.some((a) => a.name === "Telangana"));
    assert.ok(business.geo.latitude && business.geo.longitude);
    assert.ok(business.hasMap);
    assert.ok(business.openingHoursSpecification.length >= 1);
    assert.equal(business.hasOfferCatalog["@type"], "OfferCatalog");
    assert.equal(business.hasOfferCatalog.itemListElement.length, 18);
    assert.ok(
      business.hasOfferCatalog.itemListElement.every(
        (s) => s["@type"] === "Service" && s.name && /^https:\/\//.test(s.url) && s.provider?.["@id"] === business["@id"],
      ),
    );
    const website = nodes.find((n) => n["@type"] === "WebSite");
    assert.ok(website && website["@id"].endsWith("#website"));
    assert.equal(website.publisher["@id"], business["@id"]);
    assert.ok(!scripts[0][1].includes('"@type":"Offer"'), "business graph must not publish Offer/price data");
    assert.ok(html.includes("/favicon.png") && html.includes("/apple-icon.png"));
    assert.ok(html.includes("production partners") && html.includes("footer-logo.png"));
    assert.ok(html.includes("All types of Bulk Printing Solutions"));
    assert.ok(!html.includes("bhargavi.designprint@gmail.com"));

    const portfolioHtml = await (await fetch(`${base}/portfolio`)).text();
    const pScripts = [...portfolioHtml.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const gallery = pScripts.find((s) => s["@type"] === "ImageGallery");
    assert.ok(gallery, "portfolio ImageGallery schema missing");
    assert.ok(!("numberOfItems" in gallery), "ImageGallery must not use numberOfItems");
    assert.equal(gallery.image.length, 95);
    assert.equal(gallery.isPartOf["@id"], "https://www.wedobulkprinting.in/#website");
    assert.ok(gallery.image.every((img) => img["@type"] === "ImageObject" && img.contentUrl.startsWith("https://www.wedobulkprinting.in/portfolio/")));
  });

  await test("key pages render with approved wording, category architecture and no old claims", async () => {
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    const homeHtml = await home.text();
    assert.ok(!OLD_CLAIMS.test(homeHtml), "home page should not contain old claims");
    assert.match(homeHtml, /Andhra Pradesh and Telangana/);
    assert.ok(homeHtml.includes(STATEMENTS.moq));
    assert.ok(homeHtml.includes(STATEMENTS.turnaround));
    assert.ok(homeHtml.includes(STATEMENTS.pricing));
    assert.match(homeHtml, /href="\/services"/);
    assert.match(homeHtml, /\/og-default\.jpg/);
    assert.ok(!homeHtml.includes("Offset printing machine at Bhargavi Graphics"), "hero alt must not imply press ownership");
    assert.ok(!homeHtml.includes("offset-printing-machine.png"), "home page should use optimised hero image");
    assert.match(homeHtml, /production partners/);

    const quote = await fetch(`${base}/request-a-quote`);
    assert.equal(quote.status, 200);
    const quoteHtml = await quote.text();
    assert.match(quoteHtml, /Request a Quotation/);
    assert.ok(!OLD_CLAIMS.test(quoteHtml), "quote page should not contain old claims");
    assert.match(quoteHtml, /max (?:<!-- -->)?4 MB/i);
    assert.match(quoteHtml, /Ask the printing assistant/);

    const service = await fetch(`${base}/packaging-cardboard-bulk-printing`);
    assert.equal(service.status, 200);
    const serviceHtml = await service.text();
    assert.match(serviceHtml, /application\/ld\+json/);
    assert.match(serviceHtml, /FAQPage/);
    assert.match(serviceHtml, /"@type":"Service"/);
    assert.ok(!serviceHtml.includes('"@type":"Offer"'), "quote-based services must not publish Offer/price data");
    assert.ok(!OLD_CLAIMS.test(serviceHtml), "service page should not contain old claims");
    assert.ok(serviceHtml.includes(STATEMENTS.moq));
    assert.ok(serviceHtml.includes(STATEMENTS.turnaround));
    assert.ok(serviceHtml.includes(STATEMENTS.pricing));
    assert.match(serviceHtml, /Who does the printing\?/);
    assert.match(serviceHtml, /What can I order under /);
    assert.match(serviceHtml, /Printing arranged through production partners/);
    assert.ok(!serviceHtml.includes("What we print"), "service page should not claim in-house printing");
    assert.match(serviceHtml, /href="\/services\/packaging-labels"/);
    assert.ok(!serviceHtml.includes("packaging-cardboard-bulk-printing-2.svg"), "missing gallery image must not be referenced");

    const galleryService = await fetch(`${base}/visiting-card-printing`);
    assert.equal(galleryService.status, 200);
    const galleryHtml = await galleryService.text();
    assert.ok(galleryHtml.includes("/products/visiting-card-printing-1.jpg"));
    assert.ok(galleryHtml.includes("/products/visiting-card-printing-2.svg"));
    assert.ok(galleryHtml.includes("/products/visiting-card-printing-3.svg"));

    const servicesHub = await fetch(`${base}/services`);
    assert.equal(servicesHub.status, 200);
    const hubHtml = await servicesHub.text();
    assert.match(hubHtml, /Printing &amp; Packaging Services/);
    for (const slug of CATEGORY_SLUGS) {
      assert.ok(hubHtml.includes(`href="/services/${slug}"`), `services hub should link category ${slug}`);
    }

    for (const slug of CATEGORY_SLUGS) {
      const res = await fetch(`${base}/services/${slug}`);
      assert.equal(res.status, 200, `category page ${slug}`);
      const html = await res.text();
      assert.match(html, /BreadcrumbList/);
      assert.ok(!OLD_CLAIMS.test(html), `category page ${slug} should not contain old claims`);
    }
    assert.match(await (await fetch(`${base}/services/packaging-labels`)).text(), /Packaging \/ Cardboard Bulk Printing/);
    const missingCategory = await fetch(`${base}/services/not-a-category`);
    assert.equal(missingCategory.status, 404);
    assert.match(await missingCategory.text(), /<title>Page not found \| Bhargavi Graphics<\/title>/);

    const blog = await fetch(`${base}/blog`);
    assert.equal(blog.status, 200);
    const blogHtml = await blog.text();
    assert.ok(!OLD_CLAIMS.test(blogHtml), "blog index should not contain old claims");
    assert.match(blogHtml, /blog-grid/);
    assert.match(blogHtml, /<span class="muted small blog-date">15 Nov 2024<\/span>/, "blog index should show friendly dates");
    assert.ok(!blogHtml.includes(">2024-11-15<"), "blog index should not show raw ISO dates");

    const post = await fetch(`${base}/blog/printing-moq-turnaround-hyderabad-bulk-orders`);
    assert.equal(post.status, 200);
    const postHtml = await post.text();
    assert.ok(!OLD_CLAIMS.test(postHtml), "blog post should not contain old claims");
    assert.ok(postHtml.includes(STATEMENTS.moq));
    assert.ok(postHtml.includes(STATEMENTS.turnaround));
    assert.match(postHtml, /"@type":"Article"/);
    assert.match(postHtml, /BreadcrumbList/);
    assert.match(postHtml, /Published (?:<!-- -->)?5 Sep 2024/);
    assert.match(postHtml, /Updated 24 Dec 2026/);

    // Blog body must render semantic headings and safe links, never raw Markdown/HTML.
    const articleBody = (html) => html.match(/<div class="article-body">([\s\S]*?)<\/div>/)?.[1] || "";
    const moqBody = articleBody(postHtml);
    assert.ok(moqBody.length > 0, "MOQ post should render an article body");
    assert.match(moqBody, /<h2>/, "MOQ post should render its first heading as an h2");
    assert.ok(!/##\s/.test(moqBody), "MOQ post must not show raw Markdown headings");
    assert.ok(!/&lt;a\s/.test(moqBody), "MOQ post must not show raw HTML anchors");
    assert.match(moqBody, /<ol>/, "MOQ post numbered steps should render as an ordered list");

    const offset = await fetch(`${base}/blog/offset-vs-digital-printing-which-is-right-for-bulk-orders`);
    assert.equal(offset.status, 200);
    const offsetBody = articleBody(await offset.text());
    assert.match(offsetBody, /<strong>Large bulk orders<\/strong>/, "Markdown bold should render as <strong>");
    assert.ok(!/\*\*/.test(offsetBody), "no raw bold markers should be visible");

    const cardboard = await fetch(`${base}/blog/bulk-cardboard-box-printing-guide-hyderabad`);
    assert.equal(cardboard.status, 200);
    const cardboardBody = articleBody(await cardboard.text());
    assert.ok(!/##\s/.test(cardboardBody), "cardboard post must not show raw Markdown headings");
    assert.ok(!/&lt;a\s/.test(cardboardBody), "cardboard post must not show raw HTML anchors");
    assert.match(cardboardBody, /<a href="\/request-a-quote">Request a quotation<\/a>/, "inline link should be a real anchor");
    assert.match(cardboardBody, /<h2>/, "cardboard post should have h2 headings");

    const privacy = await fetch(`${base}/privacy`);
    assert.equal(privacy.status, 200);
    const privacyHtml = await privacy.text();
    assert.match(privacyHtml, /Privacy Policy/);
    assert.match(privacyHtml, /24 months/, "privacy policy should state the approved retention period");
    assert.match(privacyHtml, /RTC Cargo/, "privacy policy should mention the transport operator");
    assert.ok(!privacyHtml.includes("[TO CONFIRM"), "privacy page must not show internal placeholders");

    for (const [path, expected] of [
      ["/terms", /Terms &(?:amp;)? Conditions/],
      ["/refund-policy", /Cancellation &(?:amp;)? Reprint Policy/],
      ["/shipping", /Delivery &(?:amp;)? Shipping Policy/],
    ]) {
      const res = await fetch(`${base}${path}`);
      assert.equal(res.status, 200, `legal page ${path}`);
      const html = await res.text();
      assert.match(html, expected, `legal page ${path} content`);
      assert.ok(!html.includes("[TO CONFIRM"), `legal page ${path} must not show internal placeholders`);
      assert.ok(!html.includes("[LEGAL REVIEW"), `legal page ${path} must not show review flags`);
    }
    assert.match(await (await fetch(`${base}/shipping`)).text(), /RTC Cargo/);
    assert.match(await (await fetch(`${base}/refund-policy`)).text(), /7 days/);
    assert.match(await (await fetch(`${base}/terms`)).text(), /15 days/);

    // Legacy URL parity: these pages exist on the old live site and must stay available.
    for (const path of ["/about", "/contact", "/portfolio"]) {
      const res = await fetch(`${base}${path}`);
      assert.equal(res.status, 200, `parity page ${path}`);
      const html = await res.text();
      assert.match(html, /<h1>/, `${path} should have an h1`);
      assert.ok(!/Saroornagar/.test(html), `${path} must not publish the old shop address`);
    }
    assert.match(await (await fetch(`${base}/about`)).text(), /Andhra Pradesh and Telangana/);
    assert.match(await (await fetch(`${base}/contact`)).text(), /rakesh@wedobulkprinting\.in/);
    assert.match(await (await fetch(`${base}/portfolio`)).text(), /graphic-design\.html/);

    const icon = await fetch(`${base}/icon.png`);
    assert.equal(icon.status, 200);
    assert.match(icon.headers.get("content-type") || "", /image\/png/);
    const og = await fetch(`${base}/og-default.jpg`);
    assert.equal(og.status, 200);
    assert.match(og.headers.get("content-type") || "", /image\/jpeg/);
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
