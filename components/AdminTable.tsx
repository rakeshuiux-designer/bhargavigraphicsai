"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import DeleteButton from "@/components/DeleteButton";
import type { Enquiry } from "@/lib/types";

const STATUSES = ["new", "contacted", "quoted", "converted", "lost"];
const QUALITIES = ["high", "medium", "low"];
const STAGES = [
  "new",
  "artwork_pending",
  "artwork_approved",
  "in_production",
  "ready",
  "dispatched",
  "delivered",
  "cancelled",
];

function qualityStyle(quality: string) {
  if (quality === "high") return { background: "#e7f6ec", color: "#1f6a45" };
  if (quality === "medium") return { background: "#fdf6e7", color: "#8a5a00" };
  return { background: "#f3f4f6", color: "#5b6472" };
}

const thStyle: React.CSSProperties = { padding: 10, borderBottom: "1px solid #e6e8ee", whiteSpace: "nowrap" };

export default function AdminTable({ enquiries }: { enquiries: Enquiry[] }) {
  const [rows, setRows] = useState<Enquiry[]>(enquiries);
  const [quality, setQuality] = useState("all");
  const [channel, setChannel] = useState("all");
  const [status, setStatus] = useState("all");
  const [savingId, setSavingId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);

  const kpis = useMemo(() => {
    const revenue = rows.reduce((sum, r) => sum + (r.revenue_value || 0), 0);
    return {
      total: rows.length,
      high: rows.filter((r) => r.lead_quality === "high").length,
      converted: rows.filter((r) => r.conversion_status === "converted").length,
      revenue,
      mcp: rows.filter((r) => r.channel === "mcp" || r.channel === "chatgpt").length,
    };
  }, [rows]);

  const channels = useMemo(
    () => Array.from(new Set(rows.map((r) => r.channel).filter(Boolean))).sort(),
    [rows],
  );

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (quality === "all" || r.lead_quality === quality) &&
          (channel === "all" || r.channel === channel) &&
          (status === "all" || r.conversion_status === status),
      ),
    [rows, quality, channel, status],
  );

  function patchRow(id: number, patch: Partial<Enquiry>) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  async function save(row: Enquiry) {
    setSavingId(row.id);
    setNotice("");
    setError(false);
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          conversion_status: row.conversion_status,
          status: row.status,
          revenue_value: row.revenue_value,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; enquiry?: Partial<Enquiry> };
      if (!res.ok) throw new Error(json.error || "Save failed.");
      if (json.enquiry) {
        // Keep local row in sync with what the server stored (e.g. rounded revenue).
        setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, ...json.enquiry } : r)));
      }
      setNotice(`Saved enquiry #${row.id}.`);
    } catch (err: unknown) {
      setError(true);
      setNotice(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div>
      {/* KPI cards (live: update as rows are edited) */}
      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 16, marginBottom: 24 }}>
        <div className="card" style={{ padding: 16 }}>
          <div className="muted small">Total Enquiries</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#14213d" }}>{kpis.total}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div className="muted small">High-Quality Leads</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#1f6a45" }}>{kpis.high}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div className="muted small">Via MCP / AI</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#6d28d9" }}>{kpis.mcp}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div className="muted small">Converted</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#2563eb" }}>{kpis.converted}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div className="muted small">Tracked Revenue</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#14213d" }}>₹{kpis.revenue.toLocaleString("en-IN")}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="card form" style={{ maxWidth: 1000, marginBottom: 20 }}>
        <div className="form-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          <label>
            Quality
            <select value={quality} onChange={(e) => setQuality(e.target.value)}>
              <option value="all">All</option>
              {QUALITIES.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
          </label>
          <label>
            Channel
            <select value={channel} onChange={(e) => setChannel(e.target.value)}>
              <option value="all">All</option>
              {channels.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="muted small" style={{ margin: 0 }}>
          Showing {filtered.length} of {rows.length} enquiries. Update status or revenue, then click Save.
        </p>
      </div>

      {notice && (
        <p className={error ? "err" : "form-note"} role={error ? "alert" : "status"} style={{ marginBottom: 16 }}>
          {notice}
        </p>
      )}

      <div className="card" style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ textAlign: "left", background: "#f4f5f7", color: "#5b6472" }}>
              <th style={thStyle}>Date</th>
              <th style={thStyle}>Customer</th>
              <th style={thStyle}>Product(s)</th>
              <th style={thStyle}>Qty</th>
              <th style={thStyle}>Location</th>
              <th style={thStyle}>Channel</th>
              <th style={thStyle}>Quality</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Stage</th>
              <th style={thStyle}>Revenue (₹)</th>
              <th style={thStyle}>Quote</th>
              <th style={thStyle} />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={12} style={{ padding: 24, textAlign: "center", color: "#5b6472" }}>
                  No enquiries match the current filters.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.id} style={{ borderBottom: "1px solid #e6e8ee", verticalAlign: "top" }}>
                  <td style={{ padding: 8, color: "#5b6472", whiteSpace: "nowrap" }}>
                    {new Date(row.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td style={{ padding: 8 }}>
                    <div style={{ fontWeight: 700 }}>{row.name}</div>
                    <div className="small">
                      <a href={`tel:${row.mobile}`}>{row.mobile}</a>
                    </div>
                    <div className="small">
                      <a href={`mailto:${row.email}`}>{row.email}</a>
                    </div>
                    {row.company && <div className="small muted">{row.company}</div>}
                  </td>
                  <td style={{ padding: 8, color: "#3f4652", minWidth: 180 }}>
                    {row.products}
                    {(row.size || row.material || row.notes) && (
                      <div className="small muted" style={{ marginTop: 4 }}>
                        {[row.size, row.material, row.finishing].filter(Boolean).join(" · ")}
                      </div>
                    )}
                    {row.notes && (
                      <div className="small muted" style={{ marginTop: 2 }}>
                        📝 {row.notes}
                      </div>
                    )}
                    {row.file_path && (
                      <span title="Design/reference file attached" style={{ marginLeft: 6 }}>
                        📎
                      </span>
                    )}
                  </td>
                  <td style={{ padding: 8 }}>{row.quantity}</td>
                  <td style={{ padding: 8 }}>{row.location}</td>
                  <td style={{ padding: 8 }}>
                    <span style={{ display: "inline-block", padding: "2px 8px", background: "#eef1f5", borderRadius: 6, fontSize: 12 }}>
                      {row.channel}
                    </span>
                    {row.utm_source && <div className="small muted">utm: {row.utm_source}</div>}
                    {row.landing_page && <div className="small muted">{row.landing_page}</div>}
                  </td>
                  <td style={{ padding: 8 }}>
                    <span style={{ ...qualityStyle(row.lead_quality), display: "inline-block", padding: "2px 8px", borderRadius: 6, fontSize: 12, fontWeight: 700 }}>
                      {row.lead_quality}
                    </span>
                  </td>
                  <td style={{ padding: 8 }}>
                    <select
                      value={row.conversion_status}
                      onChange={(e) => patchRow(row.id, { conversion_status: e.target.value })}
                      style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #cfd6df", fontSize: 12 }}
                      aria-label={`Conversion status for ${row.name}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: 8 }}>
                    <select
                      value={row.status}
                      onChange={(e) => patchRow(row.id, { status: e.target.value })}
                      style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #cfd6df", fontSize: 12 }}
                      aria-label={`Production stage for ${row.name}`}
                    >
                      {STAGES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: 8 }}>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={row.revenue_value ?? ""}
                      onChange={(e) =>
                        patchRow(row.id, {
                          revenue_value: e.target.value === "" ? null : Number(e.target.value),
                        })
                      }
                      style={{ width: 100, padding: "4px 8px", borderRadius: 6, border: "1px solid #cfd6df", fontSize: 12 }}
                      aria-label={`Revenue for ${row.name}`}
                    />
                  </td>
                  <td style={{ padding: 8 }}>
                    <Link className="btn btn-small o" href={`/admin/quotations?enquiry=${row.id}`} style={{ whiteSpace: "nowrap" }}>
                      Quote
                    </Link>{" "}
                    <DeleteButton
                      endpoint="/api/admin/enquiries"
                      id={row.id}
                      confirmText={`Delete enquiry #${row.id} from ${row.name}? This cannot be undone.`}
                      onDeleted={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                    />
                  </td>
                  <td style={{ padding: 8 }}>
                    <button
                      type="button"
                      className="btn btn-small"
                      onClick={() => save(row)}
                      disabled={savingId === row.id}
                    >
                      {savingId === row.id ? "Saving…" : "Save"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
