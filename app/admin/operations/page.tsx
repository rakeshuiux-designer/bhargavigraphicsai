import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { isAuthorizedHeader } from "@/lib/admin-auth";
import { fetchEnquiries } from "@/lib/admin-data";
import { listOps } from "@/lib/ops";
import OpsManager from "@/components/OpsManager";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Admin - Operations",
  robots: { index: false, follow: false },
};

const STAGE_ORDER = [
  "new",
  "artwork_pending",
  "artwork_approved",
  "in_production",
  "ready",
  "dispatched",
  "delivered",
  "cancelled",
];
const DAY = 86_400_000;
const digits = (s: string) => (s || "").replace(/[^0-9]/g, "");

export default async function AdminOperationsPage() {
  const requestHeaders = await headers();
  if (!isAuthorizedHeader(requestHeaders.get("authorization"))) {
    return (
      <div className="sec">
        <div className="wrap">
          <h1>Authentication required</h1>
          <p className="muted">Reload and sign in with the admin credentials to view operations.</p>
        </div>
      </div>
    );
  }

  const { rows, error } = await fetchEnquiries();
  const now = Date.now();
  const active = rows.filter((r) => !["converted", "lost"].includes(r.conversion_status));
  const followUps = active
    .map((r) => ({ ...r, days: Math.floor((now - new Date(r.created_at).getTime()) / DAY) }))
    .filter((r) => r.days >= 3 && ["new", "contacted", "quoted"].includes(r.conversion_status))
    .sort((a, b) => b.days - a.days);
  const artworkQueue = rows.filter((r) => r.file_path && ["new", "artwork_pending"].includes(r.status || "new"));
  const board = STAGE_ORDER.map((stage) => ({
    stage,
    items: rows.filter((r) => (r.status || "new") === stage),
  })).filter((g) => g.items.length > 0);

  const ops = await listOps<{ id: number; order_number?: string; status?: string }[]>("orders", "select=id,order_number,status&limit=50");

  return (
    <div className="sec">
      <div className="wrap">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/admin">Admin</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Operations</span>
        </nav>
        <h1>Operations</h1>
        <p className="muted">
          Pipeline, follow-ups, artwork and production, derived from the enquiries table. Orders and quotations use the
          prepared platform tables.
        </p>
        {error && <p className="err">{error}</p>}

        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 16, margin: "20px 0" }}>
          {[
            { label: "Active enquiries", value: active.length },
            { label: "Follow-ups due (3+ days)", value: followUps.length },
            { label: "Artwork to review", value: artworkQueue.length },
            { label: "Orders table", value: ops.ok ? `${(ops.data || []).length} rows` : "not enabled" },
          ].map((k) => (
            <div className="card" key={k.label} style={{ padding: 16 }}>
              <div className="muted small">{k.label}</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#14213d" }}>{k.value}</div>
            </div>
          ))}
        </div>

        {!ops.ok && (
          <p className="form-note" style={{ marginBottom: 20 }}>
            {ops.error} Until then, orders, quotations, artwork approvals and follow-up records are tracked through the
            enquiries table (pipeline status, production stage and revenue fields).
          </p>
        )}

        <OpsManager />

        <section className="section-block">
          <h2>Follow-ups due</h2>
          {followUps.length === 0 ? (
            <p className="muted">No follow-ups due.</p>
          ) : (
            <div className="card" style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: "left", background: "#f4f5f7", color: "#5b6472" }}>
                    <th style={{ padding: 10 }}>Customer</th>
                    <th style={{ padding: 10 }}>Product</th>
                    <th style={{ padding: 10 }}>Status</th>
                    <th style={{ padding: 10 }}>Age</th>
                    <th style={{ padding: 10 }}>Contact</th>
                  </tr>
                </thead>
                <tbody>
                  {followUps.map((r) => (
                    <tr key={r.id} style={{ borderBottom: "1px solid #e6e8ee" }}>
                      <td style={{ padding: 8 }}>{r.name}</td>
                      <td style={{ padding: 8 }}>{r.products}</td>
                      <td style={{ padding: 8 }}>{r.conversion_status}</td>
                      <td style={{ padding: 8 }}>{r.days} days</td>
                      <td style={{ padding: 8 }}>
                        <a href={`tel:${r.mobile}`}>Call</a> ·{" "}
                        <a href={`https://wa.me/91${digits(r.whatsapp || r.mobile).slice(-10)}`} target="_blank" rel="noopener noreferrer">
                          WhatsApp
                        </a>{" "}
                        · <a href={`mailto:${r.email}`}>Email</a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="section-block">
          <h2>Artwork to review</h2>
          {artworkQueue.length === 0 ? (
            <p className="muted">No artwork waiting for approval.</p>
          ) : (
            <ul>
              {artworkQueue.map((r) => (
                <li key={r.id}>
                  <strong>{r.name}</strong> - {r.products} - uploaded file: {r.file_path} (approve by setting the stage to
                  &quot;artwork_approved&quot; in the{" "}
                  <Link href="/admin">enquiries table</Link>)
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="section-block">
          <h2>Production board</h2>
          {board.length === 0 ? (
            <p className="muted">No enquiries yet.</p>
          ) : (
            <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
              {board.map((g) => (
                <div className="card" key={g.stage} style={{ padding: 16 }}>
                  <h3 style={{ margin: "0 0 8px" }}>
                    {g.stage.replace(/_/g, " ")} <span className="muted small">({g.items.length})</span>
                  </h3>
                  <ul style={{ margin: 0, paddingLeft: 18 }}>
                    {g.items.slice(0, 8).map((r) => (
                      <li key={r.id}>
                        {r.name} - {r.products}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        {ops.ok && (ops.data || []).length > 0 && (
          <section className="section-block">
            <h2>Orders</h2>
            <ul>
              {(ops.data || []).map((o) => (
                <li key={o.id}>
                  {o.order_number || `Order #${o.id}`} - {o.status}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
