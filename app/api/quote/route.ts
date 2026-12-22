import { NextResponse } from "next/server";
import { processEnquiry } from "@/lib/enquiry";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!rateLimit("quote:" + ip, 8, 10 * 60_000)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later or message us on WhatsApp." },
      { status: 429 },
    );
  }

  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form submission." }, { status: 400 });
  }

  const result = await processEnquiry(fd);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    ok: true,
    lead_quality: result.lead_quality,
    notifications: result.notifications || { email: "not_configured", whatsapp: "not_configured" },
  });
}
