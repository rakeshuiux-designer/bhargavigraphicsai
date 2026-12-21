import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { blogPosts, getPost } from "../data";
import { SITE } from "@/lib/config";

export const generateStaticParams = () => blogPosts.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return {
    title: `${post.title} | ${SITE.name}`,
    description: post.summary,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: `${post.title} | ${SITE.name}`,
      description: post.summary,
      url: `${SITE.url}/blog/${post.slug}`,
      images: [{ url: post.image, width: 1200, height: 630, alt: post.title }],
    },
    twitter: { card: "summary_large_image", title: `${post.title} | ${SITE.name}`, description: post.summary, images: [post.image] },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  return (
    <div className="sec">
      <div className="wrap narrow">
        <article>
          <p className="eyebrow">{post.tags.join(" · ")}</p>
          <h1>{post.title}</h1>
          <p className="muted small" style={{ marginBottom: 24 }}>
            {post.date} • By {post.author}
          </p>
          <div style={{ lineHeight: 1.8, color: "#3f4652" }}>
            {post.content.split("\n\n").map((block, i) => {
              if (block.startsWith("<a ")) {
                return <div key={i} dangerouslySetInnerHTML={{ __html: block }} />;
              }
              if (block.startsWith("## ")) {
                return <h2 key={i} style={{ color: "#14213d", margin: "24px 0 10px" }}>{block.replace("## ", "")}</h2>;
              }
              if (block.startsWith("### ")) {
                return <h3 key={i} style={{ color: "#14213d", margin: "20px 0 8px" }}>{block.replace("### ", "")}</h3>;
              }
              if (block.startsWith("- ")) {
                return (
                  <ul key={i} style={{ margin: "0 0 16px 1.2em", padding: 0, color: "#3f4652" }}>
                    {block.split("\n").map((line, j) => (
                      <li key={j}>{line.replace("- ", "")}</li>
                    ))}
                  </ul>
                );
              }
              return <p key={i}>{block}</p>;
            })}
          </div>
          <div style={{ marginTop: 40, padding: 20, background: "#f7f8fb", borderRadius: 10, border: "1px solid #e6e8ee" }}>
            <h3 style={{ margin: "0 0 10px", color: "#14213d" }}>Need help with printing?</h3>
            <p style={{ margin: "0 0 12px", color: "#5b6472" }}>
              Planning a bulk printing project? We can help with packaging, brochures, flex banners, labels, and more across Hyderabad, Telangana, and Andhra Pradesh.
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a href="/request-a-quote" className="btn">
                Request a Quotation
              </a>
              <a href={post.serviceSlug ? `/${post.serviceSlug}` : "#"} className="btn o">
                Explore Related Service
              </a>
            </div>
          </div>
        </article>
        <p className="muted small" style={{ marginTop: 32, textAlign: "center" }}>
          <Link href="/blog">← Back to all guides</Link>
        </p>
      </div>
    </div>
  );
}
