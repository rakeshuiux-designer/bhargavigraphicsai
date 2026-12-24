/**
 * Quotation engine.
 *
 * Rates are supplied by the owner through a rate card (data/rate-card.json).
 * Nothing here invents a price: a null rate is reported as "missing" and the
 * quotation is not produced until every required rate is configured.
 */

export type ServiceRate = {
  /** Fixed setup cost per job, INR. */
  setup: number | null;
  /** Base cost per piece, INR. */
  perUnit: number | null;
  /** Cost per square inch per piece, INR. */
  perSqIn: number | null;
  /** Cost per GSM above the reference GSM, per piece, INR. */
  perGsm: number | null;
  /** Reference GSM for perGsm. */
  baseGsm: number | null;
  /** Cost per extra printed colour, per piece, INR. */
  perColour: number | null;
  /** Multiplier applied for double-sided print (must be >= 1). */
  doubleSideMultiplier: number | null;
  /** Per-piece add-on cost keyed by finishing label. */
  finishing: Record<string, number | null>;
};

export type RateCard = {
  currency: "INR";
  /** True only when the owner has confirmed every rate. */
  confirmed: boolean;
  updated: string | null;
  defaults: { wastagePct: number | null; marginPct: number | null };
  services: Record<string, ServiceRate>;
};

export type QuoteInput = {
  serviceSlug: string;
  quantity: number;
  widthIn?: number | null;
  heightIn?: number | null;
  gsm?: number | null;
  colours?: number | null;
  sides?: 1 | 2;
  finishing?: string[];
};

export type QuoteLine = { label: string; amount: number | null };

export type QuoteResult = {
  ok: boolean;
  /** Human-readable list of rates/inputs that must be configured. */
  missing: string[];
  lines: QuoteLine[];
  unitCost: number | null;
  subtotal: number | null;
  wastage: number | null;
  cost: number | null;
  margin: number | null;
  sellingPrice: number | null;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export const RATE_FIELDS: { key: keyof Omit<ServiceRate, "finishing">; label: string }[] = [
  { key: "setup", label: "Setup charge" },
  { key: "perUnit", label: "Base price per piece" },
  { key: "perSqIn", label: "Price per sq in" },
  { key: "perGsm", label: "Price per GSM step" },
  { key: "baseGsm", label: "Reference GSM" },
  { key: "perColour", label: "Price per extra colour" },
  { key: "doubleSideMultiplier", label: "Double-sided multiplier" },
];

/** How many rate fields are configured for a service (finishing excluded). */
export function rateCompleteness(rate?: ServiceRate): { configured: number; total: number; missing: string[] } {
  const total = RATE_FIELDS.length;
  if (!rate) return { configured: 0, total, missing: RATE_FIELDS.map((f) => f.label) };
  const missing = RATE_FIELDS.filter((f) => rate[f.key] === null || rate[f.key] === undefined).map((f) => f.label);
  return { configured: total - missing.length, total, missing };
}

export function calculateQuote(input: QuoteInput, card: RateCard): QuoteResult {
  const missing: string[] = [];
  const lines: QuoteLine[] = [];
  const rate = card.services[input.serviceSlug];
  const qty = Number(input.quantity);

  if (!rate) missing.push("service rate card");
  if (!Number.isFinite(qty) || qty <= 0) missing.push("quantity");

  if (!rate || !Number.isFinite(qty) || qty <= 0) {
    return { ok: false, missing, lines, unitCost: null, subtotal: null, wastage: null, cost: null, margin: null, sellingPrice: null };
  }

  let unit = 0;
  let unitOk = true;
  const add = (label: string, amount: number | null) => {
    lines.push({ label, amount });
    if (amount === null) {
      missing.push(label);
      unitOk = false;
    } else {
      unit += amount;
    }
  };

  add("Base price per piece", rate.perUnit);

  if (input.widthIn && input.heightIn) {
    add("Size (per sq in)", rate.perSqIn === null ? null : r2(rate.perSqIn * input.widthIn * input.heightIn));
  }

  if (input.gsm) {
    if (rate.perGsm === null || rate.baseGsm === null) add("GSM rate", null);
    else add("GSM", r2(rate.perGsm * Math.max(0, input.gsm - rate.baseGsm)));
  }

  if (input.colours && input.colours > 1) {
    add(`Extra colours (${input.colours})`, rate.perColour === null ? null : r2(rate.perColour * (input.colours - 1)));
  }

  for (const finish of input.finishing ?? []) {
    add(`Finishing: ${finish}`, rate.finishing[finish] ?? null);
  }

  let unitCost: number | null = unitOk ? r2(unit) : null;

  if (unitCost !== null && input.sides === 2) {
    if (rate.doubleSideMultiplier === null) {
      missing.push("Double-sided multiplier");
      unitCost = null;
    } else {
      unitCost = r2(unitCost * rate.doubleSideMultiplier);
    }
  }

  if (rate.setup === null) missing.push("Setup charge");
  const subtotal = unitCost !== null && rate.setup !== null ? r2(rate.setup + unitCost * qty) : null;
  if (subtotal !== null && unitCost !== null) {
    lines.push({ label: "Setup", amount: rate.setup });
    lines.push({ label: `× ${qty} pieces`, amount: r2(unitCost * qty) });
  }

  const wastage = subtotal !== null && card.defaults.wastagePct !== null ? r2((subtotal * card.defaults.wastagePct) / 100) : null;
  if (wastage === null) missing.push("Wastage %");

  const cost = subtotal !== null && wastage !== null ? r2(subtotal + wastage) : null;

  const margin = cost !== null && card.defaults.marginPct !== null ? r2((cost * card.defaults.marginPct) / 100) : null;
  if (margin === null) missing.push("Margin %");

  const sellingPrice = cost !== null && margin !== null ? r2(cost + margin) : null;

  return {
    ok: missing.length === 0 && sellingPrice !== null,
    missing: [...new Set(missing)],
    lines,
    unitCost,
    subtotal,
    wastage,
    cost,
    margin,
    sellingPrice,
  };
}

export type QuotationMeta = {
  quoteNumber: string;
  date: string;
  serviceName: string;
  customer?: string;
  validDays?: number;
};

/** Render a plain-text quotation for review/copy. Missing rates are shown, never guessed. */
export function formatQuotation(result: QuoteResult, meta: QuotationMeta): string {
  const inr = (n: number | null) => (n === null ? "MISSING" : `INR ${n.toFixed(2)}`);
  const lines: string[] = [`QUOTATION ${meta.quoteNumber}`, `Date: ${meta.date}`, `Service: ${meta.serviceName}`];
  if (meta.customer) lines.push(`Customer: ${meta.customer}`);
  if (meta.validDays) lines.push(`Valid for: ${meta.validDays} days`);
  lines.push("");
  for (const l of result.lines) lines.push(`${l.label}: ${inr(l.amount)}`);
  lines.push(
    "",
    `Unit cost: ${inr(result.unitCost)}`,
    `Subtotal: ${inr(result.subtotal)}`,
    `Wastage: ${inr(result.wastage)}`,
    `Cost: ${inr(result.cost)}`,
    `Margin: ${inr(result.margin)}`,
    `Selling price: ${inr(result.sellingPrice)}`,
    "",
  );
  lines.push(result.ok ? "Status: READY FOR REVIEW" : `Status: INCOMPLETE - missing: ${result.missing.join(", ")}`);
  lines.push("Generated from the internal rate card. Not a tax invoice.");
  return lines.join("\n");
}
