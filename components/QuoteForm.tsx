"use client";

import { useState } from "react";
import Link from "next/link";
import { products, categories, productsByCategory } from "@/lib/products";
import { SITE, STATEMENTS, waLink } from "@/lib/config";
import { channelFromAttribution, type Attribution } from "@/lib/attribution";

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_FILE_LABEL = "4 MB";
const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "ai", "cdr"];

/** Resolve attribution on the client: merge server-passed UTM params with document.referrer. */
function resolveAttribution(prop?: Attribution): Required<Pick<Attribution, "landing_page" | "channel">> & Attribution {
  if (typeof window === "undefined") {
    return { landing_page: prop?.landing_page || "/", channel: prop?.channel || "direct", ...prop };
  }
  const params = new URLSearchParams(window.location.search);
  const utm_source = prop?.utm_source || params.get("utm_source") || undefined;
  const utm_medium = prop?.utm_medium || params.get("utm_medium") || undefined;
  const utm_campaign = prop?.utm_campaign || params.get("utm_campaign") || undefined;
  const utm_term = prop?.utm_term || params.get("utm_term") || undefined;
  const utm_content = prop?.utm_content || params.get("utm_content") || undefined;
  const referrer = document.referrer || prop?.referrer || undefined;
  const channel = channelFromAttribution({
    utmSource: utm_source,
    referrer,
    siteHost: window.location.hostname,
  });
  return {
    utm_source,
    utm_medium,
    utm_campaign,
    utm_term,
    utm_content,
    referrer,
    landing_page: prop?.landing_page || window.location.pathname || "/",
    channel,
  };
}

