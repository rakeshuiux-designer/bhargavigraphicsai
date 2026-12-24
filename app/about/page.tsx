import Link from "next/link";
import type { Metadata } from "next";
import { categories, products } from "@/lib/products";
import { SITE, STATEMENTS, PRODUCTION_PARTNER_NOTE, waLink } from "@/lib/config";
import { BUSINESS_ID, WEBSITE_ID } from "@/lib/schema";

export const metadata: Metadata = {
  title: "About Us",
  description: `About ${SITE.name} - a printing and packaging business in Hyderabad serving Andhra Pradesh and Telangana with custom printing, packaging and design support.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  const ldAbout = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${SITE.url}/about#page`,
    name: `About ${SITE.name}`,
    url: `${SITE.url}/about`,
    description: `About ${SITE.name} — a printing and packaging business in Hyderabad serving Andhra Pradesh and Telangana with custom printing, packaging and design support.`,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": BUSINESS_ID },
    mainEntity: { "@id": BUSINESS_ID },
  };
  return (
    <div className="sec">
      <div className="wrap narrow">
        <p className="eyebrow">About us</p>
        <h1>About Bhargavi Graphics</h1>
        <p className="lead">
          {SITE.name} is a printing and packaging business based in Hyderabad, Telangana, serving customers across
          Andhra Pradesh and Telangana.
        </p>
        <p className="muted">{PRODUCTION_PARTNER_NOTE}</p>

        <div className="section-block">
          <h2>What we do</h2>
          <p>
            We provide {products.length} printing and packaging services for businesses, manufacturers and brands,
            grouped into six categories:
          </p>
          <ul>
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/services/${c.slug}`}>{c.name}</Link> - {c.short}
              </li>
            ))}
          </ul>
          <p>
            See the <Link href="/services">full services list</Link> for details of each service.
          </p>
        </div>

        <div className="section-block">
          <h2>How we work</h2>
          <ul>
            <li>{PRODUCTION_PARTNER_NOTE}</li>
            <li>Custom sizes, materials and finishes to your requirement.</li>
            <li>Share your own print-ready artwork, or ask for graphic design assistance.</li>
            <li>{STATEMENTS.moq}</li>
            <li>{STATEMENTS.pricing}</li>
            <li>{STATEMENTS.turnaround}</li>
            <li>Payment by Bank Transfer / UPI.</li>
          </ul>
        </div>

        <div className="section-block">
          <h2>Where we serve</h2>
          <p>
            We serve businesses across Andhra Pradesh and Telangana, working from Hyderabad. Delivery is by RTC Cargo,
            with transport charges paid by the customer.
          </p>
        </div>

        <div className="section-block">
          <div className="row">
            <Link className="btn" href="/request-a-quote">Request a Quote</Link>
            <a className="btn g" href={waLink()} target="_blank" rel="noopener noreferrer">WhatsApp Us</a>
            <Link className="btn o" href="/contact">Contact Us</Link>
          </div>
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldAbout) }} />
      </div>
    </div>
  );
}
