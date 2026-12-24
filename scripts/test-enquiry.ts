/**
 * Unit tests for lib/enquiry.ts using a local mock Supabase server.
 * Run:  npm run test:enquiry
 */

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import assert from "node:assert/strict";

type Recorded = { method: string; url: string; body: Buffer; headers: IncomingMessage["headers"] };

const recorded: Recorded[] = [];
const resendCalls: { url: string; init?: RequestInit }[] = [];
let resendMode: "ok" | "network-error" = "ok";
let failDb = false;
let lastRow: Record<string, unknown> | null = null;

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

const mock = createServer(async (req: IncomingMessage, res: ServerResponse) => {
  const body = await readBody(req);
  recorded.push({ method: req.method || "", url: req.url || "", body, headers: req.headers });

  if (req.method === "POST" && req.url === "/rest/v1/enquiries") {
    if (failDb) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ message: "simulated db failure" }));
      return;
    }
    lastRow = JSON.parse(body.toString("utf8"));
    res.writeHead(201, { "Content-Type": "application/json" });
    res.end("");
    return;
  }

  if (req.method === "POST" && (req.url || "").startsWith("/storage/v1/object/quotes/")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ Key: req.url }));
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ message: "not found" }));
});

function baseFields(overrides: Record<string, string> = {}) {
  return {
    name: "Priya Sharma",
    company: "Acme Foods",
    mobile: "9441230700",
    email: "priya@example.com",
    quantity: "1000 pieces",
    location: "Hyderabad",
    channel: "mcp",
    ...overrides,
  };
}

function makeForm(
  fields: Record<string, string>,
  products: string[] = ["Packaging / Cardboard Bulk Printing"],
  file?: File,
): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  for (const p of products) fd.append("products", p);
  if (file) fd.append("file", file);
  return fd;
}

function reset() {
  recorded.length = 0;
  resendCalls.length = 0;
  resendMode = "ok";
  lastRow = null;
  failDb = false;
}

const passed: string[] = [];
async function test(name: string, fn: () => Promise<void>) {
  reset();
  await fn();
  passed.push(name);
  console.log(`  ✓ ${name}`);
}

