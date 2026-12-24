"use client";

import { useState } from "react";
import { rateCompleteness, type RateCard, type ServiceRate } from "@/lib/pricing";

type ServiceOption = { slug: string; name: string };

const FIELDS: { key: keyof Omit<ServiceRate, "finishing">; label: string }[] = [
  { key: "setup", label: "Setup charge" },
  { key: "perUnit", label: "Base / piece" },
  { key: "perSqIn", label: "Per sq in" },
  { key: "perGsm", label: "Per GSM step" },
  { key: "baseGsm", label: "Reference GSM" },
  { key: "perColour", label: "Per extra colour" },
  { key: "doubleSideMultiplier", label: "Double-side multiplier" },
];

const emptyRate = (): ServiceRate => ({
  setup: null,
  perUnit: null,
  perSqIn: null,
  perGsm: null,
  baseGsm: null,
  perColour: null,
  doubleSideMultiplier: null,
  finishing: {},
});

function toNumber(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export default function RateCardEditor({
  initialCard,
  services,
  source,
  warning,
}: {
  initialCard: RateCard;
  services: ServiceOption[];
  source: "database" | "file";
  warning?: string;
}) {
  const [card, setCard] = useState<RateCard>(initialCard);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);

  const setService = (slug: string, patch: Partial<ServiceRate>) =>
    setCard((c) => ({ ...c, services: { ...c.services, [slug]: { ...(c.services[slug] ?? emptyRate()), ...patch } } }));

  async function save() {
    setSaving(true);
    setNotice("");
    setFailed(false);
    try {
      const res = await fetch("/api/admin/rates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(card),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; card?: RateCard };
      if (!res.ok) throw new Error(json.error || "Save failed.");
      if (json.card) setCard(json.card);
      setNotice("Rate card saved.");
    } catch (err) {
      setFailed(true);
      setNotice(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  const totalMissing = services.reduce((n, s) => n + rateCompleteness(card.services[s.slug]).missing.length, 0);

  return (
    <div className="card" style={{ marginBottom: 24 }}>
      <div className="section-head" style={{ alignItems: "center", marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>Rate card</h2>
          <p className="muted small" style={{ margin: "4px 0 0" }}>
            Source: {source === "database" ? "saved in the database" : "data/rate-card.json (not saved yet)"} ·{" "}
            {totalMissing === 0 ? "all rates set" : `${totalMissing} rate field(s) missing`} ·{" "}
            {card.confirmed ? "confirmed" : "not confirmed"}
          </p>
        </div>
        <button className="btn" type="button" onClick={() => void save()} disabled={saving}>
          {saving ? "Saving…" : "Save rate card"}
        </button>
      </div>

      {warning && <p className="form-note" style={{ marginBottom: 12 }}>{warning}</p>}
      {notice && (
        <p className={failed ? "err" : "form-note"} role={failed ? "alert" : "status"} style={{ marginBottom: 12 }}>
          {notice}
        </p>
      )}

      <div className="form-grid" style={{ marginBottom: 8 }}>
        <label>
          Wastage %
          <input
            inputMode="decimal"
            value={card.defaults.wastagePct ?? ""}
            onChange={(e) => setCard((c) => ({ ...c, defaults: { ...c.defaults, wastagePct: toNumber(e.target.value) } }))}
          />
        </label>
        <label>
          Margin %
          <input
            inputMode="decimal"
            value={card.defaults.marginPct ?? ""}
            onChange={(e) => setCard((c) => ({ ...c, defaults: { ...c.defaults, marginPct: toNumber(e.target.value) } }))}
          />
        </label>
        <label className="chk" style={{ alignSelf: "end" }}>
          <input type="checkbox" checked={card.confirmed} onChange={(e) => setCard((c) => ({ ...c, confirmed: e.target.checked }))} />
          Owner-confirmed rates
        </label>
      </div>

      {services.map((s) => {
        const rate = card.services[s.slug] ?? emptyRate();
        const completeness = rateCompleteness(card.services[s.slug]);
        return (
          <details key={s.slug} style={{ borderTop: "1px solid #e6e8ee", padding: "10px 0" }}>
            <summary style={{ cursor: "pointer", fontWeight: 700, color: "#14213d" }}>
              {s.name}{" "}
              <span className="muted small">
                ({completeness.configured}/{completeness.total} rates)
              </span>
            </summary>
            <div className="form-grid" style={{ marginTop: 10 }}>
              {FIELDS.map((f) => (
                <label key={f.key}>
                  {f.label}
                  <input
                    inputMode="decimal"
                    value={(rate[f.key] as number | null) ?? ""}
                    onChange={(e) => setService(s.slug, { [f.key]: toNumber(e.target.value) } as Partial<ServiceRate>)}
                  />
                </label>
              ))}
            </div>
            <p className="muted small" style={{ margin: "10px 0 4px", fontWeight: 700 }}>
              Finishing add-ons (₹ per piece)
            </p>
            {Object.entries(rate.finishing).map(([name, value], idx) => (
              <div key={`${name}-${idx}`} style={{ display: "flex", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
                <input
                  aria-label="Finishing name"
                  value={name}
                  onChange={(e) => {
                    const entries = Object.entries(rate.finishing);
                    entries[idx] = [e.target.value, value];
                    setService(s.slug, { finishing: Object.fromEntries(entries) });
                  }}
                  style={{ flex: "1 1 160px" }}
                />
                <input
                  aria-label="Finishing rate"
                  inputMode="decimal"
                  value={value ?? ""}
                  onChange={(e) => setService(s.slug, { finishing: { ...rate.finishing, [name]: toNumber(e.target.value) } })}
                  style={{ flex: "1 1 100px" }}
                />
                <button
                  className="btn btn-small o"
                  type="button"
                  onClick={() => {
                    const next = { ...rate.finishing };
                    delete next[name];
                    setService(s.slug, { finishing: next });
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              className="btn btn-small o"
              type="button"
              onClick={() => setService(s.slug, { finishing: { ...rate.finishing, ["new finish"]: null } })}
            >
              Add finishing option
            </button>
          </details>
        );
      })}
    </div>
  );
}
