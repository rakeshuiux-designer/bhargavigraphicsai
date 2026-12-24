import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { isAuthorizedHeader } from "@/lib/admin-auth";
import { fetchEnquiries, groupCustomers } from "@/lib/admin-data";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Admin - Customers",
  robots: { index: false, follow: false },
};

export default async function AdminCustomersPage() {
  const requestHeaders = await headers();
  if (!isAuthorizedHeader(requestHeaders.get("authorization"))) {
    return (
      <div className="sec">
        <div className="wrap">
          <h1>Authentication required</h1>
          <p className="muted">Reload and sign in with the admin credentials to view customers.</p>
        </div>
      </div>
    );
  }

  const { rows, error } = await fetchEnquiries();
  const customers = groupCustomers(rows);

  return (
    <div className="sec">
      <div className="wrap">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/admin">Admin</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Customers</span>
        </nav>
        <h1>Customers</h1>
        <p className="muted">
          {customers.length} customer{customers.length === 1 ? "" : "s"} grouped from {rows.length} enquiries by mobile
          number (or email). No separate customer records are stored yet.
        </p>
        {error && <p className="err">{error}</p>}

        <div className="card" style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: "left", background: "#f4f5f7", color: "#5b6472" }}>
                <th style={{ padding: 10 }}>Customer</th>
                <th style={{ padding: 10 }}>Contact</th>
                <th style={{ padding: 10 }}>Enquiries</th>
                <th style={{ padding: 10 }}>Statuses</th>
                <th style={{ padding: 10 }}>Last enquiry</th>
                <th style={{ padding: 10 }}>Revenue (₹)</th>
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 24, textAlign: "center", color: "#5b6472" }}>
                    No customers yet.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.key} style={{ borderBottom: "1px solid #e6e8ee", verticalAlign: "top" }}>
                    <td style={{ padding: 8 }}>
                      <div style={{ fontWeight: 700 }}>{c.name}</div>
                      {c.company && <div className="small muted">{c.company}</div>}
                    </td>
                    <td style={{ padding: 8 }}>
                      <div className="small"><a href={`tel:${c.mobile}`}>{c.mobile}</a></div>
                      {c.email && <div className="small"><a href={`mailto:${c.email}`}>{c.email}</a></div>}
                    </td>
                    <td style={{ padding: 8 }}>{c.enquiries}</td>
                    <td style={{ padding: 8 }}>{c.statuses.join(", ")}</td>
                    <td style={{ padding: 8, color: "#5b6472", whiteSpace: "nowrap" }}>
                      {new Date(c.lastAt).toLocaleDateString("en-IN")}
                    </td>
                    <td style={{ padding: 8 }}>{c.revenue.toLocaleString("en-IN")}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
