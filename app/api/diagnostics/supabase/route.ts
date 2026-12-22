import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Temporary, preview-only connectivity check. Requires a one-time secret query
 * token, never returns credentials or customer records, and cleans up test data.
 */
export async function GET(req: Request) {
  if (process.env.VERCEL_ENV !== "preview") {
    return new NextResponse("Not found", { status: 404 });
  }

  const expected = process.env.BG_DIAGNOSTIC_TOKEN || "";
  const supplied = new URL(req.url).searchParams.get("token") || "";
  if (!expected || !safeEqual(expected, supplied)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_KEY;
  if (!supabaseUrl || !secret) {
    return NextResponse.json({ ok: false, error: "Server configuration missing." }, { status: 503 });
  }

  const headers = {
    apikey: secret,
    Authorization: `Bearer ${secret}`,
    "Content-Type": "application/json",
  };
  const marker = `bg-preview-diagnostic-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const result: {
    databaseInsert?: { ok: boolean; status: number };
    databaseCleanup?: { ok: boolean; status: number };
    storageUpload?: { ok: boolean; status: number };
    storageCleanup?: { ok: boolean; status: number };
  } = {};

  try {
    const insert = await fetch(`${supabaseUrl}/rest/v1/enquiries?select=id`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=representation" },
      body: JSON.stringify({
        name: "Bhargavi Graphics automated connectivity test",
        company: "Internal preview check",
        mobile: "9999999999",
        email: "preview-diagnostic@example.invalid",
        products: "Automated connectivity check",
        quantity: "1",
        location: "Vercel Preview",
        notes: marker,
        channel: "diagnostic",
        lead_quality: "low",
        conversion_status: "new",
        status: "new",
      }),
      cache: "no-store",
    });
    result.databaseInsert = { ok: insert.ok, status: insert.status };

    if (insert.ok) {
      const rows = (await insert.json().catch(() => [])) as Array<{ id?: number }>;
      const id = rows[0]?.id;
      if (typeof id === "number") {
        const cleanup = await fetch(`${supabaseUrl}/rest/v1/enquiries?id=eq.${id}`, {
          method: "DELETE",
          headers,
          cache: "no-store",
        });
        result.databaseCleanup = { ok: cleanup.ok, status: cleanup.status };
      } else {
        result.databaseCleanup = { ok: false, status: 0 };
      }
    }
  } catch {
    result.databaseInsert = { ok: false, status: 0 };
  }

  const objectPath = `diagnostics/${marker}.txt`;
  try {
    const upload = await fetch(`${supabaseUrl}/storage/v1/object/quotes/${objectPath}`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "text/plain", "x-upsert": "false" },
      body: "Temporary Bhargavi Graphics Preview connectivity test.",
      cache: "no-store",
    });
    result.storageUpload = { ok: upload.ok, status: upload.status };

    if (upload.ok) {
      const cleanup = await fetch(`${supabaseUrl}/storage/v1/object/quotes`, {
        method: "DELETE",
        headers,
        body: JSON.stringify({ prefixes: [objectPath] }),
        cache: "no-store",
      });
      result.storageCleanup = { ok: cleanup.ok, status: cleanup.status };
    }
  } catch {
    result.storageUpload = { ok: false, status: 0 };
  }

  const checks = [
    result.databaseInsert?.ok && result.databaseCleanup?.ok,
    result.storageUpload?.ok && result.storageCleanup?.ok,
  ];
  return NextResponse.json(
    { ok: checks.every(Boolean), checks: result },
    { status: checks.every(Boolean) ? 200 : 502, headers: { "Cache-Control": "no-store" } },
  );
}
