import { NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/admin-auth";
import { insertOps, listOps } from "@/lib/ops";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(r: { ok: false; error: string; migrationRequired?: boolean }) {
  return NextResponse.json({ error: r.error, migrationRequired: r.migrationRequired ?? false }, { status: r.migrationRequired ? 503 : 502 });
}

export async function GET(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const orderId = Number(new URL(req.url).searchParams.get("order_id"));
  if (!Number.isInteger(orderId) || orderId <= 0) return NextResponse.json({ error: "A valid order_id query parameter is required." }, { status: 400 });
  const r = await listOps<unknown[]>("production_events", `order_id=eq.${orderId}&order=created_at.desc&limit=200`);
  if (!r.ok) return fail(r);
  return NextResponse.json({ events: r.data });
}

export async function POST(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const orderId = Number(body.order_id);
  if (!Number.isInteger(orderId) || orderId <= 0) return NextResponse.json({ error: "A valid order_id is required." }, { status: 400 });
  const stage = typeof body.stage === "string" ? body.stage.trim().slice(0, 100) : "";
  if (!stage) return NextResponse.json({ error: "A production stage is required." }, { status: 400 });

  const r = await insertOps<unknown[]>("production_events", {
    order_id: orderId,
    stage,
    note: typeof body.note === "string" ? body.note.slice(0, 2000) : null,
    created_by: "admin",
  });
  if (!r.ok) return fail(r);
  return NextResponse.json({ ok: true, event: Array.isArray(r.data) ? r.data[0] : null });
}
