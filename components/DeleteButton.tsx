"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  endpoint: string;
  id: number;
  label?: string;
  confirmText?: string;
  onDeleted?: () => void;
};

/** Small confirmed-delete control for admin records. */
export default function DeleteButton({ endpoint, id, label = "Delete", confirmText = "Delete this record? This cannot be undone.", onDeleted }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(endpoint, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error || `Delete failed (${res.status}).`);
      }
      if (onDeleted) onDeleted();
      else router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span>
      <button type="button" className="btn btn-small o" onClick={() => void remove()} disabled={busy}>
        {busy ? "Deleting…" : label}
      </button>
      {error && (
        <span className="muted small" style={{ marginLeft: 6 }} role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
