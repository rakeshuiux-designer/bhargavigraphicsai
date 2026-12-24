/**
 * Ops data-access tests (graceful behaviour when the platform tables are absent).
 * Run: npm run test:ops
 */

import assert from "node:assert/strict";
import { listOps, insertOps, updateOps } from "../lib/ops";

const realFetch = globalThis.fetch;
const passed: string[] = [];

async function test(name: string, fn: () => Promise<void> | void) {
  await fn();
  passed.push(name);
  console.log(`  ✓ ${name}`);
}

function stub(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  globalThis.fetch = (async (url: unknown, init?: RequestInit) => handler(String(url), init)) as typeof fetch;
}

async function main() {
  console.log("Ops data-access tests");

  await test("not configured returns a clear error", async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_KEY;
    const r = await listOps("orders");
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.error, /not configured/i);
  });

  await test("missing table is reported as migration required", async () => {
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_KEY = "test-key";
    stub(
      () =>
        new Response(JSON.stringify({ code: "PGRST205", message: "Could not find the table" }), {
          status: 404,
          headers: { "content-type": "application/json" },
        }),
    );
    const r = await listOps("orders");
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.migrationRequired, true);
      assert.match(r.error, /platform_ops\.sql/);
    }
  });

  await test("list returns table data", async () => {
    stub(() => new Response(JSON.stringify([{ id: 1, status: "ready" }]), { status: 200 }));
    const r = await listOps<{ id: number }[]>("orders");
    assert.equal(r.ok, true);
    if (r.ok) assert.deepEqual(r.data, [{ id: 1, status: "ready" }]);
  });

  await test("insert sends a POST", async () => {
    let method = "";
    stub((_url, init) => {
      method = init?.method || "GET";
      return new Response(JSON.stringify([{ id: 2 }]), { status: 201 });
    });
    const r = await insertOps("follow_ups", { due_at: "2026-12-24" });
    assert.equal(method, "POST");
    assert.equal(r.ok, true);
  });

  await test("update targets the row id", async () => {
    let url = "";
    stub((u) => {
      url = u;
      return new Response(JSON.stringify([{ id: 5 }]), { status: 200 });
    });
    const r = await updateOps("orders", 5, { status: "ready" });
    assert.equal(r.ok, true);
    assert.match(url, /orders\?id=eq\.5$/);
  });

  await test("server errors are returned gracefully", async () => {
    stub(() => new Response("boom", { status: 500 }));
    const r = await listOps("quotations");
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.error, /500/);
  });

  globalThis.fetch = realFetch;
  console.log(`\n${passed.length} ops tests passed.`);
}

main().catch((err) => {
  globalThis.fetch = realFetch;
  console.error("\nOps test failed:", err);
  process.exitCode = 1;
});
