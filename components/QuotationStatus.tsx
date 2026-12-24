"use client";

import { useState } from "react";

const STATUSES = ["draft", "sent", "accepted", "rejected", "expired"];

export default function QuotationStatus({ id, status }: { id: number; status: string }) {
  const [value, setValue] = useState(status);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  async function update(next: string) {
    setValue(next);
    setSaving(true);
    setNotice("");
    try {
      const res = await fetch("/api/admin/quotations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: next }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Update failed.");
      setNotice("Saved");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <span>
      <select
        value={value}
        onChange={(e) => void update(e.target.value)}
        disabled={saving}
        aria-label={`Status for quotation ${id}`}
        style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #cfd6df", fontSize: 12 }}
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      {notice && <span className="muted small" style={{ marginLeft: 6 }}>{notice}</span>}
    </span>
  );
}
