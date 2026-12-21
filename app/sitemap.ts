import { products } from "@/lib/products";
import { blogPosts } from "./blog/data";
import { SITE } from "@/lib/config";

export default function sitemap() {
  const now = new Date();
  const staticRoutes = ["", "/request-a-quote", "/blog", "/privacy"];
  const productRoutes = products.map((p) => `/${p.slug}`);
  const blogRoutes = blogPosts.map((p) => `/blog/${p.slug}`);
  return [...staticRoutes, ...productRoutes, ...blogRoutes].map((path) => ({
    url: `${SITE.url}${path || "/"}`,
    lastModified: now,
    changeFrequency: path === "" || path === "/blog" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path === "/request-a-quote" ? 0.9 : path === "/blog" ? 0.8 : 0.7,
  }));
}
