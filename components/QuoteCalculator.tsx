"use client";

import { useMemo, useState } from "react";
import { calculateQuote, formatQuotation, type RateCard } from "@/lib/pricing";

type ServiceOption = { slug: string; name: string };

const LIMITS = {
  quantity: { min: 1, max: 1_000_000 },
  dimension: { min: 0.1, max: 200 },
  gsm: { min: 20, max: 1000 },
  colours: { min: 1, max: 12 },
};

export default function QuoteCalculator({ rateCard, services }: { rateCard: RateCard; services: ServiceOption[] }) {
  const [slug, setSlug] = useState(services[0]?.slug ?? "");
  const [qty, setQty] = useState("1000");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [gsm, setGsm] = useState("");
  const [colours, setColours] = useState("");
  const [sides, setSides] = useState<1 | 2>(1);
  const [finishing, setFinishing] = useState<string[]>([]);
  const [quotation, setQuotation] = useState("");
  const [copied, setCopied] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const service = services.find((s) => s.slug === slug);
  const finishingOptions = Object.keys(rateCard.services[slug]?.finishing ?? {});

  const inputError = useMemo(() => {
    const n = Number(qty);
    if (!Number.isInteger(n) || n < LIMITS.quantity.min || n > LIMITS.quantity.max) return "Quantity must be a whole number between 1 and 1,000,000.";
    for (const [label, v] of [["Width", width], ["Height", height]] as const) {
      if (v && (Number(v) < LIMITS.dimension.min || Number(v) > LIMITS.dimension.max)) return `${label} must be between 0.1 and 200 inches.`;
    }
    if (width && !height || height && !width) return "Enter both width and height, or neither.";
    if (gsm && (Number(gsm) < LIMITS.gsm.min || Number(gsm) > LIMITS.gsm.max)) return "GSM must be between 20 and 1000.";
    if (colours && (Number(colours) < LIMITS.colours.min || Number(colours) > LIMITS.colours.max)) return "Colours must be between 1 and 12.";
    return "";
  }, [qty, width, height, gsm, colours]);

  const result = useMemo(
    () =>
      calculateQuote(
        {
          serviceSlug: slug,
          quantity: Number(qty),
          widthIn: width ? Number(width) : null,
          heightIn: height ? Number(height) : null,
          gsm: gsm ? Number(gsm) : null,
          colours: colours ? Number(colours) : null,
          sides,
          finishing,
        },
        rateCard,
      ),
    [slug, qty, width, height, gsm, colours, sides, finishing, rateCard],
  );

  const inr = (n: number | null) => (n === null ? "—" : `₹${n.toLocaleString("en-IN")}`);

  function generate() {
    const now = new Date();
    const stamp = now.toISOString().slice(0, 10).replace(/-/g, "");
    const meta = {
      quoteNumber: `BG-${stamp}-${slug.split("-")[0].toUpperCase()}`,
      date: now.toLocaleDateString("en-IN"),
      serviceName: service?.name ?? slug,
      validDays: 15,
    };
    setQuotation(formatQuotation(result, meta));
    setCopied(false);
  }

  async function copy() {
    if (!quotation) return;
    try {
      await navigator.clipboard.writeText(quotation);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function saveQuotation() {
    if (!result.ok || !quotation) return;
    setSaving(true);
    setSaveMsg("");
    try {
      const res = await fetch("/api/admin/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subtotal: result.subtotal,
          margin_pct: rateCard.defaults.marginPct,
          total: result.sellingPrice,
          specification: { service: slug, quantity: Number(qty), width, height, gsm, colours, sides, finishing, lines: result.lines },
          notes: quotation,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; quotation?: { quote_number?: string } };
      if (!res.ok) throw new Error(json.error || "Could not save the quotation.");
      setSaveMsg(`Saved quotation ${json.quotation?.quote_number ?? ""}.`);
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : "Could not save the quotation.");
    } finally {
      setSaving(false);
    }
  }

  function toggleFinish(key: string) {
    setFinishing((prev) => (prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]));
  }

  return (
    <div className="card form" style={{ maxWidth: 1000 }}>
      <h2 style={{ margin: 0 }}>Calculate a quotation</h2>
      <p className="muted small" style={{ margin: 0 }}>
        Uses the rates in <code>data/rate-card.json</code>. Missing rates are reported, never estimated.
      </p>
      <div className="form-grid">
        <label>
          Service
          <select value={slug} onChange={(e) => { setSlug(e.target.value); setFinishing([]); setQuotation(""); }}>
            {services.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Quantity
          <input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} min={LIMITS.quantity.min} max={LIMITS.quantity.max} />
        </label>
        <label>
          Width (in)
          <input inputMode="decimal" value={width} onChange={(e) => setWidth(e.target.value)} />
        </label>
        <label>
          Height (in)
          <input inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value)} />
        </label>
        <label>
          GSM
          <input inputMode="numeric" value={gsm} onChange={(e) => setGsm(e.target.value)} />
        </label>
        <label>
          Colours
          <input inputMode="numeric" value={colours} onChange={(e) => setColours(e.target.value)} />
        </label>
        <label>
          Sides
          <select value={sides} onChange={(e) => setSides(Number(e.target.value) === 2 ? 2 : 1)}>
            <option value={1}>Single side</option>
            <option value={2}>Double side</option>
          </select>
        </label>
      </div>

      {finishingOptions.length > 0 && (
        <fieldset className="product-fieldset">
          <legend>Finishing</legend>
          <div className="checks-grid">
            {finishingOptions.map((key) => (
              <label key={key} className="chk">
                <input type="checkbox" checked={finishing.includes(key)} onChange={() => toggleFinish(key)} /> {key}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {inputError && <p className="err">{inputError}</p>}

      {result.ok ? (
        <div className="form-note" role="status">
          <strong>Quotation ready.</strong> Cost {inr(result.cost)} · margin {inr(result.margin)} ·{" "}
          <strong>selling price {inr(result.sellingPrice)}</strong> ({inr(result.unitCost)}/piece). These are calculated
          from your rate card, not published anywhere.
        </div>
      ) : (
        <div className="err" role="status">
          <p style={{ margin: 0 }}>
            No quotation yet. Configure {result.missing.length} item{result.missing.length === 1 ? "" : "s"}:
          </p>
          <ul style={{ margin: "6px 0 0 1.2em" }}>
            {result.missing.slice(0, 12).map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {result.lines.length > 0 && (
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ textAlign: "left", color: "#5b6472" }}>
              <th style={{ padding: 6, borderBottom: "1px solid #e6e8ee" }}>Line</th>
              <th style={{ padding: 6, borderBottom: "1px solid #e6e8ee" }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {result.lines.map((l, i) => (
              <tr key={i}>
                <td style={{ padding: 6, borderBottom: "1px solid #f0f2f5" }}>{l.label}</td>
                <td style={{ padding: 6, borderBottom: "1px solid #f0f2f5" }}>{inr(l.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="form-actions">
        <button className="btn" type="button" onClick={generate} disabled={!!inputError}>
          Generate quotation
        </button>
        {quotation && (
          <button className="btn o" type="button" onClick={() => void copy()}>
            {copied ? "Copied" : "Copy quotation"}
          </button>
        )}
        {quotation && result.ok && (
          <button className="btn o" type="button" onClick={() => void saveQuotation()} disabled={saving}>
            {saving ? "Saving…" : "Save quotation"}
          </button>
        )}
      </div>
      {saveMsg && <p className="muted small">{saveMsg}</p>}

      {quotation && (
        <label>
          Quotation preview
          <textarea readOnly rows={14} value={quotation} style={{ fontFamily: "monospace", fontSize: 13 }} />
        </label>
      )}
    </div>
  );
}
