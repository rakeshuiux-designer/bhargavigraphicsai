/**
 * Shared enquiry pipeline for Bhargavi Graphics.
 *
 * Used by:
 *  - app/api/quote/route.ts (website quote form)
 *  - lib/mcp.ts (MCP `submit_enquiry` tool for ChatGPT/other AI clients)
 *
 * Security notes:
 *  - The Supabase service-role key is read only on the server and never returned.
 *  - All fields are length-limited and validated before use.
 *  - The honeypot field `website` silently accepts bots without storing anything.
 */

export type EnquirySuccess = { ok: true; lead_quality: string };
export type EnquiryFailure = { ok: false; error: string; status: number };
export type EnquiryResult = EnquirySuccess | EnquiryFailure;

const MAX_FIELD = 2000;
const MAX_PRODUCTS = 20;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "ai", "cdr"];

function fail(error: string, status = 400): EnquiryFailure {
  return { ok: false, error, status };
}

/** Accept common Indian formats (+91 94412 30700, 094412 30700, 9441230700) as 10 digits. */
export function normalizeMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

function normalizeChannel(raw: string): string {
  const value = raw.toLowerCase().trim();
  if (!value) return "direct";
  return /^[a-z0-9_-]{1,32}$/.test(value) ? value : "direct";
}

export async function processEnquiry(fd: FormData): Promise<EnquiryResult> {
  const g = (k: string) => String(fd.get(k) || "").trim().slice(0, MAX_FIELD);

  // Honeypot: silently accept bots, store nothing.
  if (g("website")) return { ok: true, lead_quality: "spam" };

  const products = fd
    .getAll("products")
    .map((v) => String(v).trim().slice(0, 200))
    .filter(Boolean)
    .slice(0, MAX_PRODUCTS);

  const name = g("name");
  const mobile = normalizeMobile(g("mobile"));
  const email = g("email").toLowerCase();
  const quantity = g("quantity");
  const location = g("location");

  if (
    !name ||
    !/^[6-9]\d{9}$/.test(mobile) ||
    !/^\S+@\S+\.\S+$/.test(email) ||
    !quantity ||
    !location ||
    !products.length
  ) {
    return fail("Please complete all required fields with valid details.");
  }

  const SU = process.env.SUPABASE_URL;
  const SK = process.env.SUPABASE_SERVICE_KEY;
  if (!SU || !SK) {
    return fail("Server is not configured yet.", 500);
  }

  // --- Attribution ---
  const utmSource = g("utm_source").slice(0, 200);
  const utmMedium = g("utm_medium").slice(0, 200);
  const utmCampaign = g("utm_campaign").slice(0, 200);
  const utmTerm = g("utm_term").slice(0, 200);
  const utmContent = g("utm_content").slice(0, 200);
  const referrer = g("referrer").slice(0, 500);
  const landingPage = g("landing_page").slice(0, 500);
  const channel = normalizeChannel(g("channel"));

  // --- Lead quality scoring (prioritises bulk-printing enquiries) ---
  const file = fd.get("file");
  let score = 0;
  const qty = parseInt(quantity.replace(/\D/g, "") || "0", 10);
  if (qty >= 1000) score += 30;
  else if (qty >= 500) score += 15;
  if (file instanceof File && file.size > 0) score += 20;
  if (g("size")) score += 10;
  if (g("material")) score += 10;
  if (g("company")) score += 10;
  if (products.some((p) => /packaging|cardboard|corrugated|carton|flute|flex|banner|hoarding/i.test(p))) score += 15;
  if (utmSource) score += 5;
  const leadQuality = score >= 70 ? "high" : score >= 40 ? "medium" : "low";

  // --- Optional file upload to Supabase Storage (private bucket `quotes`) ---
  let filePath = "";
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_FILE_BYTES) return fail("File too large (max 5 MB).");
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) return fail("Unsupported file type.");
    const path = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const upload = await fetch(`${SU}/storage/v1/object/quotes/${path}`, {
      method: "POST",
      headers: {
        apikey: SK,
        Authorization: `Bearer ${SK}`,
        "Content-Type": file.type || "application/octet-stream",
      },
      body: Buffer.from(await file.arrayBuffer()),
    });
    if (!upload.ok) return fail("File upload failed.", 500);
    filePath = path;
  }

  const row = {
    name: name.slice(0, 120),
    company: g("company").slice(0, 200),
    mobile,
    whatsapp: g("whatsapp").slice(0, 20),
    email: email.slice(0, 200),
    products: products.join(", "),
    quantity: quantity.slice(0, 100),
    size: g("size").slice(0, 200),
    material: g("material").slice(0, 200),
    colour: g("colour").slice(0, 200),
    finishing: g("finishing").slice(0, 200),
    location: location.slice(0, 200),
    notes: g("notes"),
    file_path: filePath,
    status: "new",
    utm_source: utmSource || null,
    utm_medium: utmMedium || null,
    utm_campaign: utmCampaign || null,
    utm_term: utmTerm || null,
    utm_content: utmContent || null,
    referrer: referrer || null,
    landing_page: landingPage || null,
    channel,
    lead_quality: leadQuality,
    conversion_status: "new",
  };

  const db = await fetch(`${SU}/rest/v1/enquiries`, {
    method: "POST",
    headers: {
      apikey: SK,
      Authorization: `Bearer ${SK}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(row),
  });
  if (!db.ok) return fail("Could not save your enquiry. Please try WhatsApp.", 500);

  // --- Optional email notification (never blocks the customer) ---
  if (process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL) {
    const esc = (s: string) =>
      s.replace(/[<&>]/g, (c) => ({ "<": "&lt;", "&": "&amp;", ">": "&gt;" }[c]!));
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Website <onboarding@resend.dev>",
        to: process.env.NOTIFY_EMAIL,
        reply_to: row.email,
        subject: `New quote request: ${row.products} (${leadQuality} lead)`,
        html: Object.entries(row)
          .map(([k, v]) => `<p><b>${esc(k)}:</b> ${esc(String(v))}</p>`)
          .join(""),
      }),
    }).catch(() => {});
  }

  return { ok: true, lead_quality: leadQuality };
}
