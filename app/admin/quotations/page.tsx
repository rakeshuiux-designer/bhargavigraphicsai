import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { isAuthorizedHeader } from "@/lib/admin-auth";
import { fetchEnquiries } from "@/lib/admin-data";
import { listOps } from "@/lib/ops";
import QuotationStatus from "@/components/QuotationStatus";
import DeleteButton from "@/components/DeleteButton";
import { NewQuotationForm } from "@/components/QuotationTools";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Admin - Quotations",
  robots: { index: false, follow: false },
};

type Quotation = {
  id: number;
  quote_number: string | null;
  status: string;
  total: number | null;
  enquiry_id: number | null;
  created_at: string;
};

export default async function AdminQuotationsPage({
  searchParams,
}: {
  searchParams: Promise<{ enquiry?: string }>;
}) {
  const requestHeaders = await headers();
  if (!isAuthorizedHeader(requestHeaders.get("authorization"))) {
    return (
      <div className="sec">
        <div className="wrap">
          <h1>Authentication required</h1>
          <p className="muted">Reload and sign in with the admin credentials to manage quotations.</p>
        </div>
      </div>
    );
  }

  const [{ enquiry }, { rows }, r] = await Promise.all([
    searchParams,
    fetchEnquiries(),
    listOps<Quotation[]>("quotations", "order=created_at.desc&limit=200"),
  ]);

  const enquiryOptions = rows.map((row) => ({ id: row.id, name: row.name, products: row.products, mobile: row.mobile }));

  return (
    <div className="sec">
      <div className="wrap">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/admin">Admin</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Quotations</span>
        </nav>
        <h1>Quotations</h1>
        <p className="muted">
          You calculate the amount and send it to the customer. The system stores the quotation, generates the document
          and tracks its status.
        </p>

        <NewQuotationForm enquiries={enquiryOptions} defaultEnquiry={enquiry} />

        {!r.ok ? (
          <p className="form-note">{r.error}</p>
        ) : r.data.length === 0 ? (
          <p className="muted">No quotations saved yet.</p>
        ) : (
          <div className="card" style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ textAlign: "left", background: "#f4f5f7", color: "#5b6472" }}>
                  <th style={{ padding: 10 }}>Quote</th>
                  <th style={{ padding: 10 }}>Enquiry</th>
                  <th style={{ padding: 10 }}>Amount</th>
                  <th style={{ padding: 10 }}>Status</th>
                  <th style={{ padding: 10 }}>Created</th>
                  <th style={{ padding: 10 }} />
                </tr>
              </thead>
              <tbody>
                {r.data.map((q) => (
                  <tr key={q.id} style={{ borderBottom: "1px solid #e6e8ee", verticalAlign: "top" }}>
                    <td style={{ padding: 8, fontWeight: 700 }}>{q.quote_number || `#${q.id}`}</td>
                    <td style={{ padding: 8 }}>{q.enquiry_id ? `#${q.enquiry_id}` : "—"}</td>
                    <td style={{ padding: 8 }}>{q.total === null ? "—" : `₹${Number(q.total).toLocaleString("en-IN")}`}</td>
                    <td style={{ padding: 8 }}>
                      <QuotationStatus id={q.id} status={q.status} />
                    </td>
                    <td style={{ padding: 8, color: "#5b6472", whiteSpace: "nowrap" }}>
                      {new Date(q.created_at).toLocaleDateString("en-IN")}
                    </td>
                    <td style={{ padding: 8 }}>
                      <Link className="btn btn-small o" href={`/admin/quotations/${q.id}`}>
                        Open
                      </Link>{" "}
                      <DeleteButton
                        endpoint="/api/admin/quotations"
                        id={q.id}
                        confirmText={`Delete quotation ${q.quote_number || `#${q.id}`}? This cannot be undone.`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
