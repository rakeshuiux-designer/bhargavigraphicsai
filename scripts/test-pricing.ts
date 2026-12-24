/**
 * Pricing engine tests.
 * Run: npm run test:pricing
 */

import assert from "node:assert/strict";
import { calculateQuote, formatQuotation, rateCompleteness, type RateCard } from "../lib/pricing";

const passed: string[] = [];
function test(name: string, fn: () => void) {
  fn();
  passed.push(name);
  console.log(`  ✓ ${name}`);
}

const completeRate = {
  setup: 100,
  perUnit: 2,
  perSqIn: 0.5,
  perGsm: 0.01,
  baseGsm: 100,
  perColour: 0.5,
  doubleSideMultiplier: 1.8,
  finishing: { lamination: 1 },
};

const card: RateCard = {
  currency: "INR",
  confirmed: true,
  updated: "2026-12-23",
  defaults: { wastagePct: 10, marginPct: 20 },
  services: { "visiting-card-printing": completeRate },
};

console.log("Pricing engine tests");

test("missing service reports the gap and no price", () => {
  const r = calculateQuote({ serviceSlug: "id-cards", quantity: 100 }, card);
  assert.equal(r.ok, false);
  assert.ok(r.missing.includes("service rate card"));
  assert.equal(r.sellingPrice, null);
});

test("complete rates calculate unit, wastage, margin and selling price", () => {
  const r = calculateQuote(
    {
      serviceSlug: "visiting-card-printing",
      quantity: 100,
      widthIn: 3.5,
      heightIn: 2,
      gsm: 300,
      colours: 2,
      sides: 2,
      finishing: ["lamination"],
    },
    card,
  );
  assert.equal(r.unitCost, 16.2); // 2 + 3.5 + 2 + 0.5 + 1 = 9, x1.8 double side
  assert.equal(r.subtotal, 1720); // 100 setup + 1620
  assert.equal(r.wastage, 172);
  assert.equal(r.cost, 1892);
  assert.equal(r.margin, 378.4);
  assert.equal(r.sellingPrice, 2270.4);
  assert.equal(r.ok, true);
});

test("missing wastage or margin blocks the quotation", () => {
  const noDefaults = { ...card, defaults: { wastagePct: null, marginPct: 20 } };
  const r = calculateQuote({ serviceSlug: "visiting-card-printing", quantity: 10 }, noDefaults);
  assert.equal(r.ok, false);
  assert.ok(r.missing.includes("Wastage %"));
});

test("unconfigured finishing is reported, not priced", () => {
  const r = calculateQuote({ serviceSlug: "visiting-card-printing", quantity: 10, finishing: ["spot-uv"] }, card);
  assert.equal(r.ok, false);
  assert.ok(r.missing.some((m) => m.includes("spot-uv")));
});

test("invalid quantity is rejected", () => {
  const r = calculateQuote({ serviceSlug: "visiting-card-printing", quantity: 0 }, card);
  assert.equal(r.ok, false);
  assert.ok(r.missing.includes("quantity"));
});

test("rate completeness counts configured fields", () => {
  assert.equal(rateCompleteness(completeRate).configured, 7);
  assert.equal(rateCompleteness(undefined).configured, 0);
});

test("generated quotation states missing rates plainly", () => {
  const text = formatQuotation(calculateQuote({ serviceSlug: "id-cards", quantity: 5 }, card), {
    quoteNumber: "BG-TEST",
    date: "2026-12-23",
    serviceName: "ID Cards",
  });
  assert.match(text, /INCOMPLETE/);
  assert.match(text, /missing: service rate card/);
});

console.log(`\n${passed.length} pricing tests passed.`);
