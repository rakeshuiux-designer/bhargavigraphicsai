import { notFound } from "next/navigation";
import Link from "next/link";
import Script from "next/script";
import type { Metadata } from "next";
import { products, faqs } from "@/lib/products";
import QuoteForm from "@/components/QuoteForm";
import { waLink, SITE } from "@/lib/config";

export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ slug: p.slug }));
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = products.find((x) => x.slug === slug);
  if (!p) return {};
  const title = `${p.name} in Hyderabad`;
  const description = `${p.short} Customised printing by ${SITE.name} in Hyderabad. Serving Telangana and Andhra Pradesh. Request a quotation.`;
  return {
    title,
    description,
    alternates: { canonical: `/${p.slug}` },
    openGraph: {
      title: `${title} | ${SITE.name}`,
      description,
      url: `${SITE.url}/${p.slug}`,
      images: [{ url: p.image || `/products/${p.slug}-1.svg`, width: 1200, height: 900, alt: `${p.name}` }],
    },
    twitter: { card: "summary_large_image", title: `${title} | ${SITE.name}`, description, images: [p.image || `/products/${p.slug}-1.svg`] },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const p = products.find((x) => x.slug === slug);
  if (!p) notFound();
  const related = products.filter((x) => x.slug !== p.slug).slice(0, 3);
  const sp = (await searchParams) as Record<string, string | string[] | undefined>;

  // Build attribution object from URL query params for lead tracking
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  const attribution = {
    utm_source: first(sp["utm_source"]),
    utm_medium: first(sp["utm_medium"]),
    utm_campaign: first(sp["utm_campaign"]),
    utm_term: first(sp["utm_term"]),
    utm_content: first(sp["utm_content"]),
    referrer: undefined, // set client-side
    landing_page: `/${p.slug}`,
    channel: first(sp["utm_source"]) ? "utm" : "direct",
  };

  const ldProduct = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.intro,
    url: `${SITE.url}/${p.slug}`,
    image: p.image ? `${SITE.url}${p.image}` : `${SITE.url}/products/${p.slug}-1.svg`,
    brand: { "@type": "Brand", name: SITE.name },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      description: "Bulk printing quotation on request. MOQ 500+ pieces.",
    },
    areaServed: SITE.areaServed,
    provider: {
      "@type": "Organization",
      name: SITE.name,
      telephone: SITE.phone,
      address: { "@type": "PostalAddress", addressLocality: "Hyderabad", addressRegion: "Telangana", addressCountry: "IN" },
    },
  };

  const ldBreadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
      { "@type": "ListItem", position: 2, name: "Services", item: `${SITE.url}/#services` },
      { "@type": "ListItem", position: 3, name: p.name, item: `${SITE.url}/${p.slug}` },
    ],
  };

  const ldFAQ = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([q, a], i) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  return (
    <div className="sec">
      <div className="wrap">
        <div className="crumb"><Link href="/">Home</Link> / <Link href="/#services">Services</Link> / {p.name}</div>
        <div className="page-hero">
          <div>
            <p className="eyebrow">Service</p>
            <h1>{p.name} in Hyderabad</h1>
            <p className="lead">{p.intro}</p>
            <div className="row">
              <a className="btn" href="#quote-form">Request a Quote</a>
              <a className="btn g" href={waLink(p.name)} target="_blank" rel="noopener noreferrer">WhatsApp about this</a>
            </div>
            <div className="hero-points">
              <span>MOQ: 500+ pieces</span>
              <span>Typical turnaround: 3 days</span>
              <span>Custom sizes available</span>
            </div>
          </div>
        </div>

        <div className="grid gallery">
          {(p.image ? [p.image, `/products/${p.slug}-2.svg`, `/products/${p.slug}-3.svg`] : [1, 2, 3].map((i) => `/products/${p.slug}-${i}.svg`)).map((src, idx) => (
            <div className="card media" key={src + idx}>
              <img src={src} alt={`${p.name} example ${idx + 1}`} loading={idx === 0 ? "eager" : "lazy"} width="1200" height="900" />
            </div>
          ))}
        </div>

        <div className="split section-block">
          <div className="card content-card">
            <h2>What we print</h2>
            <ul className="checklist">
              {p.uses.map((u) => <li key={u}>{u}</li>)}
            </ul>
            <p className="muted small">Need a custom size, material, or finish? Mention it in your quotation request.</p>
          </div>
          <div className="card content-card">
            <h2>Good to know</h2>
            <ul className="detail-list">
              <li><strong>Minimum order:</strong> 500 pieces per item (may vary by spec)</li>
              <li><strong>Turnaround:</strong> Around 3 days after approval &amp; confirmation</li>
              <li><strong>Design:</strong> Share your own artwork or ask for design assistance</li>
              <li><strong>Delivery:</strong> Hyderabad, Telangana, and Andhra Pradesh</li>
              <li><strong>Payment:</strong> Bank Transfer / UPI</li>
            </ul>
          </div>
        </div>

        <div style={{ margin: "40px 0" }} id="quote-form">
          <QuoteForm product={p.name} attribution={attribution} />
        </div>

        <div className="section-block">
          <h2>FAQs</h2>
          <div className="faq-list">
            {faqs.map(([q, a]) => (
              <details key={q} className="card faq-item">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="section-block">
          <h2>Related services</h2>
          <div className="grid services-grid">
            {related.map((r) => (
              <Link className="card service-card" key={r.slug} href={`/${r.slug}`}>
                <div className="media">
                  <img src={r.image || `/products/${r.slug}-1.svg`} alt={`${r.name} sample`} loading="lazy" width="1200" height="900" />
                </div>
                <div className="card-body">
                  <h3>{r.name}</h3>
                  <p>{r.short}</p>
                  <span className="link-arrow">Explore service &rarr;</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldProduct) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldBreadcrumb) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldFAQ) }} />
      </div>
    </div>
  );
}
