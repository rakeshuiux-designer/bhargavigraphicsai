import nodemailer from "nodemailer";
/**
 * Shared enquiry pipeline for Bhargavi Graphics.
 *
 * Saves every valid enquiry in Supabase, then sends owner alerts by email
 * (Resend) and WhatsApp (Meta Cloud API). Notification failures never delete
 * or roll back a saved lead; their statuses are returned to the quote form.
 */

export type EnquirySuccess = {
  ok: true;
  lead_quality: string;
  notifications?: { email: "sent" | "not_configured" | "failed"; whatsapp: "sent" | "not_configured" | "failed" };
};
export type EnquiryFailure = { ok: false; error: string; status: number };
export type EnquiryResult = EnquirySuccess | EnquiryFailure;

type QuoteRow = {
  name: string;
  company: string;
  mobile: string;
  whatsapp: string;
  email: string;
  products: string;
  quantity: string;
  size: string;
  material: string;
  colour: string;
  finishing: string;
  location: string;
  notes: string;
  file_path: string;
  status: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
  referrer: string | null;
  landing_page: string | null;
  channel: string;
  lead_quality: string;
  conversion_status: string;
};

const MAX_FIELD = 2000;
const MAX_PRODUCTS = 20;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "ai", "cdr"];
const OWNER_EMAIL = "bhargavi.designprint@gmail.com";
const OWNER_WHATSAPP = "919441230700";

type DeliveryStatus = "sent" | "not_configured" | "failed";

function fail(error: string, status = 400): EnquiryFailure {
  return { ok: false, error, status };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c] || c);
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

async function sendOwnerEmail(row: QuoteRow): Promise<DeliveryStatus> {
  // Gmail SMTP keeps delivery inside the owner's existing mailbox; no paid
  // transactional-email provider is required. The password is stored only
  // as a Sensitive Vercel environment variable and never exposed to the client.
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT || "465");
  const smtpSecure = process.env.SMTP_SECURE
    ? process.env.SMTP_SECURE.toLowerCase() === "true"
    : smtpPort === 465;
  const to = process.env.NOTIFY_EMAIL || OWNER_EMAIL;
  const from = process.env.SMTP_FROM_EMAIL || smtpUser;

  if (!smtpUser || !smtpPass || !from) return "not_configured";
  if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) return "failed";

  const fields: Array<[string, string]> = [
    ["Customer", row.name],
    ["Company", row.company || "Not provided"],
    ["Mobile", row.mobile],
    ["WhatsApp", row.whatsapp || "Same as mobile / not provided"],
    ["Email", row.email],
    ["Product(s)", row.products],
    ["Quantity", row.quantity],
    ["Size", row.size || "Not provided"],
    ["Material", row.material || "Not provided"],
    ["Colour", row.colour || "Not provided"],
    ["Finishing", row.finishing || "Not provided"],
    ["Delivery location", row.location],
    ["Notes", row.notes || "Not provided"],
    ["Reference file", row.file_path ? "Uploaded to private quote storage (path: " + row.file_path + ")" : "No file attached"],
    ["Lead quality", row.lead_quality],
    ["Source", row.channel],
  ];

  const htmlRows = fields.map(([label, value]) =>
    "<tr><th style=\"text-align:left;padding:8px;border:1px solid #ddd\">" +
    escapeHtml(label) +
    "</th><td style=\"padding:8px;border:1px solid #ddd\">" +
    escapeHtml(value) +
    "</td></tr>"
  ).join("");
  const textBody = fields.map(([label, value]) => label + ": " + value).join("\n");

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure,
    auth: { user: smtpUser, pass: smtpPass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  try {
    const result = await transporter.sendMail({
      from,
      to,
      replyTo: row.email,
      subject: "New Bhargavi Graphics quote request: " + row.products,
      text: "New quote request for Bhargavi Graphics\n\n" + textBody,
      html: "<h2>New quote request</h2><table style=\"border-collapse:collapse\">" + htmlRows + "</table>",
    });
    return result.accepted.length > 0 ? "sent" : "failed";
  } catch (error) {
    // Do not log credentials, full message content, or SMTP server responses.
    console.error("[quote-notification] Gmail SMTP delivery failed:", error instanceof Error ? error.name : "unknown");
    return "failed";
  } finally {
    transporter.close();
  }
}

async function sendOwnerWhatsApp(row: QuoteRow): Promise<DeliveryStatus> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const to = (process.env.WHATSAPP_NOTIFY_TO || OWNER_WHATSAPP).replace(/\D/g, "");
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME || "new_quote_alert";
  const language = process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en_US";
  const apiVersion = process.env.WHATSAPP_API_VERSION || "v27.0";
  if (!token || !phoneNumberId) return "not_configured";

  const parameters = [
    row.name,
    row.company || "Not provided",
    row.mobile,
    row.email,
    row.products,
    row.quantity,
    row.location,
    row.notes || "Not provided",
  ].map((value) => ({ type: "text", text: String(value).slice(0, 500) }));

  try {
    const response = await fetch(
      "https://graph.facebook.com/" + apiVersion + "/" + phoneNumberId + "/messages",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to,
          type: "template",
          template: {
            name: templateName,
            language: { code: language },
            components: [{ type: "body", parameters }],
          },
        }),
        cache: "no-store",
      },
    );
    if (!response.ok) {
      console.error("[quote-notification] WhatsApp provider returned HTTP", response.status);
      return "failed";
    }
    return "sent";
  } catch {
    console.error("[quote-notification] WhatsApp delivery request failed.");
    return "failed";
  }
}

export async function processEnquiry(fd: FormData): Promise<EnquiryResult> {
  const g = (k: string) => String(fd.get(k) || "").trim().slice(0, MAX_FIELD);

  // Honeypot: silently accept bots without storing or notifying.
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

  const utmSource = g("utm_source").slice(0, 200);
  const utmMedium = g("utm_medium").slice(0, 200);
  const utmCampaign = g("utm_campaign").slice(0, 200);
  const utmTerm = g("utm_term").slice(0, 200);
  const utmContent = g("utm_content").slice(0, 200);
  const referrer = g("referrer").slice(0, 500);
  const landingPage = g("landing_page").slice(0, 500);
  const channel = normalizeChannel(g("channel"));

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

  let filePath = "";
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_FILE_BYTES) return fail("File too large (max 5 MB).");
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) return fail("Unsupported file type.");
    const path = Date.now() + "-" + crypto.randomUUID() + "." + ext;
    const upload = await fetch(SU + "/storage/v1/object/quotes/" + path, {
      method: "POST",
      headers: {
        apikey: SK,
        Authorization: "Bearer " + SK,
        "Content-Type": file.type || "application/octet-stream",
      },
      body: Buffer.from(await file.arrayBuffer()),
    });
    if (!upload.ok) return fail("File upload failed.", 500);
    filePath = path;
  }

  const row: QuoteRow = {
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

  const db = await fetch(SU + "/rest/v1/enquiries", {
    method: "POST",
    headers: {
      apikey: SK,
      Authorization: "Bearer " + SK,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(row),
  });
  if (!db.ok) return fail("Could not save your enquiry. Please try WhatsApp.", 500);

  // Save first, then independently alert the owner via both channels.
  const [emailStatus, whatsappStatus] = await Promise.all([
    sendOwnerEmail(row),
    sendOwnerWhatsApp(row),
  ]);

  return {
    ok: true,
    lead_quality: leadQuality,
    notifications: { email: emailStatus, whatsapp: whatsappStatus },
  };
}
