"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { products } from "@/lib/products";
import { SITE } from "@/lib/config";

type Suggestion = { name: string; slug: string; href: string };
type Action = { label: string; href: string };
type Msg = { role: "user" | "bot"; text: string; suggestions?: Suggestion[]; action?: Action };

const QUICK = [
  "What do you print?",
  "Minimum order quantity?",
  "How is pricing calculated?",
  "Do you deliver to my area?",
  "I need cardboard boxes",
];

type Spec = { name: string; mobile: string; email: string; product: string; quantity: string; location: string; notes: string };

const EMPTY_SPEC: Spec = { name: "", mobile: "", email: "", product: "", quantity: "", location: "", notes: "" };

function validateSpec(s: Spec): string[] {
  const missing: string[] = [];
  if (!s.name.trim()) missing.push("Full name");
  if (!/^[6-9]\d{9}$/.test(s.mobile.replace(/\D/g, "").slice(-10))) missing.push("Valid 10-digit mobile number");
  if (!/^\S+@\S+\.\S+$/.test(s.email.trim())) missing.push("Valid email address");
  if (!s.product) missing.push("Product");
  if (!s.quantity.trim()) missing.push("Quantity");
  if (!s.location.trim()) missing.push("Delivery location");
  return missing;
}

function whatsappFallback(s: Spec): string {
  const text = [
    `Hello ${SITE.name}, I would like a quotation.`,
    s.name && `Name: ${s.name}`,
    s.mobile && `Mobile: ${s.mobile}`,
    s.email && `Email: ${s.email}`,
    s.product && `Product: ${s.product}`,
    s.quantity && `Quantity: ${s.quantity}`,
    s.location && `Delivery location: ${s.location}`,
    s.notes && `Notes: ${s.notes}`,
  ]
    .filter(Boolean)
    .join("\n");
  const wa = (SITE.whatsapp || "").replace(/[^0-9]/g, "");
  return wa ? `https://wa.me/${wa}?text=${encodeURIComponent(text)}` : "https://wa.me/919441230700";
}

