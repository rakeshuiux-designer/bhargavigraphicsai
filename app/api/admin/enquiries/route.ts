import { NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/admin-auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = ["new", "contacted", "quoted", "converted", "lost"];
const ALLOWED_STAGES = [
  "new",
  "artwork_pending",
  "artwork_approved",
  "in_production",
  "ready",
  "dispatched",
  "delivered",
  "cancelled",
];

export async function PATCH(req: Request) {
  if (!isAuthorizedAdmin(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!rateLimit(`admin:${clientIp(req)}`, 120, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const SU = process.env.SUPABASE_URL;
  const SK = process.env.SUPABASE_SERVICE_KEY;
  if (!SU || !SK) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "A valid enquiry id is required." }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};

  if (body.conversion_status !== undefined) {
    const status = String(body.conversion_status);
    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid conversion status." }, { status: 400 });
    }
    patch.conversion_status = status;
  }

  if (body.status !== undefined) {
    const stage = String(body.status);
    if (!ALLOWED_STAGES.includes(stage)) {
      return NextResponse.json({ error: "Invalid production stage." }, { status: 400 });
    }
    patch.status = stage;
  }

  if (body.revenue_value !== undefined) {
    if (body.revenue_value === null || body.revenue_value === "") {
      patch.revenue_value = null;
    } else {
      const value = Number(body.revenue_value);
      if (!Number.isFinite(value) || value < 0 || value > 1_000_000_000) {
        return NextResponse.json({ error: "Revenue must be a positive number." }, { status: 400 });
      }
      patch.revenue_value = Math.round(value * 100) / 100;
    }
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const res = await fetch(`${SU}/rest/v1/enquiries?id=eq.${id}`, {
    method: "PATCH",
    headers: {
      apikey: SK,
      Authorization: `Bearer ${SK}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(patch),
  });

  if (!res.ok) {
    return NextResponse.json({ error: "Could not update the enquiry." }, { status: 502 });
  }

  const data = (await res.json().catch(() => [])) as unknown;
  return NextResponse.json({ ok: true, enquiry: Array.isArray(data) ? data[0] ?? null : null });
}

export async function DELETE(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!rateLimit(`admin:${clientIp(req)}`, 120, 60_000)) return NextResponse.json({ error: "Too many requests." }, { status: 429 });

  const SU = process.env.SUPABASE_URL;
  const SK = process.env.SUPABASE_SERVICE_KEY;
  if (!SU || !SK) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "A valid enquiry id is required." }, { status: 400 });

  const res = await fetch(`${SU}/rest/v1/enquiries?id=eq.${id}`, {
    method: "DELETE",
    headers: { apikey: SK, Authorization: `Bearer ${SK}`, Prefer: "return=minimal" },
  });
  if (!res.ok) return NextResponse.json({ error: "Could not delete the enquiry." }, { status: 502 });
  return NextResponse.json({ ok: true });
}
