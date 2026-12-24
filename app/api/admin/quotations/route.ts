import { NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/admin-auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { deleteOps, insertOps, listOps, updateOps } from "@/lib/ops";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = ["draft", "sent", "accepted", "rejected", "expired"];

function quoteNumber(): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = Math.random().toString(16).slice(2, 6).toUpperCase();
  return `BG-${stamp}-${suffix}`;
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

export async function GET(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const r = await listOps<unknown[]>("quotations", "order=created_at.desc&limit=200");
  if (!r.ok) return NextResponse.json({ error: r.error, migrationRequired: r.migrationRequired ?? false }, { status: r.migrationRequired ? 503 : 502 });
  return NextResponse.json({ quotations: r.data });
}

export async function POST(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!rateLimit(`admin-quotes:${clientIp(req)}`, 60, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const enquiryId = body.enquiry_id === undefined || body.enquiry_id === null ? null : Number(body.enquiry_id);
  if (enquiryId !== null && (!Number.isInteger(enquiryId) || enquiryId <= 0)) {
    return NextResponse.json({ error: "Invalid enquiry id." }, { status: 400 });
  }

  const row = {
    enquiry_id: enquiryId,
    quote_number: quoteNumber(),
    status: "draft",
    currency: "INR",
    subtotal: num(body.subtotal),
    margin_pct: num(body.margin_pct),
    total: num(body.total),
    valid_until: typeof body.valid_until === "string" ? body.valid_until : null,
    specification: typeof body.specification === "object" && body.specification ? body.specification : {},
    notes: typeof body.notes === "string" ? body.notes.slice(0, 4000) : null,
  };

  const r = await insertOps<unknown[]>("quotations", row);
  if (!r.ok) return NextResponse.json({ error: r.error, migrationRequired: r.migrationRequired ?? false }, { status: r.migrationRequired ? 503 : 502 });
  return NextResponse.json({ ok: true, quotation: Array.isArray(r.data) ? r.data[0] : null });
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
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "A valid quotation id is required." }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (body.status !== undefined) {
    const status = String(body.status);
    if (!STATUSES.includes(status)) return NextResponse.json({ error: "Invalid quotation status." }, { status: 400 });
    patch.status = status;
  }
  if (body.total !== undefined) {
    const total = num(body.total);
    if (total === null) return NextResponse.json({ error: "Total must be a positive number." }, { status: 400 });
    patch.total = total;
  }
  if (body.subtotal !== undefined) {
    const subtotal = num(body.subtotal);
    if (subtotal === null) return NextResponse.json({ error: "Subtotal must be a positive number." }, { status: 400 });
    patch.subtotal = subtotal;
  }
  if (body.valid_until !== undefined) {
    const valid = String(body.valid_until || "");
    if (valid && !/^\d{4}-\d{2}-\d{2}$/.test(valid)) return NextResponse.json({ error: "Validity date must be YYYY-MM-DD." }, { status: 400 });
    patch.valid_until = valid || null;
  }
  if (body.notes !== undefined) patch.notes = String(body.notes).slice(0, 4000);

  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "Nothing to update." }, { status: 400 });

  const r = await updateOps<unknown[]>("quotations", id, patch);
  if (!r.ok) return NextResponse.json({ error: r.error, migrationRequired: r.migrationRequired ?? false }, { status: r.migrationRequired ? 503 : 502 });
  return NextResponse.json({ ok: true, quotation: Array.isArray(r.data) ? r.data[0] : null });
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
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "A valid quotation id is required." }, { status: 400 });
  const r = await deleteOps("quotations", id);
  if (!r.ok) return NextResponse.json({ error: r.error, migrationRequired: r.migrationRequired ?? false }, { status: r.migrationRequired ? 503 : 502 });
  return NextResponse.json({ ok: true });
}
