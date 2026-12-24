import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { isAuthorizedHeader } from "@/lib/admin-auth";
import { fetchEnquiries } from "@/lib/admin-data";
import { listOps } from "@/lib/ops";
import { QuotationEditor } from "@/components/QuotationTools";
import { SITE } from "@/lib/config";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Admin - Quotation",
  robots: { index: false, follow: false },
};

type Quotation = {
  id: number;
  quote_number: string | null;
  status: string;
  total: number | null;
  subtotal: number | null;
  valid_until: string | null;
  notes: string | null;
  enquiry_id: number | null;
  created_at: string;
};

const inr = (n: number | null) => (n === null ? "To be confirmed" : `₹${Number(n).toLocaleString("en-IN")}`);
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function QuotationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const requestHeaders = await headers();
  if (!isAuthorizedHeader(requestHeaders.get("authorization"))) {
    return (
      <div className="sec">
        <div className="wrap">
          <h1>Authentication required</h1>
          <p className="muted">Reload and sign in with the admin credentials to view this quotation.</p>
        </div>
      </div>
    );
  }

  const { id } = await params;
  const quoteId = Number(id);
  if (!Number.isInteger(quoteId) || quoteId <= 0) notFound();

  const r = await listOps<Quotation[]>("quotations", `id=eq.${quoteId}&select=*&limit=1`);
  if (!r.ok || !r.data[0]) notFound();
  const quotation = r.data[0];

  const { rows } = await fetchEnquiries();
  const enquiry = quotation.enquiry_id ? rows.find((row) => row.id === quotation.enquiry_id) : undefined;

  const waNumber = enquiry ? `91${(enquiry.whatsapp || enquiry.mobile || "").replace(/[^0-9]/g, "").slice(-10)}` : "";
  const waText = encodeURIComponent(
    [
      `Hello ${enquiry?.name || ""}, this is ${SITE.name}.`,
      `Your quotation ${quotation.quote_number || `#${quotation.id}`} is ${inr(quotation.total)}.`,
      quotation.valid_until ? `It is valid until ${fmt(quotation.valid_until)}.` : "",
      "Please reply to confirm or ask any questions.",
    ]
      .filter(Boolean)
      .join("\n"),
  );
  const waShare = waNumber.length === 12 ? `https://wa.me/${waNumber}?text=${waText}` : `https://wa.me/919441230700?text=${waText}`;

  return (
    <div className="sec">
      <div className="wrap narrow">
        <nav className="crumb no-print" aria-label="Breadcrumb">
          <Link href="/admin">Admin</Link>
          <span aria-hidden="true">/</span>
          <Link href="/admin/quotations">Quotations</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{quotation.quote_number || `#${quotation.id}`}</span>
        </nav>

        <article className="card quotation-doc" id="quotation-doc">
          <div className="quotation-head">
            <div>
              <div className="quotation-brand">{SITE.name}</div>
              <p className="small muted" style={{ margin: 0 }}>
                Hyderabad, Telangana, India
                <br />
                {SITE.phoneDisplay} · {SITE.email}
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="quotation-title">QUOTATION</div>
              <p className="small" style={{ margin: 0 }}>
                {quotation.quote_number || `#${quotation.id}`}
                <br />
                Date: {fmt(quotation.created_at)}
                <br />
                Valid until: {fmt(quotation.valid_until)}
              </p>
            </div>
          </div>

          <h2>Customer</h2>
          {enquiry ? (
            <p className="small">
              <strong>{enquiry.name}</strong>
              {enquiry.company ? ` · ${enquiry.company}` : ""}
              <br />
              {enquiry.mobile}
              {enquiry.email ? ` · ${enquiry.email}` : ""}
              <br />
              Delivery location: {enquiry.location}
            </p>
          ) : (
            <p className="muted small">No linked enquiry.</p>
          )}

          <h2>Requirement</h2>
          {enquiry ? (
            <table className="quotation-table">
              <tbody>
                <tr><th>Product(s)</th><td>{enquiry.products}</td></tr>
                <tr><th>Quantity</th><td>{enquiry.quantity}</td></tr>
                {enquiry.size && <tr><th>Size</th><td>{enquiry.size}</td></tr>}
                {enquiry.material && <tr><th>Material</th><td>{enquiry.material}</td></tr>}
                {enquiry.colour && <tr><th>Colour</th><td>{enquiry.colour}</td></tr>}
                {enquiry.finishing && <tr><th>Finishing</th><td>{enquiry.finishing}</td></tr>}
              </tbody>
            </table>
          ) : (
            <p className="muted small">See the linked enquiry for specifications.</p>
          )}

          <h2>Amount</h2>
          <p className="quotation-total">{inr(quotation.total)}</p>

          {quotation.notes && (
            <>
              <h2>Terms</h2>
              <p className="small" style={{ whiteSpace: "pre-wrap" }}>{quotation.notes}</p>
            </>
          )}

          <p className="muted small" style={{ marginTop: 24 }}>
            This is a quotation, not a tax invoice. Minimum order quantity varies depending on the product and
            specifications. Pricing depends on quantity, material, GSM, size, printing and finishing requirements.
            Production and delivery timelines are confirmed in the quotation.
          </p>
        </article>

        <div className="row no-print">
          <a className="btn g" href={waShare} target="_blank" rel="noopener noreferrer">
            Share on WhatsApp
          </a>
          <a className="btn o" href={`tel:${enquiry?.mobile || SITE.phone}`}>
            Call customer
          </a>
        </div>

        <QuotationEditor
          quotation={{
            id: quotation.id,
            status: quotation.status,
            total: quotation.total,
            valid_until: quotation.valid_until,
            notes: quotation.notes,
          }}
        />
      </div>
    </div>
  );
}
