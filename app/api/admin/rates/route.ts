import { NextResponse } from "next/server";
import { isAuthorizedAdmin } from "@/lib/admin-auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { loadRateCard, saveRateCard, validateRateCard } from "@/lib/rate-card";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  return NextResponse.json(await loadRateCard());
}

export async function PUT(req: Request) {
  if (!isAuthorizedAdmin(req)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  if (!rateLimit(`admin-rates:${clientIp(req)}`, 30, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const valid = validateRateCard(body);
  if (!valid.ok) return NextResponse.json({ error: valid.error }, { status: 400 });

  const saved = await saveRateCard(valid.card);
  if (!saved.ok) {
    return NextResponse.json(
      { error: saved.error, migrationRequired: saved.migrationRequired ?? false },
      { status: saved.migrationRequired ? 503 : 502 },
    );
  }
  return NextResponse.json({ ok: true, card: valid.card });
}