export default function PrintAssistant() {
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "bot",
      text: "Hi! Ask me about our printing services, MOQ, pricing guidance, timelines or delivery - or prepare a quotation request below.",
      action: { label: "Request a quotation", href: "/request-a-quote" },
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  const [openForm, setOpenForm] = useState(false);
  const [spec, setSpec] = useState<Spec>(EMPTY_SPEC);
  const [summary, setSummary] = useState<string[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string; fallback?: string } | null>(null);

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;
    setMsgs((m) => [...m, { role: "user", text: message }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; reply?: string; suggestions?: Suggestion[]; action?: Action };
      if (!res.ok || !json.reply) throw new Error(json.error || "The assistant is unavailable right now.");
      setMsgs((m) => [...m, { role: "bot", text: json.reply as string, suggestions: json.suggestions, action: json.action }]);
      // Prefill a product when the assistant recognises one.
      const first = json.suggestions?.[0];
      if (first) setSpec((s) => (s.product ? s : { ...s, product: first.name }));
    } catch (err) {
      setMsgs((m) => [...m, { role: "bot", text: err instanceof Error ? err.message : "Something went wrong. Please try again." }]);
    } finally {
      setLoading(false);
      requestAnimationFrame(() => {
        if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
      });
    }
  }

  function review() {
    const missing = validateSpec(spec);
    if (missing.length > 0) {
      setResult({ ok: false, message: `Please complete: ${missing.join(", ")}.` });
      setSummary(null);
      return;
    }
    setResult(null);
    setSummary([
      `Name: ${spec.name}`,
      `Mobile: ${spec.mobile}`,
      `Email: ${spec.email}`,
      `Product: ${spec.product}`,
      `Quantity: ${spec.quantity}`,
      `Delivery location: ${spec.location}`,
      ...(spec.notes ? [`Notes: ${spec.notes}`] : []),
    ]);
  }

  async function confirmSubmit() {
    if (!summary || submitting) return;
    setSubmitting(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("name", spec.name);
      fd.append("mobile", spec.mobile);
      fd.append("email", spec.email);
      fd.append("products", spec.product);
      fd.append("quantity", spec.quantity);
      fd.append("location", spec.location);
      if (spec.notes) fd.append("notes", spec.notes);
      const res = await fetch("/api/quote", { method: "POST", body: fd });
      const json = (await res.json().catch(() => ({}))) as { error?: string; ok?: boolean };
      if (!res.ok) throw new Error(json.error || "Could not send the enquiry.");
      setResult({ ok: true, message: "Enquiry sent. We will review your requirements and contact you with a quotation." });
      setSummary(null);
      setSpec(EMPTY_SPEC);
      setOpenForm(false);
    } catch (err) {
      setResult({
        ok: false,
        message: err instanceof Error ? err.message : "Could not send the enquiry.",
        fallback: whatsappFallback(spec),
      });
    } finally {
      setSubmitting(false);
    }
  }

  const field = (key: keyof Spec, label: string, required = false, type = "text") => (
    <label>
      {label}
      {required ? " *" : ""}
      <input
        type={type}
        value={spec[key]}
        onChange={(e) => setSpec((s) => ({ ...s, [key]: e.target.value }))}
        aria-required={required}
      />
    </label>
  );

  return (
    <details className="card assistant" id="assistant">
      <summary>Ask the printing assistant</summary>
      <p className="muted small">Answers come from our confirmed service catalogue - no prices are guessed.</p>
      <div className="assistant-log" aria-live="polite" ref={logRef}>
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "assistant-msg user" : "assistant-msg bot"}>
            <p>{m.text}</p>
            {m.suggestions && m.suggestions.length > 0 && (
              <p className="assistant-links">
                {m.suggestions.map((s) => (
                  <Link key={s.slug} href={s.href}>
                    {s.name}
                  </Link>
                ))}
              </p>
            )}
            {m.action && (
              <p className="assistant-links">
                <Link href={m.action.href}>{m.action.label} →</Link>
              </p>
            )}
          </div>
        ))}
        {loading && <p className="muted small">Thinking…</p>}
      </div>

      <div className="assistant-chips">
        {QUICK.map((q) => (
          <button type="button" key={q} className="btn btn-small o" onClick={() => void send(q)} disabled={loading}>
            {q}
          </button>
        ))}
        <button type="button" className="btn btn-small" onClick={() => setOpenForm((v) => !v)}>
          {openForm ? "Hide quotation request" : "Prepare a quotation request"}
        </button>
      </div>

      {openForm && (
        <div className="card" style={{ marginBottom: 12 }}>
          <h3 style={{ marginTop: 0 }}>Quotation request</h3>
          <div className="form-grid">
            {field("name", "Full name", true)}
            {field("mobile", "Mobile number", true, "tel")}
            {field("email", "Email address", true, "email")}
            <label>
              Product *
              <select value={spec.product} onChange={(e) => setSpec((s) => ({ ...s, product: e.target.value }))}>
                <option value="">Choose a service…</option>
                {products.map((p) => (
                  <option key={p.slug} value={p.name}>
                    {p.name}
                  </option>
                ))}
                <option value="Other (details in notes)">Other (details in notes)</option>
              </select>
            </label>
            {field("quantity", "Quantity", true)}
            {field("location", "Delivery location", true)}
            <label className="full">
              Notes
              <textarea rows={3} value={spec.notes} onChange={(e) => setSpec((s) => ({ ...s, notes: e.target.value }))} />
            </label>
          </div>

          {result && (
            <p className={result.ok ? "form-note" : "err"} role="alert" style={{ marginTop: 10 }}>
              {result.message}
              {!result.ok && result.fallback && (
                <>
                  {" "}
                  <a className="err-link" href={result.fallback} target="_blank" rel="noopener noreferrer">
                    Send these details on WhatsApp instead →
                  </a>
                </>
              )}
            </p>
          )}

          {summary ? (
            <div className="form-note" style={{ marginTop: 10 }}>
              <p style={{ marginTop: 0 }}><strong>Please review your details:</strong></p>
              <ul style={{ margin: "0 0 10px 1.2em" }}>
                {summary.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <div className="row" style={{ marginTop: 0 }}>
                <button className="btn" type="button" onClick={() => void confirmSubmit()} disabled={submitting}>
                  {submitting ? "Sending…" : "Confirm & send enquiry"}
                </button>
                <button className="btn o" type="button" onClick={() => setSummary(null)} disabled={submitting}>
                  Edit details
                </button>
              </div>
            </div>
          ) : (
            <button className="btn" type="button" style={{ marginTop: 10 }} onClick={review}>
              Review details
            </button>
          )}
        </div>
      )}

      <form
        className="assistant-form"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <label>
          Your question
          <input value={input} onChange={(e) => setInput(e.target.value)} maxLength={500} placeholder="e.g. I need 1000 visiting cards" />
        </label>
        <button className="btn" type="submit" disabled={loading || !input.trim()}>
          {loading ? "Sending…" : "Ask"}
        </button>
      </form>
    </details>
  );
}
