"use client";

import { useCallback, useEffect, useState } from "react";
import DeleteButton from "@/components/DeleteButton";

type Order = {
  id: number;
  order_number?: string;
  status?: string;
  quotation_id?: number | null;
  enquiry_id?: number | null;
  total_amount?: number | null;
  tracking_ref?: string | null;
  expected_dispatch?: string | null;
  created_at?: string;
};
type Quotation = { id: number; quote_number?: string; status?: string; total?: number | null; enquiry_id?: number | null };
type Event = { id: number; stage: string; note?: string | null; created_at?: string };
type Approval = { id: number; status: string; version?: number; file_path?: string | null; feedback?: string | null; created_at?: string };
type FollowUp = { id: number; enquiry_id: number; due_at: string; channel?: string; note?: string | null; done: boolean; overdue?: boolean };

const ORDER_STATUSES = ["confirmed", "artwork_pending", "artwork_approved", "in_production", "ready", "dispatched", "delivered", "cancelled"];

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { headers: { "Content-Type": "application/json" }, ...init });
  const json = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status}).`);
  return json;
}

export default function OpsManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const [quotationToOrder, setQuotationToOrder] = useState("");
  const [stage, setStage] = useState("in_production");
  const [stageNote, setStageNote] = useState("");
  const [artworkPath, setArtworkPath] = useState("");
  const [followEnquiry, setFollowEnquiry] = useState("");
  const [followDue, setFollowDue] = useState("");
  const [followNote, setFollowNote] = useState("");

  const report = (err: unknown) => {
    setFailed(true);
    setNotice(err instanceof Error ? err.message : "Request failed.");
  };

  const loadDetails = useCallback(async (orderId: number) => {
    try {
      const [ev, ap] = await Promise.all([
        api<{ events: Event[] }>(`/api/admin/production?order_id=${orderId}`),
        api<{ approvals: Approval[] }>(`/api/admin/artwork?order_id=${orderId}`),
      ]);
      setEvents(ev.events || []);
      setApprovals(ap.approvals || []);
    } catch (err) {
      report(err);
    }
  }, []);

  const load = useCallback(async () => {
    setFailed(false);
    setNotice("");
    const results = await Promise.allSettled([
      api<{ orders: Order[] }>("/api/admin/orders"),
      api<{ quotations: Quotation[] }>("/api/admin/quotations"),
      api<{ followUps: FollowUp[] }>("/api/admin/follow-ups"),
    ]);
    if (results[0].status === "fulfilled") setOrders(results[0].value.orders || []);
    if (results[1].status === "fulfilled") setQuotations(results[1].value.quotations || []);
    if (results[2].status === "fulfilled") setFollowUps(results[2].value.followUps || []);
    const firstError = results.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
    if (firstError) report(firstError.reason);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (selected) void loadDetails(selected);
  }, [selected, loadDetails]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setFailed(false);
    setNotice("");
    try {
      await fn();
    } catch (err) {
      report(err);
    } finally {
      setBusy(false);
    }
  }

  const selectedOrder = orders.find((o) => o.id === selected);

  return (
    <div>
      {notice && (
        <p className={failed ? "err" : "form-note"} role={failed ? "alert" : "status"} style={{ marginBottom: 16 }}>
          {notice}
        </p>
      )}

      <section className="section-block">
        <h2>Orders</h2>
        <div className="card" style={{ marginBottom: 12, padding: 16 }}>
          <div className="row" style={{ marginTop: 0, alignItems: "flex-end" }}>
            <label style={{ flex: "1 1 260px" }}>
              Create an order from a quotation
              <select value={quotationToOrder} onChange={(e) => setQuotationToOrder(e.target.value)}>
                <option value="">Choose a quotation…</option>
                {quotations.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.quote_number || `#${q.id}`} · {q.status} · ₹{Number(q.total || 0).toLocaleString("en-IN")}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="btn"
              type="button"
              disabled={busy || !quotationToOrder}
              onClick={() =>
                void run(async () => {
                  await api("/api/admin/orders", { method: "POST", body: JSON.stringify({ quotation_id: Number(quotationToOrder) }) });
                  setQuotationToOrder("");
                  setNotice("Order created from the quotation.");
                  await load();
                })
              }
            >
              Create order
            </button>
          </div>
          {quotations.length === 0 && <p className="muted small">No quotations yet. Generate and save one from the quotation rates page.</p>}
        </div>

        {orders.length === 0 ? (
          <p className="muted">No orders yet.</p>
        ) : (
          <div className="card" style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ textAlign: "left", background: "#f4f5f7", color: "#5b6472" }}>
                  <th style={{ padding: 10 }}>Order</th>
                  <th style={{ padding: 10 }}>Enquiry</th>
                  <th style={{ padding: 10 }}>Total</th>
                  <th style={{ padding: 10 }}>Status</th>
                  <th style={{ padding: 10 }}>Tracking</th>
                  <th style={{ padding: 10 }} />
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} style={{ borderBottom: "1px solid #e6e8ee" }}>
                    <td style={{ padding: 8, fontWeight: 700 }}>{o.order_number || `#${o.id}`}</td>
                    <td style={{ padding: 8 }}>{o.enquiry_id ? `#${o.enquiry_id}` : "—"}</td>
                    <td style={{ padding: 8 }}>{o.total_amount === null || o.total_amount === undefined ? "—" : `₹${Number(o.total_amount).toLocaleString("en-IN")}`}</td>
                    <td style={{ padding: 8 }}>
                      <select
                        value={o.status || "confirmed"}
                        disabled={busy}
                        aria-label={`Status for order ${o.id}`}
                        onChange={(e) =>
                          void run(async () => {
                            await api("/api/admin/orders", { method: "PATCH", body: JSON.stringify({ id: o.id, status: e.target.value }) });
                            await load();
                          })
                        }
                        style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #cfd6df", fontSize: 12 }}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: 8 }}>
                      <input
                        defaultValue={o.tracking_ref || ""}
                        aria-label={`Tracking reference for order ${o.id}`}
                        onBlur={(e) => {
                          const value = e.target.value.trim();
                          if (value === (o.tracking_ref || "")) return;
                          void run(async () => {
                            await api("/api/admin/orders", { method: "PATCH", body: JSON.stringify({ id: o.id, tracking_ref: value }) });
                            await load();
                          });
                        }}
                        style={{ width: 130, padding: "4px 8px", borderRadius: 6, border: "1px solid #cfd6df", fontSize: 12 }}
                      />
                    </td>
                    <td style={{ padding: 8 }}>
                      <button className="btn btn-small o" type="button" onClick={() => setSelected(selected === o.id ? null : o.id)}>
                        {selected === o.id ? "Close" : "Production & artwork"}
                      </button>{" "}
                      <DeleteButton
                        endpoint="/api/admin/orders"
                        id={o.id}
                        confirmText={`Delete order ${o.order_number || `#${o.id}`}? This cannot be undone.`}
                        onDeleted={() => {
                          if (selected === o.id) setSelected(null);
                          void load();
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {selectedOrder && (
          <div className="split" style={{ marginTop: 16 }}>
            <div className="card" style={{ padding: 16 }}>
              <h3 style={{ marginTop: 0 }}>Production history · {selectedOrder.order_number || `#${selectedOrder.id}`}</h3>
              {events.length === 0 ? (
                <p className="muted small">No production events yet.</p>
              ) : (
                <ol style={{ margin: "0 0 12px 1.2em", padding: 0 }}>
                  {events.map((e) => (
                    <li key={e.id}>
                      <strong>{e.stage}</strong>
                      {e.note ? ` — ${e.note}` : ""}{" "}
                      <span className="muted small">{e.created_at ? new Date(e.created_at).toLocaleString("en-IN") : ""}</span>
                    </li>
                  ))}
                </ol>
              )}
              <div className="form" style={{ gap: 10 }}>
                <label>
                  Stage
                  <select value={stage} onChange={(e) => setStage(e.target.value)}>
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Note
                  <input value={stageNote} onChange={(e) => setStageNote(e.target.value)} placeholder="Optional note" />
                </label>
                <button
                  className="btn"
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await api("/api/admin/production", { method: "POST", body: JSON.stringify({ order_id: selectedOrder.id, stage, note: stageNote }) });
                      await api("/api/admin/orders", { method: "PATCH", body: JSON.stringify({ id: selectedOrder.id, status: stage }) }).catch(() => null);
                      setStageNote("");
                      setNotice("Production event added.");
                      await loadDetails(selectedOrder.id);
                      await load();
                    })
                  }
                >
                  Add production event
                </button>
              </div>
            </div>

            <div className="card" style={{ padding: 16 }}>
              <h3 style={{ marginTop: 0 }}>Artwork approvals</h3>
              {approvals.length === 0 ? (
                <p className="muted small">No artwork approval requests yet.</p>
              ) : (
                <ul style={{ margin: "0 0 12px 1.2em", padding: 0 }}>
                  {approvals.map((a) => (
                    <li key={a.id} style={{ marginBottom: 8 }}>
                      <strong>v{a.version ?? 1}</strong> · {a.status}{" "}
                      {a.file_path && <span className="muted small">{a.file_path}</span>}
                      {a.status === "pending" && (
                        <span>
                          {" "}
                          <button
                            className="btn btn-small"
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void run(async () => {
                                await api("/api/admin/artwork", { method: "PATCH", body: JSON.stringify({ id: a.id, status: "approved" }) });
                                setNotice(`Artwork v${a.version ?? 1} approved.`);
                                await loadDetails(selectedOrder.id);
                              })
                            }
                          >
                            Approve
                          </button>{" "}
                          <button
                            className="btn btn-small o"
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void run(async () => {
                                await api("/api/admin/artwork", { method: "PATCH", body: JSON.stringify({ id: a.id, status: "rejected", feedback: "Rejected by admin" }) });
                                setNotice(`Artwork v${a.version ?? 1} rejected.`);
                                await loadDetails(selectedOrder.id);
                              })
                            }
                          >
                            Reject
                          </button>
                        </span>
                      )}{" "}
                      <DeleteButton
                        endpoint="/api/admin/artwork"
                        id={a.id}
                        onDeleted={() => {
                          if (selectedOrder) void loadDetails(selectedOrder.id);
                        }}
                      />
                    </li>
                  ))}
                </ul>
              )}
              <div className="form" style={{ gap: 10 }}>
                <label>
                  Artwork file path (optional)
                  <input value={artworkPath} onChange={(e) => setArtworkPath(e.target.value)} placeholder="e.g. quotes/design-v2.pdf" />
                </label>
                <button
                  className="btn"
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await api("/api/admin/artwork", { method: "POST", body: JSON.stringify({ order_id: selectedOrder.id, file_path: artworkPath, version: approvals.length + 1 }) });
                      setArtworkPath("");
                      setNotice("Artwork approval requested.");
                      await loadDetails(selectedOrder.id);
                    })
                  }
                >
                  Request approval
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="section-block">
        <h2>Follow-ups</h2>
        <div className="card" style={{ padding: 16, marginBottom: 12 }}>
          <div className="form-grid">
            <label>
              Enquiry id
              <input inputMode="numeric" value={followEnquiry} onChange={(e) => setFollowEnquiry(e.target.value)} placeholder="e.g. 12" />
            </label>
            <label>
              Due date
              <input type="date" value={followDue} onChange={(e) => setFollowDue(e.target.value)} />
            </label>
            <label className="full">
              Note
              <input value={followNote} onChange={(e) => setFollowNote(e.target.value)} placeholder="Optional note" />
            </label>
          </div>
          <button
            className="btn"
            type="button"
            style={{ marginTop: 12 }}
            disabled={busy || !followEnquiry || !followDue}
            onClick={() =>
              void run(async () => {
                await api("/api/admin/follow-ups", { method: "POST", body: JSON.stringify({ enquiry_id: Number(followEnquiry), due_at: followDue, note: followNote }) });
                setFollowEnquiry("");
                setFollowDue("");
                setFollowNote("");
                setNotice("Follow-up scheduled.");
                await load();
              })
            }
          >
            Schedule follow-up
          </button>
        </div>
        {followUps.length === 0 ? (
          <p className="muted">No follow-ups scheduled.</p>
        ) : (
          <ul className="card" style={{ padding: "12px 20px" }}>
            {followUps.map((f) => (
              <li key={f.id} style={{ marginBottom: 8 }}>
                <label className="chk">
                  <input
                    type="checkbox"
                    checked={f.done}
                    disabled={busy}
                    onChange={(e) =>
                      void run(async () => {
                        await api("/api/admin/follow-ups", { method: "PATCH", body: JSON.stringify({ id: f.id, done: e.target.checked }) });
                        await load();
                      })
                    }
                  />{" "}
                  Enquiry #{f.enquiry_id} · due {f.due_at} {f.overdue ? "· OVERDUE" : ""} {f.note ? `· ${f.note}` : ""}
                </label>{" "}
                <DeleteButton endpoint="/api/admin/follow-ups" id={f.id} onDeleted={() => void load()} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
