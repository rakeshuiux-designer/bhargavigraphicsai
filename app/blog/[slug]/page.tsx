import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import { blogPosts, getPost } from "../data";
import { formatDate } from "../format";
import { SITE, PRODUCTION_PARTNER_NOTE } from "@/lib/config";
import { BUSINESS_ID, WEBSITE_ID } from "@/lib/schema";
import { findProduct } from "@/lib/products";

export const dynamicParams = false;
export const generateStaticParams = () => blogPosts.map((p) => ({ slug: p.slug }));

/** Render plain text with inline <a href="...">…</a> markup as safe React links (no raw HTML). */
function renderText(text: string, keyPrefix: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={`${keyPrefix}-b${i}`}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

/** Render plain text with inline links and bold markup as safe React nodes. */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /<a\s+[^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let last = 0;
  let match: RegExpExecArray | null;
  let n = 0;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) nodes.push(...renderText(text.slice(last, match.index), `${keyPrefix}-t${n}`));
    const href = match[1];
    const label = match[2];
    const key = `${keyPrefix}-l${n++}`;
    if (href.startsWith("/")) {
      nodes.push(
        <Link key={key} href={href}>
          {label}
        </Link>,
      );
    } else {
      nodes.push(
        <a key={key} href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>,
      );
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(...renderText(text.slice(last), `${keyPrefix}-tail`));
  return nodes;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return { title: "Page not found" };
  const ogImage = { url: "/og-default.jpg", width: 1200, height: 630, alt: `${post.title} — ${SITE.name}` };
  return {
    title: post.title,
    description: post.summary,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: `${post.title} | ${SITE.name}`,
      description: post.summary,
      type: "article",
      url: `${SITE.url}/blog/${post.slug}`,
      publishedTime: post.date,
      modifiedTime: post.updated || post.date,
      images: [ogImage],
    },
    twitter: { card: "summary_large_image", title: `${post.title} | ${SITE.name}`, description: post.summary, images: ["/og-default.jpg"] },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const relatedService = post.serviceSlug ? findProduct(post.serviceSlug) : undefined;
  const url = `${SITE.url}/blog/${post.slug}`;

  const ldArticle = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    dateModified: post.updated || post.date,
    inLanguage: "en-IN",
    author: { "@type": "Organization", name: post.author },
    publisher: {
      "@type": "Organization",
      "@id": BUSINESS_ID,
      name: SITE.name,
      url: SITE.url,
      logo: { "@type": "ImageObject", url: `${SITE.url}/logo.png` },
    },
    image: [`${SITE.url}${post.image}`],
    isPartOf: { "@id": WEBSITE_ID },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    articleSection: post.tags,
  };

  const ldBreadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE.url}/blog` },
      { "@type": "ListItem", position: 3, name: post.title, item: url },
    ],
  };

  return (
    <div className="sec">
      <div className="wrap narrow">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/blog">Guides</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{post.title}</span>
        </nav>
        <article>
          <p className="eyebrow">{post.tags.join(" · ")}</p>
          <h1>{post.title}</h1>
          <p className="muted small" style={{ marginBottom: 24 }}>
            Published {formatDate(post.date)}
            {post.updated && post.updated !== post.date ? ` · Updated ${formatDate(post.updated)}` : ""} · By {post.author}
          </p>
          <div className="article-body">
            {post.content.split("\n\n").map((block, i) => {
              const trimmed = block.trim();
              if (!trimmed) return null;
              const lines = trimmed.split("\n");
              const first = lines[0];
              const rest = lines.slice(1).join(" ").trim();
              const h3 = first.match(/^###\s+(.*)$/);
              if (h3) {
                return (
                  <Fragment key={i}>
                    <h3>{h3[1]}</h3>
                    {rest && <p>{renderInline(rest, `r${i}`)}</p>}
                  </Fragment>
                );
              }
              const h2 = first.match(/^##\s+(.*)$/);
              if (h2) {
                return (
                  <Fragment key={i}>
                    <h2>{h2[1]}</h2>
                    {rest && <p>{renderInline(rest, `r${i}`)}</p>}
                  </Fragment>
                );
              }
              if (first.startsWith("- ")) {
                const items: string[] = [];
                for (const line of lines) {
                  const l = line.trim();
                  if (l.startsWith("- ")) items.push(l.slice(2));
                  else if (l && items.length) items[items.length - 1] += ` ${l}`;
                }
                return (
                  <ul key={i}>
                    {items.map((item, j) => (
                      <li key={j}>{renderInline(item, `r${i}-${j}`)}</li>
                    ))}
                  </ul>
                );
              }
              if (/^\d+\.\s/.test(first)) {
                const items: string[] = [];
                for (const line of lines) {
                  const l = line.trim();
                  if (/^\d+\.\s/.test(l)) items.push(l.replace(/^\d+\.\s+/, ""));
                  else if (l && items.length) items[items.length - 1] += ` ${l}`;
                }
                return (
                  <ol key={i}>
                    {items.map((item, j) => (
                      <li key={j}>{renderInline(item, `r${i}-${j}`)}</li>
                    ))}
                  </ol>
                );
              }
              return <p key={i}>{renderInline(trimmed, `r${i}`)}</p>;
            })}
          </div>
          <div className="article-cta">
            <h3>Need help with printing?</h3>
            <p>
              Planning a printing project? We can help coordinate packaging, brochures, flex banners, labels, and more
              for businesses across {SITE.serviceArea}, with our base in Hyderabad.
            </p>
            <p className="muted small">{PRODUCTION_PARTNER_NOTE}</p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link href="/request-a-quote" className="btn">
                Request a Quotation
              </Link>
              {relatedService ? (
                <Link href={`/${relatedService.slug}`} className="btn o">
                  Explore {relatedService.name}
                </Link>
              ) : (
                <Link href="/services" className="btn o">
                  Browse Services
                </Link>
              )}
            </div>
          </div>
        </article>
        <p className="muted small" style={{ marginTop: 32, textAlign: "center" }}>
          <Link href="/blog">← Back to all guides</Link>
        </p>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldArticle) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldBreadcrumb) }} />
      </div>
    </div>
  );
}
