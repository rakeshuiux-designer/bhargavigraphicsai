import type { ReactNode } from "react";
import { SITE } from "@/lib/config";

type Props = {
  title: string;
  updated: string;
  eyebrow?: string;
  children: ReactNode;
};

/** Shared shell for the legal/policy pages (server component). */
export default function LegalPage({ title, updated, eyebrow = "Policies", children }: Props) {
  return (
    <div className="sec">
      <div className="wrap narrow">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="muted small">Last updated: {updated}</p>
        <div className="card content-card article-body" style={{ padding: 28 }}>
          {children}
        </div>
        <p className="muted small" style={{ marginTop: 16 }}>
          Questions about this policy? Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call{" "}
          <a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a>.
        </p>
      </div>
    </div>
  );
}
