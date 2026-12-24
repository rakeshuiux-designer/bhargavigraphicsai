import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { isAuthorizedHeader } from "@/lib/admin-auth";
import { listOps } from "@/lib/ops";
import rateCardJson from "@/data/rate-card.json";
import type { RateCard } from "@/lib/pricing";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Admin - Settings",
  robots: { index: false, follow: false },
};

const ENV_GROUPS: { title: string; names: string[] }[] = [
  { title: "Core", names: ["SUPABASE_URL", "SUPABASE_SERVICE_KEY", "ADMIN_USER", "ADMIN_PASSWORD"] },
  {
    title: "Public contact",
    names: ["NEXT_PUBLIC_SITE_URL", "NEXT_PUBLIC_EMAIL", "NEXT_PUBLIC_WHATSAPP", "NEXT_PUBLIC_PHONE", "NEXT_PUBLIC_PHONE_DISPLAY"],
  },
  { title: "Notifications (optional)", names: ["RESEND_API_KEY", "NOTIFY_EMAIL"] },
  { title: "Assistant LLM (optional)", names: ["ASSISTANT_API_KEY", "ASSISTANT_BASE_URL", "ASSISTANT_MODEL"] },
];

export default async function AdminSettingsPage() {
  const requestHeaders = await headers();
  if (!isAuthorizedHeader(requestHeaders.get("authorization"))) {
    return (
      <div className="sec">
        <div className="wrap">
          <h1>Authentication required</h1>
          <p className="muted">Reload and sign in with the admin credentials to view settings.</p>
        </div>
      </div>
    );
  }

  const card = rateCardJson as RateCard;
  const configuredServices = Object.keys(card.services).length;
  const ops = await listOps<{ key: string }[]>("app_settings", "select=key&limit=1");

  return (
    <div className="sec">
      <div className="wrap">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/admin">Admin</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Settings</span>
        </nav>
        <h1>Configuration status</h1>
        <p className="muted">Shows whether each setting is present. Values, keys and passwords are never displayed.</p>

        {ENV_GROUPS.map((group) => (
          <section className="section-block" key={group.title}>
            <h2>{group.title}</h2>
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <tbody>
                  {group.names.map((name) => {
                    const set = Boolean(process.env[name]);
                    return (
                      <tr key={name} style={{ borderBottom: "1px solid #e6e8ee" }}>
                        <td style={{ padding: 10, fontFamily: "monospace" }}>{name}</td>
                        <td style={{ padding: 10, textAlign: "right", fontWeight: 700, color: set ? "#1f6a45" : "#912018" }}>
                          {set ? "✓ set" : "✗ not set"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        <section className="section-block">
          <h2>Rate card</h2>
          <p>
            {configuredServices} of 18 services configured · wastage{" "}
            {card.defaults.wastagePct === null ? "not set" : `${card.defaults.wastagePct}%`} · margin{" "}
            {card.defaults.marginPct === null ? "not set" : `${card.defaults.marginPct}%`} ·{" "}
            {card.confirmed ? "owner-confirmed" : "not confirmed"}. Manage it on the{" "}
            <Link href="/admin/rates">quotation rates page</Link>.
          </p>
        </section>

        <section className="section-block">
          <h2>Platform operations tables</h2>
          <p>
            {ops.ok
              ? "Installed - orders, quotations, artwork approvals and follow-ups are available."
              : ops.error}{" "}
            {!ops.ok && (
              <>
                The additive migration is prepared at <code>supabase/migrations/20261223000000_platform_ops.sql</code>{" "}
                and has not been applied (owner approval required).
              </>
            )}
          </p>
        </section>
      </div>
    </div>
  );
}
