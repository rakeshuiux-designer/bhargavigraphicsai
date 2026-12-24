import { NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/admin-auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { deleteOps, insertOps, listOps, updateOps } from "@/lib/ops";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = ["confirmed", "artwork_pending", "artwork_approved", "in_production", "ready", "dispatched", "delivered", "cancelled"];

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

function fail(r: { ok: false; error: string; migrationRequired?: boolean }) {
  return NextResponse.json({ error: r.error, migrationRequired: r.migrationRequired ?? false }, { status: r.migrationRequired ? 503 : 502 });
}

export async function GET(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const r = await listOps<unknown[]>("orders", "order=created_at.desc&limit=200");
  if (!r.ok) return fail(r);
  return NextResponse.json({ orders: r.data });
}

export async function POST(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!rateLimit(`admin-orders:${clientIp(req)}`, 60, 60_000)) return NextResponse.json({ error: "Too many requests." }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const quotationId = body.quotation_id ? Number(body.quotation_id) : null;
  let quotation: Record<string, unknown> | null = null;
  if (quotationId !== null) {
    if (!Number.isInteger(quotationId) || quotationId <= 0) return NextResponse.json({ error: "Invalid quotation id." }, { status: 400 });
    const q = await listOps<Record<string, unknown>[]>("quotations", `id=eq.${quotationId}&select=*&limit=1`);
    if (!q.ok) return fail(q);
    quotation = q.data?.[0] ?? null;
    if (!quotation) return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
  }

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const row = {
    quotation_id: quotationId,
    enquiry_id: quotation?.enquiry_id ?? (body.enquiry_id ? Number(body.enquiry_id) : null),
    order_number: `ORD-${stamp}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`,
    status: "confirmed",
    advance_amount: num(body.advance_amount),
    balance_amount: num(body.balance_amount),
    total_amount: num(body.total_amount) ?? (quotation?.total as number | undefined) ?? null,
    delivery_mode: "rtc_cargo",
    tracking_ref: null,
    expected_dispatch: null,
    notes: typeof body.notes === "string" ? body.notes.slice(0, 2000) : null,
  };

  const r = await insertOps<unknown[]>("orders", row);
  if (!r.ok) return fail(r);
  return NextResponse.json({ ok: true, order: Array.isArray(r.data) ? r.data[0] : null });
}

export async function PATCH(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "A valid order id is required." }, { status: 400 });

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status !== undefined) {
    const status = String(body.status);
    if (!STATUSES.includes(status)) return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
    patch.status = status;
  }
  if (body.tracking_ref !== undefined) patch.tracking_ref = String(body.tracking_ref).slice(0, 200) || null;
  if (body.expected_dispatch !== undefined) patch.expected_dispatch = String(body.expected_dispatch).slice(0, 10) || null;
  if (Object.keys(patch).length === 1) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  const r = await updateOps<unknown[]>("orders", id, patch);
  if (!r.ok) return fail(r);
  return NextResponse.json({ ok: true, order: Array.isArray(r.data) ? r.data[0] : null });
}

export async function DELETE(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "A valid order id is required." }, { status: 400 });
  const r = await deleteOps("orders", id);
  if (!r.ok) return fail(r);
  return NextResponse.json({ ok: true });
}
