import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { isAuthorizedHeader } from "@/lib/admin-auth";
import { products } from "@/lib/products";
import { loadRateCard } from "@/lib/rate-card";
import RateCardEditor from "@/components/RateCardEditor";
import QuoteCalculator from "@/components/QuoteCalculator";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Admin - Quotation Rates",
  robots: { index: false, follow: false },
};

export default async function AdminRatesPage() {
  const requestHeaders = await headers();
  if (!isAuthorizedHeader(requestHeaders.get("authorization"))) {
    return (
      <div className="sec">
        <div className="wrap">
          <h1>Authentication required</h1>
          <p className="muted">Reload and sign in with the admin credentials to manage quotation rates.</p>
        </div>
      </div>
    );
  }

  const loaded = await loadRateCard();
  const services = products.map((p) => ({ slug: p.slug, name: p.name }));

  return (
    <div className="sec">
      <div className="wrap">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/admin">Admin</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Quotation rates</span>
        </nav>
        <h1>Quotation Engine</h1>
        <p className="muted">
          Edit the rate card below and save it. Nothing is shown to customers until you mark it confirmed and a
          quotation is generated from it.
        </p>

        <RateCardEditor
          initialCard={loaded.card}
          services={services}
          source={loaded.source}
          warning={loaded.warning}
        />

        <QuoteCalculator rateCard={loaded.card} services={services} />
      </div>
    </div>
  );
}
