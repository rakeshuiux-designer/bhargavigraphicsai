import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { categories, productsByCategory, serviceGallery } from "@/lib/products";
import { findCategory } from "@/lib/categories";
import { SITE, STATEMENTS, PRODUCTION_PARTNER_NOTE, waLink } from "@/lib/config";
import { BUSINESS_ID, WEBSITE_ID } from "@/lib/schema";
import SiteImage from "@/components/SiteImage";

export const dynamicParams = false;
export const generateStaticParams = () => categories.map((c) => ({ category: c.slug }));

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const c = findCategory(category);
  if (!c) return { title: "Page not found" };
  return {
    title: c.metaTitle,
    description: c.metaDescription,
    alternates: { canonical: `/services/${c.slug}` },
    openGraph: {
      title: `${c.metaTitle} | ${SITE.name}`,
      description: c.metaDescription,
      url: `${SITE.url}/services/${c.slug}`,
      images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: `${SITE.name} — ${c.name}` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${c.metaTitle} | ${SITE.name}`,
      description: c.metaDescription,
      images: ["/og-default.jpg"],
    },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const c = findCategory(category);
  if (!c) notFound();
  const items = productsByCategory(c.slug);
  const otherCategories = categories.filter((x) => x.slug !== c.slug);

  const ldCollection = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${SITE.url}/services/${c.slug}#page`,
    name: `${c.name} — ${SITE.name}`,
    url: `${SITE.url}/services/${c.slug}`,
    description: c.metaDescription,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": BUSINESS_ID },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p.name,
        url: `${SITE.url}/${p.slug}`,
      })),
    },
  };

  const ldBreadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
      { "@type": "ListItem", position: 2, name: "Services", item: `${SITE.url}/services` },
      { "@type": "ListItem", position: 3, name: c.name, item: `${SITE.url}/services/${c.slug}` },
    ],
  };

  return (
    <div className="sec">
      <div className="wrap">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/services">Services</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{c.name}</span>
        </nav>

        <div className="page-hero">
          <p className="eyebrow">Service category</p>
          <h1>{c.name}</h1>
          <p className="lead">{c.intro}</p>
          <div className="row">
            <Link className="btn" href="/request-a-quote">Request a Quote</Link>
            <a className="btn g" href={waLink(c.name)} target="_blank" rel="noopener noreferrer">WhatsApp about this</a>
          </div>
          <p className="muted small category-note">
            {STATEMENTS.moq} {STATEMENTS.pricing} {STATEMENTS.turnaround}
          </p>
          <p className="muted small category-note">{PRODUCTION_PARTNER_NOTE}</p>
        </div>

        {items.length === 1 ? (
          items.map((p) => {
            const image = serviceGallery(p)[0];
            return (
              <article key={p.slug} className="card featured-service">
                <div className="media featured-service-media">
                  {image ? (
                    <SiteImage
                      src={image}
                      alt={`${p.name} sample`}
                      loading="lazy"
                      width={800}
                      height={533}
                      sizes="(max-width: 1000px) 100vw, 50vw"
                    />
                  ) : null}
                </div>
                <div className="featured-service-body">
                  <p className="eyebrow">Service in this category</p>
                  <h2 className="card-title">{p.name}</h2>
                  <p>{p.intro}</p>
                  <ul className="checklist">
                    {p.uses.map((u) => (
                      <li key={u}>{u}</li>
                    ))}
                  </ul>
                  <div className="row">
                    <Link className="btn" href={`/${p.slug}`}>
                      View service details
                    </Link>
                    <Link className="btn o" href="/request-a-quote">
                      Request a Quote
                    </Link>
                  </div>
                </div>
              </article>
            );
          })
        ) : (
          <div className="grid services-grid">
            {items.map((p) => {
              const image = serviceGallery(p)[0];
              return (
                <Link key={p.slug} href={`/${p.slug}`} className="card service-card">
                  <div className="media">
                    {image ? (
                      <SiteImage
                        src={image}
                        alt={`${p.name} sample`}
                        loading="lazy"
                        width={800}
                        height={533}
                        sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 33vw"
                      />
                    ) : null}
                  </div>
                  <div className="card-body">
                    <h2 className="card-title">{p.name}</h2>
                    <p>{p.short}</p>
                    <span className="link-arrow">Explore service &rarr;</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        {items.length === 1 && (
          <p className="muted small category-note">
            This category currently has one service. Don&#39;t see your item listed? Send your requirement and we&#39;ll
            confirm the best option.
          </p>
        )}

        <section className="section-block">
          <h2>Other service categories</h2>
          <div className="category-links">
            {otherCategories.map((o) => (
              <Link key={o.slug} href={`/services/${o.slug}`} className="category-chip">
                {o.name}
              </Link>
            ))}
            <Link href="/services" className="category-chip category-chip-all">
              View all services
            </Link>
          </div>
        </section>

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldCollection) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldBreadcrumb) }} />
      </div>
    </div>
  );
}
