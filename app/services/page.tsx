import Link from "next/link";
import type { Metadata } from "next";
import { products, faqs } from "@/lib/products";
import { SITE, PRODUCTION_PARTNER_NOTE, waLink } from "@/lib/config";
import { BUSINESS_ID, WEBSITE_ID } from "@/lib/schema";
import ServiceGroups from "@/components/ServiceGroups";

export const metadata: Metadata = {
  title: "Printing & Packaging Services in Hyderabad",
  description:
    "Explore 18 printing and packaging services from Bhargavi Graphics in six categories for businesses in Hyderabad, Andhra Pradesh and Telangana. Request a quotation.",
  alternates: { canonical: "/services" },
  openGraph: {
    title: `Printing & Packaging Services in Hyderabad | ${SITE.name}`,
    description:
      "Packaging, commercial print, stationery, healthcare print, signage and promotional printing — 18 services in six categories. Request a quotation.",
    url: `${SITE.url}/services`,
    images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: `${SITE.name} — printing services` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Printing & Packaging Services in Hyderabad | ${SITE.name}`,
    description: "Packaging, commercial print, stationery, healthcare print, signage and promotional printing — 18 services in six categories.",
    images: ["/og-default.jpg"],
  },
};

const ldItemList = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "@id": `${SITE.url}/services#page`,
  name: "Printing & Packaging Services",
  url: `${SITE.url}/services`,
  description: "All printing and packaging services offered by Bhargavi Graphics, grouped into six categories.",
  isPartOf: { "@id": WEBSITE_ID },
  about: { "@id": BUSINESS_ID },
  mainEntity: {
    "@type": "ItemList",
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: p.name,
      url: `${SITE.url}/${p.slug}`,
    })),
  },
};

const ldFAQ = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map(([q, a]) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};

const ldBreadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
    { "@type": "ListItem", position: 2, name: "Services", item: `${SITE.url}/services` },
  ],
};

export default function ServicesPage() {
  return (
    <div className="sec">
      <div className="wrap">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Services</span>
        </nav>
        <div className="page-hero">
          <p className="eyebrow">Our services</p>
          <h1>Printing &amp; Packaging Services</h1>
          <p className="lead">
            {products.length} printing and packaging services for businesses, manufacturers and brands — grouped into six
            categories. Serving customers across {SITE.serviceArea}, with our base in Hyderabad.
          </p>
          <p className="muted small">{PRODUCTION_PARTNER_NOTE}</p>
          <div className="row">
            <Link className="btn" href="/request-a-quote">Request a Quote</Link>
            <a className="btn g" href={waLink()} target="_blank" rel="noopener noreferrer">WhatsApp Us</a>
          </div>
        </div>

        <ServiceGroups categoryLevel={2} serviceLevel={3} />

        <section className="section-block">
          <h2>Frequently asked questions</h2>
          <div className="faq-list">
            {faqs.map(([q, a]) => (
              <details key={q} className="card faq-item">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="section-block">
          <div className="card cta-inline">
            <div>
              <h2>Have a printing requirement?</h2>
              <p className="muted">Share your product, quantity, size and delivery location — we will confirm the right option and quotation.</p>
            </div>
            <div className="row">
              <Link className="btn" href="/request-a-quote">Request a Quote</Link>
              <a className="btn o" href={`tel:${SITE.phone}`}>Call {SITE.phoneDisplay}</a>
            </div>
          </div>
        </section>

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldItemList) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldBreadcrumb) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldFAQ) }} />
      </div>
    </div>
  );
}
