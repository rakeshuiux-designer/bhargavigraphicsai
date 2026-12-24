import { NextResponse } from "next/server";
import { processEnquiry } from "@/lib/enquiry";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "@/lib/upload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Upload cap (4 MB) plus room for multipart form fields.
const MAX_REQUEST_BYTES = MAX_UPLOAD_BYTES + 256 * 1024;

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!rateLimit(`quote:${ip}`, 8, 10 * 60_000)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later or message us on WhatsApp." },
      { status: 429 },
    );
  }

  const declaredLength = Number(req.headers.get("content-length") || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BYTES) {
    return NextResponse.json(
      { error: `Your enquiry is too large. Please upload a file of ${MAX_UPLOAD_LABEL} or less.` },
      { status: 413 },
    );
  }

  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid form submission. If you attached a file, please upload a file of 4 MB or less and try again." },
      { status: 400 },
    );
  }

  const result = await processEnquiry(fd);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, lead_quality: result.lead_quality });
}
