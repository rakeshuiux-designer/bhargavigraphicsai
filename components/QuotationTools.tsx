"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type EnquiryOption = { id: number; name: string; products: string; mobile: string };

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
  const json = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status}).`);
  return json;
}

export function NewQuotationForm({ enquiries, defaultEnquiry }: { enquiries: EnquiryOption[]; defaultEnquiry?: string }) {
  const router = useRouter();
  const [enquiryId, setEnquiryId] = useState(defaultEnquiry || "");
  const [total, setTotal] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [notes, setNotes] = useState("");
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      const json = await call<{ quotation?: { id?: number } }>("/api/admin/quotations", {
        method: "POST",
        body: JSON.stringify({
          enquiry_id: Number(enquiryId),
          total: total === "" ? null : Number(total),
          valid_until: validUntil || null,
          notes,
        }),
      });
      if (json.quotation?.id) router.push(`/admin/quotations/${json.quotation.id}`);
      else setNotice("Quotation created.");
    } catch (err) {
      setFailed(true);
      setNotice(err instanceof Error ? err.message : "Could not create the quotation.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card form" style={{ marginBottom: 20 }} id="new">
      <h2 style={{ margin: 0 }}>New manual quotation</h2>
      <p className="muted small" style={{ margin: 0 }}>
        You enter the amount yourself - nothing is calculated automatically.
      </p>
      <div className="form-grid">
        <label className="full">
          Enquiry
          <select value={enquiryId} onChange={(e) => setEnquiryId(e.target.value)}>
            <option value="">Choose an enquiry…</option>
            {enquiries.map((e) => (
              <option key={e.id} value={e.id}>
                #{e.id} · {e.name} · {e.products} · {e.mobile}
              </option>
            ))}
          </select>
        </label>
        <label>
          Amount (₹)
          <input inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} placeholder="Your quoted amount" />
        </label>
        <label>
          Valid until
          <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
        </label>
        <label className="full">
          Terms / notes
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Payment terms, delivery, exclusions…" />
        </label>
      </div>
      {notice && (
        <p className={failed ? "err" : "form-note"} role={failed ? "alert" : "status"}>
          {notice}
        </p>
      )}
      <button className="btn" type="button" onClick={() => void create()} disabled={busy || !enquiryId}>
        {busy ? "Creating…" : "Create quotation"}
      </button>
    </div>
  );
}

export function QuotationEditor({
  quotation,
}: {
  quotation: { id: number; status: string; total: number | null; valid_until: string | null; notes: string | null };
}) {
  const router = useRouter();
  const [status, setStatus] = useState(quotation.status);
  const [total, setTotal] = useState(quotation.total === null ? "" : String(quotation.total));
  const [validUntil, setValidUntil] = useState(quotation.valid_until || "");
  const [notes, setNotes] = useState(quotation.notes || "");
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");

  async function save() {
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      await call("/api/admin/quotations", {
        method: "PATCH",
        body: JSON.stringify({
          id: quotation.id,
          status,
          total: total === "" ? undefined : Number(total),
          valid_until: validUntil,
          notes,
        }),
      });
      setNotice("Quotation saved.");
      router.refresh();
    } catch (err) {
      setFailed(true);
      setNotice(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  }

  async function createOrder() {
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      const json = await call<{ order?: { order_number?: string } }>("/api/admin/orders", {
        method: "POST",
        body: JSON.stringify({ quotation_id: quotation.id }),
      });
      setOrderNumber(json.order?.order_number || "created");
      setNotice("Order created from this quotation.");
    } catch (err) {
      setFailed(true);
      setNotice(err instanceof Error ? err.message : "Could not create the order.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card form no-print" style={{ marginTop: 20 }}>
      <h2 style={{ margin: 0 }}>Edit quotation</h2>
      <div className="form-grid">
        <label>
          Amount (₹)
          <input inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} />
        </label>
        <label>
          Valid until
          <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {["draft", "sent", "accepted", "rejected", "expired"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="full">
          Terms / notes
          <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </div>
      {notice && (
        <p className={failed ? "err" : "form-note"} role={failed ? "alert" : "status"}>
          {notice}
        </p>
      )}
      <div className="form-actions">
        <button className="btn" type="button" onClick={() => void save()} disabled={busy}>
          {busy ? "Saving…" : "Save quotation"}
        </button>
        <button className="btn o" type="button" onClick={() => window.print()}>
          Print / Save as PDF
        </button>
        <button className="btn o" type="button" onClick={() => void createOrder()} disabled={busy || Boolean(orderNumber)}>
          {orderNumber ? `Order ${orderNumber}` : "Convert to order"}
        </button>
      </div>
    </div>
  );
}