function buildWhatsAppFallback(fd: FormData, product?: string): string {
  const name = String(fd.get("name") || "");
  const mobile = String(fd.get("mobile") || "");
  const items = (product ? [product] : fd.getAll("products").map(String)).filter(Boolean).join(", ");
  const qty = String(fd.get("quantity") || "");
  const size = String(fd.get("size") || "");
  const material = String(fd.get("material") || "");
  const colour = String(fd.get("colour") || "");
  const finishing = String(fd.get("finishing") || "");
  const location = String(fd.get("location") || "");
  const notes = String(fd.get("notes") || "");
  const lines = [
    `Hello ${SITE.name}, I would like a quotation.`,
    name ? `Name: ${name}` : "",
    mobile ? `Mobile: ${mobile}` : "",
    items ? `Product(s): ${items}` : "",
    qty ? `Quantity: ${qty}` : "",
    size ? `Size/Dimensions: ${size}` : "",
    material ? `Material: ${material}` : "",
    colour ? `Colour: ${colour}` : "",
    finishing ? `Finishing: ${finishing}` : "",
    location ? `Delivery location: ${location}` : "",
    notes ? `Notes: ${notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const wa = (SITE.whatsapp || "").replace(/[^0-9]/g, "");
  return wa ? `https://wa.me/${wa}?text=${encodeURIComponent(lines)}` : waLink(product);
}

export default function QuoteForm({ product, attribution }: { product?: string; attribution?: Attribution }) {
  const [st, setSt] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  const [fallbackUrl, setFallbackUrl] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (st === "loading") return;
    const fd = new FormData(e.currentTarget);
    const f = fd.get("file") as File | null;

    if (f && f.size > 0) {
      if (f.size > MAX_FILE_BYTES) {
        setSt("err");
        setMsg(`File is too large. Please upload a file of ${MAX_FILE_LABEL} or less.`);
        setFallbackUrl("");
        return;
      }
      const ext = (f.name.split(".").pop() || "").toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        setSt("err");
        setMsg("Unsupported file type. Please upload a PDF, JPG, PNG, AI or CDR file.");
        setFallbackUrl("");
        return;
      }
    }
    if (!product && !fd.getAll("products").length) {
      setSt("err");
      setMsg("Please select at least one product.");
      setFallbackUrl("");
      return;
    }

    // Append attribution fields (real discovery channel + referrer, not a generic "utm" label).
    const attr = resolveAttribution(attribution);
    fd.append("utm_source", attr.utm_source ?? "");
    fd.append("utm_medium", attr.utm_medium ?? "");
    fd.append("utm_campaign", attr.utm_campaign ?? "");
    fd.append("utm_term", attr.utm_term ?? "");
    fd.append("utm_content", attr.utm_content ?? "");
    fd.append("referrer", attr.referrer ?? "");
    fd.append("landing_page", attr.landing_page ?? "");
    fd.append("channel", attr.channel ?? "direct");

    // Prefilled WhatsApp fallback in case the online submission fails for any reason.
    const waUrl = buildWhatsAppFallback(fd, product);
    setSt("loading");
    setMsg("");
    setFallbackUrl("");
    try {
      const r = await fetch("/api/quote", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const fallbackMsg =
          r.status === 413
            ? `Your upload is too large. Please upload a file of ${MAX_FILE_LABEL} or less.`
            : "Something went wrong while submitting your enquiry. Please try WhatsApp or call us.";
        throw new Error(j.error || fallbackMsg);
      }
      setSt("ok");
    } catch (x) {
      const msgText = x instanceof Error && x.message ? x.message : "";
      setSt("err");
      setFallbackUrl(waUrl);
      if (/not configured/i.test(msgText) && waUrl) {
        window.open(waUrl, "_blank");
        setMsg("Online form submission is being set up. Your enquiry was opened in WhatsApp so you can send it now.");
        return;
      }
      setMsg(msgText || "Something went wrong. Please try WhatsApp or call us.");
    }
  }

  if (st === "ok") {
    return (
      <div className="card success-card" role="status">
        <h3>Thank you! Your quotation request has been received.</h3>
        <p>Our team will review your requirements and contact you shortly (usually within business hours).</p>
        <p className="muted">
          Need a faster response? <a href={waLink(product)} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a> or call{" "}
          <a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a>.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card form" id="quote">
      <h2>Request a Quotation</h2>
      <p className="muted">Share your specifications and we’ll get back with the right printing solution and quote.</p>
      <div className="form-note">
        {STATEMENTS.moq} {STATEMENTS.pricing} {STATEMENTS.turnaround} Payment: Bank Transfer / UPI.
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" style={{ display: "none" }} aria-hidden="true" />
      <div className="form-grid">
        <label>Full Name *<input name="name" required autoComplete="name" placeholder="Your name" /></label>
        <label>Company / Business Name<input name="company" autoComplete="organization" placeholder="Company (optional)" /></label>
        <label>
          Mobile Number *
          <input
            name="mobile"
            required
            type="tel"
            pattern="[6-9][0-9]{9}"
            inputMode="numeric"
            autoComplete="tel-national"
            title="10-digit Indian mobile number"
            placeholder="10-digit mobile number"
          />
        </label>
        <label>WhatsApp Number<input name="whatsapp" type="tel" inputMode="numeric" autoComplete="tel" placeholder="WhatsApp number (if different)" /></label>
        <label className="full">Email Address *<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label>
      </div>

      {product ? (
        <label>Product<input name="products" value={product} readOnly /></label>
      ) : (
        <fieldset className="product-fieldset">
          <legend>Products * <span className="muted small">(select one or more)</span></legend>
          {categories.map((c) => (
            <div className="checks-group" key={c.slug}>
              <p className="checks-heading">{c.name}</p>
              <div className="checks-grid">
                {productsByCategory(c.slug).map((p) => (
                  <label key={p.slug} className="chk">
                    <input type="checkbox" name="products" value={p.name} /> {p.name}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <div className="checks-group">
            <div className="checks-grid">
              <label className="chk">
                <input type="checkbox" name="products" value="Other (details in notes)" /> Other (mention in notes)
              </label>
            </div>
          </div>
        </fieldset>
      )}

      <div className="form-grid">
        <label>Required Quantity *<input name="quantity" required placeholder="e.g. 1000 pieces" /></label>
        <label>Product Size / Dimensions<input name="size" placeholder="e.g. 10 x 6 x 3 inches" /></label>
        <label>Paper / Material<input name="material" placeholder="e.g. 300 GSM art card / corrugated" /></label>
        <label>Colour Requirements<input name="colour" placeholder="Single / Multi-colour (CMYK) / Pantone" /></label>
        <label>Finishing Requirements<input name="finishing" placeholder="Lamination, UV, foiling, die-cut, etc." /></label>
        <label>Delivery Location *<input name="location" required autoComplete="address-level2" placeholder="City / area" /></label>
      </div>
      <label>Additional Instructions<textarea name="notes" rows={4} placeholder="Share any details: design support needed, deadline, reference link, etc." /></label>
      <label>
        {`Upload Design / Reference (PDF, JPG, PNG, AI, CDR; max ${MAX_FILE_LABEL})`}
        <input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png,.ai,.cdr" />
      </label>
      {st === "err" && (
        <div role="alert" className="err">
          <p>{msg}</p>
          {fallbackUrl && (
            <p style={{ margin: "8px 0 0" }}>
              <a href={fallbackUrl} target="_blank" rel="noopener noreferrer" className="err-link">
                Send these details on WhatsApp instead &rarr;
              </a>
            </p>
          )}
        </div>
      )}
      <div className="form-actions">
        <button className="btn" type="submit" disabled={st === "loading"}>
          {st === "loading" ? "Submitting..." : "Submit Quotation Request"}
        </button>
        <a className="btn o" href={waLink(product)} target="_blank" rel="noopener noreferrer">Or WhatsApp Us</a>
      </div>
      <p className="muted small">
        By submitting, you agree to be contacted by {SITE.name} regarding this enquiry. See our{" "}
        <Link href="/privacy">Privacy Policy</Link>.
      </p>
      <p className="muted small">
        We currently accept {products.length} services across six categories. Need something else? Choose &quot;Other&quot; and add
        the details in notes.
      </p>
    </form>
  );
}
