import type { MetadataRoute } from "next";
import { products } from "@/lib/products";
import { categories } from "@/lib/categories";
import { blogPosts } from "./blog/data";
import { SITE } from "@/lib/config";

/**
 * Stable revision date for static/service/category pages. Blog posts use their
 * own published/updated dates. Avoids `new Date()` so sitemap lastModified only
 * changes when content actually changes.
 */
const CONTENT_UPDATED = new Date("2026-12-24T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    { path: "", lastModified: CONTENT_UPDATED, changeFrequency: "weekly" as const, priority: 1 },
    { path: "/services", lastModified: CONTENT_UPDATED, changeFrequency: "monthly" as const, priority: 0.9 },
    { path: "/request-a-quote", lastModified: CONTENT_UPDATED, changeFrequency: "monthly" as const, priority: 0.9 },
    { path: "/blog", lastModified: CONTENT_UPDATED, changeFrequency: "weekly" as const, priority: 0.8 },
    { path: "/privacy", lastModified: CONTENT_UPDATED, changeFrequency: "yearly" as const, priority: 0.2 },
    { path: "/about", lastModified: CONTENT_UPDATED, changeFrequency: "monthly" as const, priority: 0.6 },
    { path: "/contact", lastModified: CONTENT_UPDATED, changeFrequency: "monthly" as const, priority: 0.6 },
    { path: "/portfolio", lastModified: CONTENT_UPDATED, changeFrequency: "monthly" as const, priority: 0.6 },
    { path: "/terms", lastModified: CONTENT_UPDATED, changeFrequency: "yearly" as const, priority: 0.2 },
    { path: "/refund-policy", lastModified: CONTENT_UPDATED, changeFrequency: "yearly" as const, priority: 0.2 },
    { path: "/shipping", lastModified: CONTENT_UPDATED, changeFrequency: "yearly" as const, priority: 0.2 },
  ];
  const categoryRoutes = categories.map((c) => ({
    path: `/services/${c.slug}`,
    lastModified: CONTENT_UPDATED,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));
  const productRoutes = products.map((p) => ({
    path: `/${p.slug}`,
    lastModified: CONTENT_UPDATED,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));
  const blogRoutes = blogPosts.map((p) => ({
    path: `/blog/${p.slug}`,
    lastModified: new Date(`${p.updated || p.date}T00:00:00.000Z`),
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes, ...blogRoutes].map((r) => ({
    url: `${SITE.url}${r.path || "/"}`,
    lastModified: r.lastModified,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
