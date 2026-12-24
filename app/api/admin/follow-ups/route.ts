import { NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/admin-auth";
import { deleteOps, insertOps, listOps, updateOps } from "@/lib/ops";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(r: { ok: false; error: string; migrationRequired?: boolean }) {
  return NextResponse.json({ error: r.error, migrationRequired: r.migrationRequired ?? false }, { status: r.migrationRequired ? 503 : 502 });
}

export async function GET(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const r = await listOps<unknown[]>("follow_ups", "order=due_at.asc&limit=200");
  if (!r.ok) return fail(r);
  const today = new Date().toISOString().slice(0, 10);
  const rows = (r.data as { due_at?: string; done?: boolean }[]).map((f) => ({
    ...f,
    overdue: !f.done && (f.due_at || "") < today,
  }));
  return NextResponse.json({ followUps: rows });
}

export async function POST(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const enquiryId = Number(body.enquiry_id);
  if (!Number.isInteger(enquiryId) || enquiryId <= 0) return NextResponse.json({ error: "A valid enquiry_id is required." }, { status: 400 });
  const dueAt = typeof body.due_at === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.due_at) ? body.due_at : "";
  if (!dueAt) return NextResponse.json({ error: "A due date (YYYY-MM-DD) is required." }, { status: 400 });

  const r = await insertOps<unknown[]>("follow_ups", {
    enquiry_id: enquiryId,
    due_at: dueAt,
    channel: typeof body.channel === "string" ? body.channel.slice(0, 40) : "whatsapp",
    note: typeof body.note === "string" ? body.note.slice(0, 2000) : null,
    done: false,
  });
  if (!r.ok) return fail(r);
  return NextResponse.json({ ok: true, followUp: Array.isArray(r.data) ? r.data[0] : null });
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
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "A valid follow-up id is required." }, { status: 400 });
  const done = Boolean(body.done);
  const r = await updateOps<unknown[]>("follow_ups", id, { done, done_at: done ? new Date().toISOString() : null });
  if (!r.ok) return fail(r);
  return NextResponse.json({ ok: true, followUp: Array.isArray(r.data) ? r.data[0] : null });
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
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "A valid follow-up id is required." }, { status: 400 });
  const r = await deleteOps("follow_ups", id);
  if (!r.ok) return fail(r);
  return NextResponse.json({ ok: true });
}
