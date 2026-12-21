import Link from "next/link";
import type { Metadata } from "next";
import { blogPosts } from "./data";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: `Printing Guides & Tips | ${SITE.name}`,
  description: "Printing and packaging guides for businesses in Hyderabad. Learn about bulk printing, packaging, brochures, flex banners, and more.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return (
    <div className="sec">
      <div className="wrap">
        <div className="section-head">
          <div>
            <p className="eyebrow">Printing Guides</p>
            <h2>Printing Tips &amp; Guides for Hyderabad Businesses</h2>
            <p className="muted">
              Practical advice on bulk printing, packaging design, materials, and turnaround times from Bhargavi Graphics.
            </p>
          </div>
        </div>
        <div className="grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
          {blogPosts.map((post) => (
            <a key={post.slug} href={`/blog/${post.slug}`} className="card" style={{ textDecoration: "none", color: "inherit" }}>
              <div className="media" style={{ aspectRatio: "16/9", background: "#eef1f5" }}>
                <img src={post.image} alt={post.title} loading="lazy" width="800" height="450" style={{ objectFit: "cover" }} />
              </div>
              <div className="card-body" style={{ padding: "18px 18px 20px" }}>
                <span className="muted small" style={{ display: "block", marginBottom: 8 }}>{post.date}</span>
                <h3 style={{ margin: "0 0 8px" }}>{post.title}</h3>
                <p style={{ color: "#5b6472", margin: "0 0 10px", fontSize: "14px" }}>{post.summary}</p>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {post.tags.map((tag) => (
                    <span key={tag} style={{ fontSize: "12px", padding: "4px 8px", background: "#fff8ef", color: "#d97706", borderRadius: 6, border: "1px solid #f6d9b3" }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </a>
          ))}
        </div>
        <p className="muted small" style={{ marginTop: 24, textAlign: "center" }}>
          Need help with a printing project?{" "}
          <a href="/request-a-quote" style={{ color: "#f28c1b", fontWeight: 700 }}>
            Request a quotation
          </a>
          .
        </p>
      </div>
    </div>
  );
}
