import { NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/admin-auth";
import { deleteOps, insertOps, listOps, updateOps } from "@/lib/ops";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUSES = ["pending", "approved", "rejected"];

function fail(r: { ok: false; error: string; migrationRequired?: boolean }) {
  return NextResponse.json({ error: r.error, migrationRequired: r.migrationRequired ?? false }, { status: r.migrationRequired ? 503 : 502 });
}

export async function GET(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const orderId = Number(new URL(req.url).searchParams.get("order_id"));
  if (!Number.isInteger(orderId) || orderId <= 0) return NextResponse.json({ error: "A valid order_id query parameter is required." }, { status: 400 });
  const r = await listOps<unknown[]>("artwork_approvals", `order_id=eq.${orderId}&order=created_at.desc&limit=100`);
  if (!r.ok) return fail(r);
  return NextResponse.json({ approvals: r.data });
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
  const version = Number(body.version ?? 1);
  if (!Number.isInteger(version) || version < 1) return NextResponse.json({ error: "Version must be a positive integer." }, { status: 400 });

  const r = await insertOps<unknown[]>("artwork_approvals", {
    order_id: orderId,
    file_path: typeof body.file_path === "string" ? body.file_path.slice(0, 500) : null,
    version,
    status: "pending",
  });
  if (!r.ok) return fail(r);
  return NextResponse.json({ ok: true, approval: Array.isArray(r.data) ? r.data[0] : null });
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
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "A valid approval id is required." }, { status: 400 });
  const status = String(body.status ?? "");
  if (!STATUSES.includes(status)) return NextResponse.json({ error: "Invalid approval status." }, { status: 400 });

  const patch: Record<string, unknown> = {
    status,
    feedback: typeof body.feedback === "string" ? body.feedback.slice(0, 2000) : null,
    approved_at: status === "approved" ? new Date().toISOString() : null,
  };

  const r = await updateOps<unknown[]>("artwork_approvals", id, patch);
  if (!r.ok) return fail(r);
  return NextResponse.json({ ok: true, approval: Array.isArray(r.data) ? r.data[0] : null });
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
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "A valid approval id is required." }, { status: 400 });
  const r = await deleteOps("artwork_approvals", id);
  if (!r.ok) return fail(r);
  return NextResponse.json({ ok: true });
}
