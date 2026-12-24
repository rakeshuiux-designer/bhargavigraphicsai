import Link from "next/link";
import type { Metadata } from "next";
import PortfolioGallery from "@/components/PortfolioGallery";
import portfolio from "@/data/portfolio.json";
import { SITE, waLink } from "@/lib/config";
import { BUSINESS_ID, WEBSITE_ID } from "@/lib/schema";

const CATEGORY_LABELS: Record<string, string> = {
  ads: "Advertisements",
  branding: "Branding",
  brochure: "Brochures",
  logo: "Logos",
  package: "Packaging",
};

export const metadata: Metadata = {
  title: "Portfolio",
  description: `A selection of graphic design and print work by ${SITE.name} - brochures, advertisements, branding, logos and packaging.`,
  alternates: { canonical: "/portfolio" },
};

export default function PortfolioPage() {
  const items = portfolio as { src: string; category: string; width: number; height: number }[];
  const ldGallery = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${SITE.url}/portfolio#page`,
    name: `Portfolio — ${SITE.name}`,
    url: `${SITE.url}/portfolio`,
    description: `A selection of graphic design and print work by ${SITE.name} — brochures, advertisements, branding, logos and packaging.`,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": BUSINESS_ID },
    mainEntity: {
      "@type": "ImageGallery",
      name: `${SITE.name} design and print portfolio`,
      numberOfItems: items.length,
      image: items.map((it) => ({
        "@type": "ImageObject",
        contentUrl: `${SITE.url}${it.src}`,
        width: it.width,
        height: it.height,
        caption: `${CATEGORY_LABELS[it.category] || it.category} work — ${SITE.name}`,
        creator: { "@id": BUSINESS_ID },
        copyrightHolder: { "@id": BUSINESS_ID },
      })),
    },
  };
  return (
    <div className="sec">
      <div className="wrap">
        <p className="eyebrow">Portfolio</p>
        <h1>Our Design &amp; Print Work</h1>
        <p className="lead">
          A selection of graphic design work by {SITE.name} - brochures, advertisements, branding, logos and packaging.
          Need something similar? We can design and print it for you.
        </p>

        <PortfolioGallery items={items} />

        <p className="muted small">© {SITE.name}. All designs shown are original work. Please do not copy or reuse without permission.</p>

        <div className="card cta-inline" style={{ marginTop: 20 }}>
          <div>
            <h2 style={{ marginBottom: 4 }}>Like what you see?</h2>
            <p className="muted" style={{ margin: 0 }}>Tell us about your project and we&apos;ll prepare a design and printing quotation.</p>
          </div>
          <div className="row" style={{ marginTop: 0 }}>
            <Link className="btn" href="/request-a-quote">Request a Quote</Link>
            <a className="btn g" href={waLink()} target="_blank" rel="noopener noreferrer">WhatsApp Us</a>
            <a className="btn o" href={SITE.portfolio} target="_blank" rel="noopener noreferrer">More on Our Design Portfolio</a>
          </div>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldGallery) }} />
      </div>
    </div>
  );
}
