"use client";
import { useState, useEffect, useCallback } from "react";
import { products } from "@/lib/products";
import { SITE, waLink } from "@/lib/config";

type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  referrer?: string;
  landing_page?: string;
  channel?: string;
};

export default function QuoteForm({ product, attribution }: { product?: string; attribution?: Attribution }) {
  const [st, setSt] = useState<"idle" | "loading" | "ok" | "warn" | "err">("idle");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (attribution) return;
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get("utm_source") || "";
    const utmMedium = params.get("utm_medium") || "";
    const utmCampaign = params.get("utm_campaign") || "";
    const utmTerm = params.get("utm_term") || "";
    const utmContent = params.get("utm_content") || "";
    let channel = "direct";
    if (utmSource) channel = utmSource;
    else if (document.referrer && document.referrer.includes("google")) channel = "google";
    else if (document.referrer) channel = "referral";
    (window as any).__bhargavi_attribution = {
      utm_source: utmSource,
      utm_medium: utmMedium,
      utm_campaign: utmCampaign,
      utm_term: utmTerm,
      utm_content: utmContent,
      referrer: document.referrer || "",
      landing_page: window.location.pathname || "/",
      channel,
    };
  }, [attribution]);

  const getAttribution = useCallback((): Attribution => {
    if (attribution) {
      return {
        utm_source: attribution.utm_source ?? undefined,
        utm_medium: attribution.utm_medium ?? undefined,
        utm_campaign: attribution.utm_campaign ?? undefined,
        utm_term: attribution.utm_term ?? undefined,
        utm_content: attribution.utm_content ?? undefined,
        referrer: attribution.referrer ?? undefined,
        landing_page: attribution.landing_page ?? undefined,
        channel: attribution.channel ?? "direct",
      };
    }
    const a = (window as any).__bhargavi_attribution || {};
    return {
      utm_source: a.utm_source || undefined,
      utm_medium: a.utm_medium || undefined,
      utm_campaign: a.utm_campaign || undefined,
      utm_term: a.utm_term || undefined,
      utm_content: a.utm_content || undefined,
      referrer: a.referrer || undefined,
      landing_page: a.landing_page || window.location.pathname || "/",
      channel: a.channel || "direct",
    };
  }, [attribution]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (st === "loading") return;
    const fd = new FormData(e.currentTarget);
    const f = fd.get("file") as File;
    if (f && f.size > 5 * 1024 * 1024) { setSt("err"); setMsg("File must be under 5 MB."); return; }
    if (!product && !fd.getAll("products").length) { setSt("err"); setMsg("Please select at least one product."); return; }
    const attr = getAttribution();
    fd.append("utm_source", attr.utm_source ?? "");
    fd.append("utm_medium", attr.utm_medium ?? "");
    fd.append("utm_campaign", attr.utm_campaign ?? "");
    fd.append("utm_term", attr.utm_term ?? "");
    fd.append("utm_content", attr.utm_content ?? "");
    fd.append("referrer", attr.referrer ?? "");
    fd.append("landing_page", attr.landing_page ?? "");
    fd.append("channel", attr.channel ?? "direct");
    setSt("loading");
    try {
      const r = await fetch("/api/quote", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Failed");
      const emailSent = j.notifications?.email === "sent";
      const whatsappSent = j.notifications?.whatsapp === "sent";
      if (emailSent && whatsappSent) {
        setSt("ok");
      } else {
        const missing = [
          !emailSent ? "email" : "",
          !whatsappSent ? "WhatsApp" : "",
        ].filter(Boolean).join(" and ");
        setMsg("Your enquiry is saved, but the automatic " + missing + " alert to Bhargavi Graphics is not active yet. Please contact us directly by WhatsApp or phone so your request is not missed.");
        setSt("warn");
      }
    } catch (x: any) {
      const msgText = x?.message || "";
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
        "Hello " + SITE.name + ", I would like a quotation.",
        name ? "Name: " + name : "",
        mobile ? "Mobile: " + mobile : "",
        items ? "Product(s): " + items : "",
        qty ? "Quantity: " + qty : "",
        size ? "Size/Dimensions: " + size : "",
        material ? "Material: " + material : "",
        colour ? "Colour: " + colour : "",
        finishing ? "Finishing: " + finishing : "",
        location ? "Delivery location: " + location : "",
        notes ? "Notes: " + notes : "",
      ].filter(Boolean).join("\n");
      const wa = (SITE.whatsapp || "").replace(/[^0-9]/g, "");
      const waUrl = wa ? "https://wa.me/" + wa + "?text=" + encodeURIComponent(lines) : "";
      if (/not configured/i.test(msgText) && waUrl) {
        window.open(waUrl, "_blank");
        setSt("err");
        setMsg("Online form submission is being set up. Your enquiry was opened in WhatsApp so you can send it now.");
        return;
      }
      setSt("err");
      setMsg(msgText || "Something went wrong. Please try WhatsApp or call us.");
    }
  }

  if (st === "ok") {
    return (
      <div className="card success-card">
        <h3>Thank you! Your quotation request has been received.</h3>
        <p>Your enquiry has been saved and alerts were sent to our team by email and WhatsApp.</p>
        <p className="muted">Need a faster response? <a href={waLink(product)} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a> or call <a href={"tel:" + SITE.phone}>{SITE.phoneDisplay}</a>.</p>
      </div>
    );
  }

  if (st === "warn") {
    return (
      <div className="card" role="alert">
        <h3>Your request is saved, but our team alert is not fully active yet.</h3>
        <p>{msg}</p>
        <p><a href={waLink(product)} target="_blank" rel="noopener noreferrer">Send your details on WhatsApp</a> or call <a href={"tel:" + SITE.phone}>{SITE.phoneDisplay}</a>.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card form" id="quote">
      <h2>Request a Quotation</h2>
      <p className="muted">Share your specifications and we’ll get back with the right printing solution and quote.</p>
      <div className="form-note">MOQ starts from 500 pieces per item. Typical turnaround: ~3 days after approval. Payment: Bank Transfer / UPI.</div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" style={{ display: "none" }} aria-hidden="true" />
      <div className="form-grid">
        <label>Full Name *<input name="name" required placeholder="Your name" /></label>
        <label>Company / Business Name<input name="company" placeholder="Company (optional)" /></label>
        <label>Mobile Number *<input name="mobile" required pattern="[6-9][0-9]{9}" inputMode="numeric" title="10-digit Indian mobile number" placeholder="10-digit mobile number" /></label>
        <label>WhatsApp Number<input name="whatsapp" inputMode="numeric" placeholder="WhatsApp number (if different)" /></label>
        <label className="full">Email Address *<input name="email" type="email" required placeholder="you@example.com" /></label>
      </div>

      {product ? (
        <label>Product<input name="products" value={product} readOnly /></label>
      ) : (
        <fieldset className="product-fieldset">
          <legend>Products * <span className="muted small">(select one or more)</span></legend>
          <div className="checks-grid">
            {products.map((p) => (
              <label key={p.slug} className="chk"><input type="checkbox" name="products" value={p.name} /> {p.name}</label>
            ))}
            <label className="chk"><input type="checkbox" name="products" value="Other (details in notes)" /> Other (mention in notes)</label>
          </div>
        </fieldset>
      )}

      <div className="form-grid">
        <label>Required Quantity *<input name="quantity" required placeholder="e.g. 1000 pieces" /></label>
        <label>Product Size / Dimensions<input name="size" placeholder="e.g. 10 x 6 x 3 inches" /></label>
        <label>Paper / Material<input name="material" placeholder="e.g. 300 GSM art card / corrugated" /></label>
        <label>Colour Requirements<input name="colour" placeholder="Single / Multi-colour (CMYK) / Pantone" /></label>
        <label>Finishing Requirements<input name="finishing" placeholder="Lamination, UV, foiling, die-cut, etc." /></label>
        <label>Delivery Location *<input name="location" required placeholder="City / area" /></label>
      </div>
      <label>Additional Instructions<textarea name="notes" rows={4} placeholder="Share any details: design support needed, deadline, reference link, etc." /></label>
      <label>Upload Design / Reference (PDF, JPG, PNG, AI, CDR; max 5 MB)<input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png,.ai,.cdr" /></label>
      {st === "err" && <p role="alert" className="err">{msg}</p>}
      <div className="form-actions">
        <button className="btn" disabled={st === "loading"}>{st === "loading" ? "Submitting..." : "Submit Quotation Request"}</button>
        <a className="btn o" href={waLink(product)} target="_blank" rel="noopener noreferrer">Or WhatsApp Us</a>
      </div>
      <p className="muted small">By submitting, you agree to be contacted by {SITE.name} regarding this enquiry.</p>
    </form>
  );
}
