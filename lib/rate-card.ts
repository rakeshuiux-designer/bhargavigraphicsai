/**
 * Rate-card persistence.
 *
 * Primary store: Supabase `app_settings` (key = 'rate_card'), created by the
 * prepared additive migration. Until that migration is applied, the app falls
 * back to the read-only file data/rate-card.json so quotations still work.
 */

import fileCard from "@/data/rate-card.json";
import { products } from "@/lib/products";
import type { RateCard, ServiceRate } from "@/lib/pricing";

export type LoadedRateCard = {
  card: RateCard;
  source: "database" | "file";
  persisted: boolean;
  warning?: string;
};

const FILE_CARD = fileCard as RateCard;

function cfg() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  return url && key ? { url, key } : null;
}

function headers(key: string): Record<string, string> {
  return { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
}

export async function loadRateCard(): Promise<LoadedRateCard> {
  const c = cfg();
  if (!c) {
    return { card: FILE_CARD, source: "file", persisted: false, warning: "Supabase is not configured; showing data/rate-card.json." };
  }
  try {
    const res = await fetch(`${c.url}/rest/v1/app_settings?key=eq.rate_card&select=value&limit=1`, {
      headers: headers(c.key),
      cache: "no-store",
    });
    if (res.ok) {
      const rows = (await res.json()) as { value?: unknown }[];
      const value = rows?.[0]?.value;
      if (value && typeof value === "object") {
        return { card: value as RateCard, source: "database", persisted: true };
      }
      return {
        card: FILE_CARD,
        source: "file",
        persisted: false,
        warning: "No rate card saved in the database yet; showing data/rate-card.json.",
      };
    }
    const body = (await res.json().catch(() => null)) as { code?: string } | null;
    const migration = res.status === 404 || body?.code === "PGRST205";
    return {
      card: FILE_CARD,
      source: "file",
      persisted: false,
      warning: migration
        ? "The app_settings table is not installed yet; showing data/rate-card.json."
        : `Could not load saved rates (${res.status}); showing data/rate-card.json.`,
    };
  } catch {
    return { card: FILE_CARD, source: "file", persisted: false, warning: "Could not reach the database; showing data/rate-card.json." };
  }
}

type Validation = { ok: true; card: RateCard } | { ok: false; error: string };

export function validateRateCard(input: unknown): Validation {
  if (!input || typeof input !== "object") return { ok: false, error: "Rate card must be an object." };
  const raw = input as Record<string, unknown>;
  const errors: string[] = [];

  const readNum = (v: unknown, label: string, min: number, max: number): number | null => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    if (!Number.isFinite(n) || n < min || n > max) {
      errors.push(`${label} must be a number between ${min} and ${max}.`);
      return null;
    }
    return Math.round(n * 100) / 100;
  };

  const defaultsRaw = (raw.defaults ?? {}) as Record<string, unknown>;
  const defaults = {
    wastagePct: readNum(defaultsRaw.wastagePct, "Wastage %", 0, 100),
    marginPct: readNum(defaultsRaw.marginPct, "Margin %", 0, 1000),
  };

  const known = new Set(products.map((p) => p.slug));
  const services: Record<string, ServiceRate> = {};
  const servicesRaw = (raw.services ?? {}) as Record<string, unknown>;
  for (const [slug, value] of Object.entries(servicesRaw)) {
    if (!known.has(slug)) {
      errors.push(`Unknown service: ${slug}.`);
      continue;
    }
    const s = (value ?? {}) as Record<string, unknown>;
    const finishingRaw = (s.finishing ?? {}) as Record<string, unknown>;
    const finishing: Record<string, number | null> = {};
    for (const [name, v] of Object.entries(finishingRaw)) {
      const key = name.trim();
      if (!key) {
        errors.push(`Finishing name missing for ${slug}.`);
        continue;
      }
      finishing[key] = readNum(v, `${slug} finishing "${key}"`, 0, 10_000_000);
    }
    services[slug] = {
      setup: readNum(s.setup, `${slug} setup`, 0, 10_000_000),
      perUnit: readNum(s.perUnit, `${slug} per piece`, 0, 10_000_000),
      perSqIn: readNum(s.perSqIn, `${slug} per sq in`, 0, 1_000_000),
      perGsm: readNum(s.perGsm, `${slug} per GSM`, 0, 1_000_000),
      baseGsm: readNum(s.baseGsm, `${slug} reference GSM`, 1, 5000),
      perColour: readNum(s.perColour, `${slug} per colour`, 0, 1_000_000),
      doubleSideMultiplier: readNum(s.doubleSideMultiplier, `${slug} double-side multiplier`, 1, 100),
      finishing,
    };
  }

  if (errors.length > 0) return { ok: false, error: errors.slice(0, 10).join(" ") };

  return {
    ok: true,
    card: {
      currency: "INR",
      confirmed: raw.confirmed === true,
      updated: typeof raw.updated === "string" ? raw.updated : null,
      defaults,
      services,
    },
  };
}

export type SaveResult = { ok: boolean; error?: string; migrationRequired?: boolean };

export async function saveRateCard(card: RateCard): Promise<SaveResult> {
  const c = cfg();
  if (!c) return { ok: false, error: "Supabase is not configured." };
  try {
    const res = await fetch(`${c.url}/rest/v1/app_settings?on_conflict=key`, {
      method: "POST",
      headers: {
        ...headers(c.key),
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify([{ key: "rate_card", value: card, updated_at: new Date().toISOString() }]),
    });
    if (res.ok) return { ok: true };
    const body = (await res.json().catch(() => null)) as { code?: string } | null;
    const migration = res.status === 404 || body?.code === "PGRST205";
    return {
      ok: false,
      migrationRequired: migration,
      error: migration
        ? "The app_settings table is not installed yet. Apply supabase/migrations/20261223000000_platform_ops.sql with owner approval."
        : `Could not save the rate card (${res.status}).`,
    };
  } catch {
    return { ok: false, error: "Could not reach the database." };
  }
}
