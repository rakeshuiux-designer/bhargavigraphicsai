/**
 * Rate-card persistence tests.
 * Run: npm run test:ratecard
 */

import assert from "node:assert/strict";
import { loadRateCard, saveRateCard, validateRateCard } from "../lib/rate-card";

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

const validCard = {
  confirmed: true,
  updated: "2026-12-23",
  defaults: { wastagePct: 8, marginPct: 25 },
  services: {
    "visiting-card-printing": {
      setup: 120,
      perUnit: 1.5,
      perSqIn: 0.2,
      perGsm: 0.01,
      baseGsm: 100,
      perColour: 0.3,
      doubleSideMultiplier: 1.6,
      finishing: { lamination: 0.8 },
    },
  },
};

async function main() {
  console.log("Rate-card persistence tests");

  await test("falls back to the file rate card when Supabase is not configured", async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_KEY;
    const r = await loadRateCard();
    assert.equal(r.source, "file");
    assert.equal(r.persisted, false);
    assert.match(r.warning || "", /not configured/i);
  });

  await test("loads the saved rate card from app_settings", async () => {
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_KEY = "test-key";
    stub(() => new Response(JSON.stringify([{ value: { ...validCard, currency: "INR" } }]), { status: 200 }));
    const r = await loadRateCard();
    assert.equal(r.source, "database");
    assert.equal(r.persisted, true);
    assert.equal(r.card.defaults.marginPct, 25);
  });

  await test("reports the missing table and falls back to the file", async () => {
    stub(() => new Response(JSON.stringify({ code: "PGRST205" }), { status: 404 }));
    const r = await loadRateCard();
    assert.equal(r.source, "file");
    assert.match(r.warning || "", /not installed/i);
  });

  await test("validates and normalises a complete rate card", () => {
    const v = validateRateCard(validCard);
    assert.equal(v.ok, true);
    if (v.ok) {
      assert.equal(v.card.currency, "INR");
      assert.equal(v.card.services["visiting-card-printing"].doubleSideMultiplier, 1.6);
      assert.equal(v.card.services["visiting-card-printing"].finishing.lamination, 0.8);
    }
  });

  await test("rejects negative rates and unknown services", () => {
    const neg = validateRateCard({ ...validCard, services: { "visiting-card-printing": { ...validCard.services["visiting-card-printing"], perUnit: -2 } } });
    assert.equal(neg.ok, false);
    if (!neg.ok) assert.match(neg.error, /per piece/i);
    const unknown = validateRateCard({ ...validCard, services: { "not-a-service": validCard.services["visiting-card-printing"] } });
    assert.equal(unknown.ok, false);
    if (!unknown.ok) assert.match(unknown.error, /Unknown service/);
  });

  await test("rejects out-of-range defaults", () => {
    const r = validateRateCard({ ...validCard, defaults: { wastagePct: 150, marginPct: 10 } });
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.error, /Wastage %/);
  });

  await test("saves the rate card with an upsert", async () => {
    let url = "";
    let method = "";
    stub((u, init) => {
      url = u;
      method = init?.method || "";
      return new Response(JSON.stringify([{ key: "rate_card" }]), { status: 201 });
    });
    const v = validateRateCard(validCard);
    assert.equal(v.ok, true);
    if (!v.ok) return;
    const r = await saveRateCard(v.card);
    assert.equal(r.ok, true);
    assert.equal(method, "POST");
    assert.match(url, /app_settings\?on_conflict=key$/);
  });

  await test("reports migration required when saving without the table", async () => {
    stub(() => new Response(JSON.stringify({ code: "PGRST205" }), { status: 404 }));
    const v = validateRateCard(validCard);
    if (!v.ok) throw new Error("fixture invalid");
    const r = await saveRateCard(v.card);
    assert.equal(r.ok, false);
    assert.equal(r.migrationRequired, true);
  });

  globalThis.fetch = realFetch;
  console.log(`\n${passed.length} rate-card tests passed.`);
}

main().catch((err) => {
  globalThis.fetch = realFetch;
  console.error("\nRate-card test failed:", err);
  process.exitCode = 1;
});
