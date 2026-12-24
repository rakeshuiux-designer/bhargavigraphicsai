import Link from "next/link";
import type { Metadata } from "next";
import { blogPosts } from "./data";
import { formatDate } from "./format";
import { SITE, PRODUCTION_PARTNER_NOTE } from "@/lib/config";
import SiteImage from "@/components/SiteImage";

export const metadata: Metadata = {
  title: "Printing Guides & Tips",
  description:
    "Printing and packaging guides for businesses in Hyderabad, Andhra Pradesh and Telangana. Learn about bulk printing, packaging, brochures, flex banners, and more.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: `Printing Guides & Tips | ${SITE.name}`,
    description: "Practical printing and packaging guides for businesses in Hyderabad, Andhra Pradesh and Telangana.",
    url: `${SITE.url}/blog`,
    images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: `${SITE.name} — printing guides` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Printing Guides & Tips | ${SITE.name}`,
    description: "Practical printing and packaging guides for businesses in Hyderabad, Andhra Pradesh and Telangana.",
    images: ["/og-default.jpg"],
  },
};

export default function BlogPage() {
  return (
    <div className="sec">
      <div className="wrap">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Guides</span>
        </nav>
        <div className="section-head">
          <div>
            <p className="eyebrow">Printing Guides</p>
            <h1 className="page-title">Printing Tips &amp; Guides for Hyderabad Businesses</h1>
            <p className="muted">
              Practical advice on bulk printing, packaging design, materials, and timelines from Bhargavi Graphics —
              serving businesses across {SITE.serviceArea}.
            </p>
            <p className="muted small">{PRODUCTION_PARTNER_NOTE}</p>
          </div>
        </div>
        <div className="grid blog-grid">
          {blogPosts.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}`} className="card blog-card">
              <div className="media">
                <SiteImage
                  src={post.image}
                  alt={post.title}
                  loading="lazy"
                  width={800}
                  height={600}
                  sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 33vw"
                />
              </div>
              <div className="card-body">
                <span className="muted small blog-date">{formatDate(post.date)}</span>
                <h2 className="blog-card-title">{post.title}</h2>
                <p className="blog-summary">{post.summary}</p>
                <div className="blog-tags">
                  {post.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
        <p className="muted small blog-cta">
          Need help with a printing project?{" "}
          <Link href="/request-a-quote">Request a quotation</Link> or{" "}
          <Link href="/services">browse our printing services</Link>.
        </p>
      </div>
    </div>
  );
}
