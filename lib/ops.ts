/**
 * Platform operations data access (quotations, orders, production, artwork,
 * follow-ups, settings).
 *
 * These tables do not exist in the live database yet: the additive migration
 * supabase/migrations/20261223000000_platform_ops.sql is prepared but not
 * applied. Until it is applied, every helper returns a graceful
 * "migration required" result instead of throwing, so the admin UI can show
 * the exact state without breaking.
 */

export const OPS_TABLES = [
  "quotations",
  "orders",
  "production_events",
  "artwork_approvals",
  "follow_ups",
  "app_settings",
] as const;

export type OpsTable = (typeof OPS_TABLES)[number];

export type OpsResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; migrationRequired?: boolean };

const MIGRATION_FILE = "supabase/migrations/20261223000000_platform_ops.sql";

function base(): { url: string; key: string } | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  return url && key ? { url, key } : null;
}

async function request<T>(path: string, init?: RequestInit): Promise<OpsResult<T>> {
  const cfg = base();
  if (!cfg) return { ok: false, error: "Supabase is not configured." };
  try {
    const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });
    if (res.status === 404 || res.status === 400) {
      const body = (await res.json().catch(() => null)) as { code?: string } | null;
      if (body?.code === "PGRST205" || body?.code === "42P01" || res.status === 404) {
        return {
          ok: false,
          error: `The operations tables are not installed yet. Apply ${MIGRATION_FILE} with owner approval.`,
          migrationRequired: true,
        };
      }
    }
    if (!res.ok) return { ok: false, error: `Database request failed (${res.status}).` };
    const data = (await res.json().catch(() => null)) as T;
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Could not reach the database." };
  }
}

export function listOps<T>(table: OpsTable, query = "order=created_at.desc&limit=100"): Promise<OpsResult<T>> {
  return request<T>(`${table}?${query}`);
}

export function insertOps<T>(table: OpsTable, row: Record<string, unknown>): Promise<OpsResult<T>> {
  return request<T>(table, {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(row),
  });
}

export function updateOps<T>(table: OpsTable, id: number, patch: Record<string, unknown>): Promise<OpsResult<T>> {
  return request<T>(`${table}?id=eq.${id}`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(patch),
  });
}

export function deleteOps<T>(table: OpsTable, id: number): Promise<OpsResult<T>> {
  return request<T>(`${table}?id=eq.${id}`, {
    method: "DELETE",
    headers: { Prefer: "return=representation" },
  });
}