async function main() {
  await new Promise<void>((resolve) => mock.listen(0, "127.0.0.1", resolve));
  const port = (mock.address() as AddressInfo).port;
  process.env.SUPABASE_URL = `http://127.0.0.1:${port}`;
  process.env.SUPABASE_SERVICE_KEY = "test-service-key";
  delete process.env.RESEND_API_KEY;
  delete process.env.NOTIFY_EMAIL;
  delete process.env.RESEND_FROM_EMAIL;

  // Intercept only the Resend endpoint so notification requests are asserted
  // without making any real network call or sending email.
  const realFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url === "https://api.resend.com/emails") {
      resendCalls.push({ url, init });
      if (resendMode === "network-error") throw new Error("simulated network failure");
      return new Response(JSON.stringify({ id: "email_test_123" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return realFetch(input, init);
  }) as typeof fetch;

  const { processEnquiry, normalizeMobile } = await import("../lib/enquiry");

  console.log("Enquiry pipeline tests (mock Supabase)");

  await test("normalizes Indian mobile formats to 10 digits", async () => {
    assert.equal(normalizeMobile("+91 94412 30700"), "9441230700");
    assert.equal(normalizeMobile("094412 30700"), "9441230700");
    assert.equal(normalizeMobile("94412-30700"), "9441230700");
  });

  await test("honeypot submissions are silently accepted and never stored", async () => {
    const result = await processEnquiry(makeForm(baseFields({ website: "http://spam.example" })));
    assert.deepEqual(result, { ok: true, lead_quality: "spam" });
    assert.equal(recorded.length, 0);
  });

  await test("missing required fields are rejected with 400", async () => {
    const result = await processEnquiry(makeForm(baseFields({ email: "" })));
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 400);
    assert.equal(recorded.length, 0);
  });

  await test("invalid mobile number is rejected", async () => {
    const result = await processEnquiry(makeForm(baseFields({ mobile: "12345" })));
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 400);
  });

  await test("empty product list is rejected", async () => {
    const result = await processEnquiry(makeForm(baseFields(), []));
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 400);
  });

  await test("valid MCP enquiry with file is stored with attribution and scored high", async () => {
    const pdfBytes = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n", "utf8");
    const file = new File([pdfBytes], "Design.PDF", { type: "application/pdf" });
    const result = await processEnquiry(
      makeForm(
        baseFields({
          name: "Priya Sharma",
          mobile: "+91 94412 30700",
          email: "PRIYA@Example.com",
          quantity: "1000 pieces",
          size: "10 x 6 x 3 inches",
          material: "Corrugated board",
          utm_source: "chatgpt",
          utm_medium: "ai",
          utm_campaign: "bulk-packaging",
          referrer: "https://chatgpt.com/",
          landing_page: "/packaging-cardboard-bulk-printing",
          channel: "mcp",
        }),
        ["Packaging / Cardboard Bulk Printing", "Labels / Stickers"],
        file,
      ),
    );

    assert.deepEqual(result, { ok: true, lead_quality: "high" });

    const upload = recorded.find((r) => r.url.startsWith("/storage/v1/object/quotes/"));
    assert.ok(upload, "expected a storage upload");
    assert.equal(upload.headers.authorization, "Bearer test-service-key");
    assert.equal(upload.headers.apikey, "test-service-key");

    const row = lastRow as Record<string, unknown>;
    assert.ok(row);
    assert.equal(row.mobile, "9441230700");
    assert.equal(row.email, "priya@example.com");
    assert.equal(row.products, "Packaging / Cardboard Bulk Printing, Labels / Stickers");
    assert.equal(row.channel, "mcp");
    assert.equal(row.status, "new");
    assert.equal(row.conversion_status, "new");
    assert.equal(row.lead_quality, "high");
    assert.equal(row.utm_source, "chatgpt");
    assert.equal(row.referrer, "https://chatgpt.com/");
    assert.match(String(row.file_path), /^\d+-[0-9a-f-]+\.pdf$/);
  });

  await test("medium-intent enquiry is scored medium", async () => {
    const result = await processEnquiry(
      makeForm(
        baseFields({
          company: "Local Shop",
          quantity: "500 pieces",
          size: "A5",
          material: "300 GSM art card",
          channel: "website",
        }),
        ["Visiting Cards"],
      ),
    );
    assert.deepEqual(result, { ok: true, lead_quality: "medium" });
    const row = lastRow as Record<string, unknown>;
    assert.equal(row.channel, "website");
    assert.equal(row.file_path, "");
    assert.equal(row.lead_quality, "medium");
  });

  await test("unsafe channel values fall back to direct", async () => {
    const result = await processEnquiry(makeForm(baseFields({ channel: "mcp!<script>" })));
    assert.equal(result.ok, true);
    assert.equal((lastRow as Record<string, unknown>).channel, "direct");
  });

  await test("file larger than 4 MB is rejected before upload with 413", async () => {
    const big = new File([new Uint8Array(4 * 1024 * 1024 + 1)], "big.pdf", { type: "application/pdf" });
    const result = await processEnquiry(makeForm(baseFields(), undefined, big));
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.status, 413);
      assert.match(result.error, /4 MB/);
      assert.match(result.error, /too large/i);
    }
    assert.equal(recorded.length, 0);
  });

  await test("unsupported file extension is rejected before upload", async () => {
    const exe = new File([new Uint8Array([1])], "virus.exe", { type: "application/octet-stream" });
    const result = await processEnquiry(makeForm(baseFields(), undefined, exe));
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.status, 400);
      assert.match(result.error, /Unsupported file type/i);
    }
    assert.equal(recorded.length, 0);
  });

  await test("file with spoofed extension (bad signature) is rejected before upload", async () => {
    const spoofed = new File([new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00])], "design.pdf", { type: "application/pdf" });
    const result = await processEnquiry(makeForm(baseFields(), undefined, spoofed));
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.status, 400);
      assert.match(result.error, /does not appear to be a valid/i);
    }
    assert.equal(recorded.length, 0);
  });

  await test("valid PNG signature is accepted and uploaded", async () => {
    const png = new File(
      [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d])],
      "artwork.png",
      { type: "image/png" },
    );
    const result = await processEnquiry(makeForm(baseFields(), undefined, png));
    assert.equal(result.ok, true, JSON.stringify(result));
    assert.match(String((lastRow as Record<string, unknown>).file_path), /\.png$/);
  });

  await test("database failure returns a friendly 500 and does not throw", async () => {
    failDb = true;
    const result = await processEnquiry(makeForm(baseFields()));
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.status, 500);
      assert.match(result.error, /WhatsApp/);
    }
  });

  await test("notification email request is built correctly when Resend is configured", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.NOTIFY_EMAIL = "owner@example.com";
    process.env.RESEND_FROM_EMAIL = "Bhargavi Graphics <notify@example.com>";
    try {
      const result = await processEnquiry(makeForm(baseFields({ name: "Test <Buyer>" })));
      assert.deepEqual(result, { ok: true, lead_quality: "medium" });
      assert.equal(resendCalls.length, 1);
      const call = resendCalls[0];
      assert.equal(call.init?.method, "POST");
      const headers = new Headers(call.init?.headers);
      assert.equal(headers.get("authorization"), "Bearer re_test_key");
      assert.equal(headers.get("content-type"), "application/json");
      const payload = JSON.parse(String(call.init?.body)) as Record<string, string>;
      assert.equal(payload.from, "Bhargavi Graphics <notify@example.com>");
      assert.equal(payload.to, "owner@example.com");
      assert.equal(payload.reply_to, "priya@example.com");
      assert.match(payload.subject, /^New quote request: .* \(medium lead\)$/);
      assert.ok(payload.html.includes("<p><b>name:</b> Test &lt;Buyer&gt;</p>"));
      assert.ok(payload.html.includes("<p><b>email:</b> priya@example.com</p>"));
    } finally {
      delete process.env.RESEND_API_KEY;
      delete process.env.NOTIFY_EMAIL;
      delete process.env.RESEND_FROM_EMAIL;
    }
  });

  await test("Resend network failure is swallowed and the customer enquiry still succeeds", async () => {
    resendMode = "network-error";
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.NOTIFY_EMAIL = "owner@example.com";
    try {
      const result = await processEnquiry(makeForm(baseFields()));
      assert.deepEqual(result, { ok: true, lead_quality: "medium" });
      assert.equal(resendCalls.length, 1);
      assert.ok(lastRow, "enquiry should still be stored before the notification fails");
    } finally {
      delete process.env.RESEND_API_KEY;
      delete process.env.NOTIFY_EMAIL;
      delete process.env.RESEND_FROM_EMAIL;
    }
  });

  console.log(`\n${passed.length} enquiry tests passed.`);
}

main()
  .catch((err) => {
    console.error("\nEnquiry test failed:", err);
    process.exitCode = 1;
  })
  .finally(() => {
    mock.close();
  });
