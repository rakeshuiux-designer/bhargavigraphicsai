import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import AdminTable from "@/components/AdminTable";
import { isAuthorizedHeader } from "@/lib/admin-auth";
import { fetchEnquiries } from "@/lib/admin-data";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  // Middleware already guards /admin; this is defence in depth at the page level.
  const requestHeaders = await headers();
  if (!isAuthorizedHeader(requestHeaders.get("authorization"))) {
    return (
      <div className="sec">
        <div className="wrap">
          <h1>Authentication required</h1>
          <p className="muted">Reload and sign in with the admin credentials to view the dashboard.</p>
        </div>
      </div>
    );
  }

  const { rows, error } = await fetchEnquiries();
  const configured = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY);

  return (
    <div className="sec">
      <div className="wrap">
        <div className="section-head" style={{ marginBottom: 24 }}>
          <p className="eyebrow">Admin Dashboard</p>
          <h1>Enquiry &amp; Attribution Dashboard</h1>
          <p className="muted">Track enquiry source, lead quality, and conversion for Bhargavi Graphics.</p>
          <p className="row" style={{ marginTop: 12 }}>
            <Link className="btn btn-small o" href="/admin/customers">Customers</Link>
            <Link className="btn btn-small o" href="/admin/rates">Quotation rates</Link>
            <Link className="btn btn-small o" href="/admin/quotations">Quotations</Link>
            <Link className="btn btn-small o" href="/admin/operations">Operations</Link>
            <Link className="btn btn-small o" href="/admin/settings">Settings</Link>
          </p>
        </div>

        {!configured && (
          <p className="err" style={{ fontSize: 13, marginBottom: 16 }}>
            ⚠ Supabase not configured. Set SUPABASE_URL and SUPABASE_SERVICE_KEY in the environment to view and manage enquiries.
          </p>
        )}
        {configured && error && (
          <p className="err" style={{ fontSize: 13, marginBottom: 16 }}>
            ⚠ {error}
          </p>
        )}

        <AdminTable enquiries={rows} />

        <p className="muted small" style={{ marginTop: 16 }}>
          Tip: Prioritise <strong>high</strong> quality leads — these are bulk-printing enquiries with complete specs, quantity, and often a design file attached.
        </p>
      </div>
    </div>
  );
}
