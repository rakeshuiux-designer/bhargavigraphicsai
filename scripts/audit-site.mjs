#!/usr/bin/env node
/**
 * Full public-site audit for Bhargavi Graphics.
 *
 * Checks technical SEO, metadata, canonicals, headings, JSON-LD, 18 service pages,
 * internal links, AI crawler HTTP access, robots/sitemap/llms.txt and approved copy.
 *
 * Usage:
 *   node scripts/audit-site.mjs
 *   node scripts/audit-site.mjs https://www.wedobulkprinting.in
 *   node scripts/audit-site.mjs --json audit.json
 *
 * Read-only: never submits enquiries or writes to the database.
 */

import fs from "node:fs";

const args = process.argv.slice(2);
let base = process.env.AUDIT_BASE || "https://www.wedobulkprinting.in";
let jsonPath = "";
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--json") jsonPath = args[++i] || "";
  else if (!args[i].startsWith("--")) base = args[i];
}
base = base.replace(/\/$/, "");

const AI_AGENTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "Google-Extended",
  "Applebot-Extended",
];
const SERVICE_SLUGS = [
  "packaging-cardboard-bulk-printing",
  "flute-board-printing",
  "cloth-printing",
  "brochure-printing",
  "flyers-pamphlets",
  "id-cards",
  "bill-books",
  "letterhead-printing",
  "visiting-card-printing",
  "pouches-printing",
  "labels-stickers-printing",
  "screen-printing",
  "gift-items-printing",
  "flex-vinyl-printing",
  "jute-carry-bags-printing",
  "hoarding-stalls-standees",
  "key-chains-printing",
  "report-covers-files",
];
const CATEGORY_SLUGS = [
  "packaging-labels",
  "commercial-printing",
  "business-stationery",
  "healthcare-printing",
  "signage-displays",
  "apparel-bags-promotional",
];
const LEGACY_REDIRECTS = {
  "/package-printing": "/packaging-cardboard-bulk-printing",
  "/cardboard-box-printing": "/packaging-cardboard-bulk-printing",
  "/pharmaceutical-carton-printing": "/packaging-cardboard-bulk-printing",
  "/single-colour-printing": "/screen-printing",
  "/multi-colour-printing": "/brochure-printing",
};
const OLD_CLAIMS = /500\+|500 pieces|around 3 days|~3 days|3 days after|Serving South India|South India/i;
const OLD_EMAIL = "bhargavi.designprint@gmail.com";

const issues = [];
const warnings = [];
const addIssue = (msg) => issues.push(msg);
const addWarning = (msg) => warnings.push(msg);

async function get(url, options = {}) {
  try {
    const res = await fetch(url, { redirect: "manual", ...options });
    const text = await res.text();
    return { status: res.status, headers: res.headers, text, location: res.headers.get("location") };
  } catch (err) {
    return { status: 0, headers: new Headers(), text: "", location: null, error: err.message };
  }
}

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

function stripTags(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
}

function attr(html, re) {
  const m = html.match(re);
  return m ? decodeEntities(m[1].trim()) : "";
}

function parseJsonLd(scriptsRaw) {
  const nodes = [];
  const errors = [];
  for (const raw of scriptsRaw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) nodes.push(...parsed);
      else if (parsed && Array.isArray(parsed["@graph"])) nodes.push(...parsed["@graph"]);
      else nodes.push(parsed);
    } catch (err) {
      errors.push(String(err.message));
    }
  }
  return { nodes, errors };
}

function nodeTypes(nodes) {
  return [...new Set(nodes.flatMap((n) => (Array.isArray(n?.["@type"]) ? n["@type"] : n?.["@type"] ? [n["@type"]] : [])))].sort();
}

function findNode(nodes, type) {
  return nodes.find((n) => n && (n["@type"] === type || (Array.isArray(n["@type"]) && n["@type"].includes(type))));
}

function visibleText(html) {
  return stripTags(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " "),
  );
}

const robotsRes = await get(`${base}/robots.txt`);
const sitemapRes = await get(`${base}/sitemap.xml`);
const llmsRes = await get(`${base}/llms.txt`);

if (robotsRes.status !== 200) addIssue(`robots.txt returned HTTP ${robotsRes.status}`);
if (sitemapRes.status !== 200) addIssue(`sitemap.xml returned HTTP ${sitemapRes.status}`);
if (llmsRes.status !== 200) addIssue(`llms.txt returned HTTP ${llmsRes.status}`);

for (const agent of AI_AGENTS) {
  const re = new RegExp(`User-Agent:\\s*${agent}\\s*\\nAllow:\\s*/\\s*\\nDisallow:\\s*/admin\\s*\\nDisallow:\\s*/api/`, "i");
  if (!re.test(robotsRes.text)) addIssue(`robots.txt missing explicit allow/block group for ${agent}`);
}
if (!/Disallow:\s*\/admin/i.test(robotsRes.text) || !/Disallow:\s*\/api\//i.test(robotsRes.text)) addIssue("robots.txt missing /admin or /api/ disallow");
if (!/Sitemap:\s*https:\/\//i.test(robotsRes.text)) addIssue("robots.txt missing Sitemap directive");

const llms = llmsRes.text;
for (const expected of [
  "Bhargavi Graphics",
  "rakesh@wedobulkprinting.in",
  "18 services",
  "Andhra Pradesh and Telangana",
  "https://www.wedobulkprinting.in/api/mcp",
  "production partners",
  ...SERVICE_SLUGS,
  ...CATEGORY_SLUGS,
]) {
  if (!llms.includes(expected)) addIssue(`llms.txt missing: ${expected}`);
}
if (llms.includes(OLD_EMAIL)) addIssue("llms.txt contains old Gmail address");

const sitemapUrls = [...sitemapRes.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decodeEntities(m[1].trim()));
const dupLocs = sitemapUrls.filter((u, i) => sitemapUrls.indexOf(u) !== i);
if (dupLocs.length) addIssue(`sitemap duplicate URLs: ${dupLocs.join(", ")}`);
if (sitemapUrls.length !== 41) addIssue(`sitemap expected 41 URLs, got ${sitemapUrls.length}`);
for (const slug of SERVICE_SLUGS) {
  if (!sitemapUrls.includes(`${base}/${slug}`)) addIssue(`sitemap missing service /${slug}`);
}
for (const slug of CATEGORY_SLUGS) {
  if (!sitemapUrls.includes(`${base}/services/${slug}`)) addIssue(`sitemap missing category /services/${slug}`);
}
const sitemapDates = [...sitemapRes.text.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
if (!sitemapDates.every((d) => /^\d{4}-\d{2}-\d{2}/.test(d))) addIssue("sitemap has invalid lastmod values");

// --- Fetch every sitemap page -------------------------------------------------
const pages = new Map();
const queue = [...sitemapUrls];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const url = queue.shift();
      const res = await get(url);
      const html = res.text;
      const finalPath = (() => {
        try {
          return new URL(url).pathname;
        } catch {
          return url;
        }
      })();
      const scriptsRaw = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
      const { nodes, errors } = parseJsonLd(scriptsRaw);
      const title = decodeEntities(attr(html, /<title[^>]*>([\s\S]*?)<\/title>/i));
      const description = attr(html, /<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i) || attr(html, /<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["']/i);
      const canonical =
        attr(html, /<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i) || attr(html, /<link[^>]*href=["']([^"']*)["'][^>]*rel=["']canonical["']/i);
      const robotsMeta = attr(html, /<meta[^>]*name=["']robots["'][^>]*content=["']([^"']*)["']/i);
      const ogTitle = attr(html, /<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']*)["']/i);
      const ogDesc = attr(html, /<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']*)["']/i);
      const ogImage = attr(html, /<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']*)["']/i);
      const twitterCard = attr(html, /<meta[^>]*name=["']twitter:card["'][^>]*content=["']([^"']*)["']/i);
      const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => stripTags(m[1]));
      const h2s = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => stripTags(m[1]));
      const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => ({
        src: attr(m[0], /src=["']([^"']*)["']/i),
        alt: attr(m[0], /alt=["']([^"']*)["']/i),
        loading: attr(m[0], /loading=["']([^"']*)["']/i),
        width: attr(m[0], /width=["']([^"']*)["']/i),
        height: attr(m[0], /height=["']([^"']*)["']/i),
      }));
      const hrefs = [...html.matchAll(/<a\b[^>]*href=["']([^"']*)["']/gi)].map((m) => decodeEntities(m[1]));
      const internalLinks = [...new Set(hrefs.filter((h) => h.startsWith("/") && !h.startsWith("//")))];
      const externalLinks = [...new Set(hrefs.filter((h) => /^https?:\/\//i.test(h)))];
      const jsonLdTypes = nodeTypes(nodes);
      const text = visibleText(html);
      pages.set(url, {
        url,
        path: finalPath,
        status: res.status,
        title,
        description,
        canonical,
        robotsMeta,
        ogTitle,
        ogDesc,
        ogImage,
        twitterCard,
        h1s,
        h2s,
        imgs,
        internalLinks,
        externalLinks,
        scriptsRaw,
        nodes,
        jsonLdErrors: errors,
        jsonLdTypes,
        text,
        html,
      });
    }
  }),
);

// --- Per-page checks ----------------------------------------------------------
const titleSeen = new Map();
const descSeen = new Map();
const allInternalLinks = new Set();
const serviceFaqSets = new Map();
const metaRows = [];

for (const [url, p] of pages) {
  const path = new URL(url).pathname;
  if (p.status !== 200) {
    addIssue(`${path} returned HTTP ${p.status}`);
    continue;
  }
  if (!p.title) addIssue(`${path} missing <title>`);
  if (p.title.length > 70) addWarning(`${path} title is ${p.title.length} chars: ${p.title}`);
  if (!p.description) addIssue(`${path} missing meta description`);
  else {
    if (p.description.length < 50) addWarning(`${path} meta description short (${p.description.length} chars)`);
    if (p.description.length > 180) addWarning(`${path} meta description long (${p.description.length} chars)`);
  }
  if (!p.canonical) addIssue(`${path} missing canonical`);
  else if (p.canonical.replace(/\/$/, "") !== url.replace(/\/$/, "")) addIssue(`${path} canonical is ${p.canonical} (expected ${url})`);
  if (p.robotsMeta && /noindex/i.test(p.robotsMeta)) addIssue(`${path} has noindex robots meta`);
  if (!p.ogTitle || !p.ogDesc || !p.ogImage) addIssue(`${path} missing Open Graph title/description/image`);
  if (p.twitterCard !== "summary_large_image") addWarning(`${path} twitter card is not summary_large_image`);
  if (p.h1s.length !== 1) addIssue(`${path} has ${p.h1s.length} h1 elements`);
  if (p.jsonLdErrors.length) addIssue(`${path} invalid JSON-LD: ${p.jsonLdErrors.join(" | ")}`);
  if (!p.nodes.length) addIssue(`${path} has no JSON-LD`);
  if (p.scriptsRaw.some((s) => /"@type"\s*:\s*"Offer"/.test(s) || /"price"/.test(s))) addIssue(`${path} publishes Offer/price structured data`);
  if (!p.text.includes("Andhra Pradesh") && !p.text.includes("Telangana") && !/privacy|terms/i.test(path)) {
    addWarning(`${path} does not mention Andhra Pradesh/Telangana`);
  }
  if (OLD_CLAIMS.test(p.text)) addIssue(`${path} contains an outdated claim`);
  if (p.text.includes(OLD_EMAIL) || p.html.includes(OLD_EMAIL)) addIssue(`${path} contains old Gmail address`);
  if (!p.text.toLowerCase().includes("production partner")) addIssue(`${path} missing production-partner disclosure`);
  for (const img of p.imgs) {
    if (!img.alt.trim()) addIssue(`${path} has image without alt: ${img.src}`);
    if (!img.width || !img.height) addWarning(`${path} image missing width/height: ${img.src}`);
  }
  for (const link of p.internalLinks) allInternalLinks.add(link);
  if (titleSeen.has(p.title)) addIssue(`duplicate title on ${path} and ${titleSeen.get(p.title)}: ${p.title}`);
  else titleSeen.set(p.title, path);
  if (descSeen.has(p.description)) addIssue(`duplicate description on ${path} and ${descSeen.get(p.description)}`);
  else descSeen.set(p.description, path);

  if (p.jsonLdTypes.length) {
    metaRows.push({ path, status: p.status, title: p.title, desc: p.description.length, h1: p.h1s[0], schema: p.jsonLdTypes.join(",") });
  }

  // Service page checks
  if (SERVICE_SLUGS.includes(path.slice(1))) {
    const service = findNode(p.nodes, "Service");
    const faq = findNode(p.nodes, "FAQPage");
    const crumbs = findNode(p.nodes, "BreadcrumbList");
    if (!service) addIssue(`${path} missing Service JSON-LD`);
    else {
      if (!service.provider?.["@id"]?.endsWith("#business")) addIssue(`${path} Service provider missing business @id`);
      if (!service.areaServed) addIssue(`${path} Service missing areaServed`);
      if (service.url !== url) addIssue(`${path} Service url mismatch`);
      if (!service.image) addIssue(`${path} Service missing image`);
    }
    if (!faq || !Array.isArray(faq.mainEntity) || faq.mainEntity.length < 6) addIssue(`${path} FAQPage missing or too few questions`);
    else {
      const questions = faq.mainEntity.map((q) => q.name).sort();
      for (let i = 0; i < questions.length; i++) {
        const answer = faq.mainEntity[i]?.acceptedAnswer?.text;
        if (!answer) addIssue(`${path} FAQ missing answer`);
      }
      const key = JSON.stringify(questions);
      serviceFaqSets.set(path, key);
    }
    if (!crumbs) addIssue(`${path} missing BreadcrumbList`);
    const related = p.internalLinks.filter((h) => SERVICE_SLUGS.includes(h.slice(1)) && `/${h.slice(1)}` !== path);
    if (related.length < 3) addIssue(`${path} has only ${related.length} related service links`);
    if (!p.text.includes("production partner")) addIssue(`${path} missing production-partner disclosure (visible text)`);
    if (!p.imgs.length) addIssue(`${path} has no service images`);
    if (p.h2s.length < 4) addWarning(`${path} has only ${p.h2s.length} h2 headings`);
    const pageService = p.nodes.find((n) => n["@type"] === "Service");
    if (pageService && !p.text.includes(pageService.name.replace(/\s+/g, " ").split(" ")[0])) {
      addWarning(`${path} service name not obvious in visible text`);
    }
  }
  // Category page checks
  if (path.startsWith("/services/") && CATEGORY_SLUGS.includes(path.slice("/services/".length))) {
    const col = findNode(p.nodes, "CollectionPage");
    if (!col || col.mainEntity?.["@type"] !== "ItemList" || !col.mainEntity.itemListElement?.length) addIssue(`${path} CollectionPage/ItemList missing`);
    if (!findNode(p.nodes, "BreadcrumbList")) addIssue(`${path} missing BreadcrumbList`);
  }
  if (path === "/services") {
    const col = findNode(p.nodes, "CollectionPage");
    if (!col || col.mainEntity?.itemListElement?.length !== 18) addIssue("/services ItemList should list 18 services");
    if (!findNode(p.nodes, "FAQPage")) addIssue("/services missing FAQPage");
  }
  if (path === "/") {
    const biz = findNode(p.nodes, "LocalBusiness");
    const site = findNode(p.nodes, "WebSite");
    if (!biz || !site) addIssue("homepage missing LocalBusiness/WebSite JSON-LD");
    if (biz && biz.hasOfferCatalog?.itemListElement?.length !== 18) addIssue("homepage OfferCatalog should contain 18 services");
    if (biz && !biz.hasOfferCatalog.itemListElement.every((s) => s["@type"] === "Service" && s.provider?.["@id"])) {
      addIssue("homepage OfferCatalog services should be typed Service with provider @id");
    }
  }
  if (path === "/portfolio") {
    const gallery = findNode(p.nodes, "ImageGallery");
    if (!gallery) addIssue("/portfolio missing ImageGallery JSON-LD");
    else {
      if (!Array.isArray(gallery.image) || gallery.image.length !== 95) addIssue("/portfolio ImageGallery should have 95 ImageObjects");
      if ("numberOfItems" in gallery) addIssue("/portfolio ImageGallery uses numberOfItems, which is not a valid ImageGallery property");
      if (!gallery.isPartOf?.["@id"]?.endsWith("#website")) addIssue("/portfolio ImageGallery missing isPartOf WebSite");
    }
    if (p.imgs.length < 95) addIssue(`/portfolio renders ${p.imgs.length} images, expected 95`);
  }
  if (path.startsWith("/blog/")) {
    const article = findNode(p.nodes, "Article");
    if (!article) addIssue(`${path} missing Article JSON-LD`);
    else {
      for (const field of ["headline", "description", "datePublished", "dateModified", "author", "publisher", "mainEntityOfPage"]) {
        if (!article[field]) addIssue(`${path} Article missing ${field}`);
      }
      if (!article.publisher?.logo?.url) addIssue(`${path} Article publisher logo missing`);
    }
    if (!findNode(p.nodes, "BreadcrumbList")) addIssue(`${path} missing BreadcrumbList`);
  }
  if (path === "/about" && !findNode(p.nodes, "AboutPage")) addIssue("/about missing AboutPage JSON-LD");
  if (path === "/contact" && !findNode(p.nodes, "ContactPage")) addIssue("/contact missing ContactPage JSON-LD");
}

// FAQ uniqueness across service pages
const faqToPaths = new Map();
for (const [path, key] of serviceFaqSets) {
  if (!faqToPaths.has(key)) faqToPaths.set(key, []);
  faqToPaths.get(key).push(path);
}
for (const paths of faqToPaths.values()) {
  if (paths.length > 1) addIssue(`identical FAQ sets on ${paths.length} service pages (${paths.slice(0, 3).join(", ")}...)`);
}

// --- Internal link checking ----------------------------------------------------
const linkQueue = [...allInternalLinks].filter((h) => !h.startsWith("//"));
const linkResults = new Map();
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (linkQueue.length) {
      const href = linkQueue.shift();
      let pathOnly = href.split("#")[0].split("?")[0];
      if (!pathOnly) continue;
      const url = `${base}${pathOnly}`;
      if (linkResults.has(url)) continue;
      const res = await get(url);
      linkResults.set(url, res.status);
      if (res.status >= 400) addIssue(`broken internal link ${href} => HTTP ${res.status}`);
      if (res.status >= 300 && res.status < 400) addWarning(`internal link redirects ${href} => ${res.status} ${res.location || ""}`);
      if (href.includes("#") && href.split("#")[0]) {
        // fragment links on same page are not verified against DOM here
      }
    }
  }),
);

// --- Extra routes, redirects, security -----------------------------------------
const notFound = await get(`${base}/this-page-should-not-exist-bhargavi-audit`);
if (notFound.status !== 404) addIssue(`unknown URL returned HTTP ${notFound.status} instead of 404`);
const admin = await get(`${base}/admin`);
if (![401, 302, 307, 308].includes(admin.status)) addIssue(`/admin without auth returned HTTP ${admin.status}`);
const apiMcpGet = await get(`${base}/api/mcp`);
if (apiMcpGet.status !== 405) addWarning(`GET /api/mcp returned ${apiMcpGet.status} (expected 405)`);

for (const [from, to] of Object.entries(LEGACY_REDIRECTS)) {
  const res = await get(`${base}${from}`);
  if (![301, 308].includes(res.status)) addIssue(`legacy redirect ${from} returned HTTP ${res.status}`);
  else if (!res.location || !res.location.endsWith(to)) addIssue(`legacy redirect ${from} points to ${res.location}, expected ${to}`);
}

for (const asset of ["/favicon.png", "/apple-icon.png", "/og-default.jpg", "/footer-logo.png"]) {
  const res = await get(`${base}${asset}`);
  if (res.status !== 200) addIssue(`asset ${asset} returned HTTP ${res.status}`);
  else if (asset.endsWith(".png") && !asset.includes("apple-icon") && res.text.length > 50_000) addWarning(`asset ${asset} is large (${Math.round(res.text.length / 1024)} KB)`);
}
for (const asset of ["/favicon.svg", "/footer-logo.svg"]) {
  const res = await get(`${base}${asset}`);
  if (res.status === 200) addWarning(`legacy large asset still served: ${asset} (${Math.round(res.text.length / 1024)} KB)`);
}

// --- AI crawler HTTP access -----------------------------------------------------
const crawlTargets = ["/", "/packaging-cardboard-bulk-printing", "/llms.txt", "/sitemap.xml"];
for (const agent of AI_AGENTS) {
  for (const path of crawlTargets) {
    const res = await get(`${base}${path}`, { headers: { "User-Agent": agent } });
    if (res.status !== 200) {
      addIssue(`${agent} blocked on ${path}: HTTP ${res.status}`);
      continue;
    }
    const html = res.text.toLowerCase();
    if (/captcha|access denied|verify you are human|challenge-platform/.test(html)) addIssue(`${agent} received a challenge on ${path}`);
  }
}

// --- MCP live read-only tools ---------------------------------------------------
async function mcp(method, params) {
  const res = await fetch(`${base}/api/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const text = await res.text();
  if (res.status !== 200) throw new Error(`HTTP ${res.status}`);
  return JSON.parse(text);
}
const mcpSummary = {};
try {
  const init = await mcp("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "audit", version: "1.0.0" } });
  if (init.result?.serverInfo?.name !== "bhargavi-graphics") addIssue("MCP serverInfo.name mismatch");
  if (!/production partner/i.test(init.result?.instructions || "")) addIssue("MCP initialize instructions missing production-partner disclosure");
  const tools = await mcp("tools/list", {});
  const names = (tools.result?.tools || []).map((t) => t.name).sort();
  mcpSummary.tools = names;
  const expected = ["get_contact_info", "get_faqs", "get_pricing_guide", "get_service_details", "get_service_recommendations", "list_services", "submit_enquiry"];
  if (JSON.stringify(names) !== JSON.stringify(expected)) addIssue(`MCP tools/list unexpected: ${names.join(", ")}`);
  async function call(name, args = {}) {
    const r = await mcp("tools/call", { name, arguments: args });
    if (r.result?.isError) throw new Error(`${name} tool error: ${r.result?.content?.[0]?.text}`);
    const text = r.result?.content?.[0]?.text || "";
    return { text, data: JSON.parse(text) };
  }
  const list = await call("list_services");
  mcpSummary.listServices = list.data.count;
  if (list.data.count !== 18) addIssue(`MCP list_services returned ${list.data.count} services`);
  if (!JSON.stringify(list.data).toLowerCase().includes("production partner")) addIssue("MCP list_services missing production partner note");
  const details = await call("get_service_details", { slug: "packaging-cardboard-bulk-printing" });
  if (!/production partner/i.test(details.text)) addIssue("MCP get_service_details missing production partner copy");
  if (!details.data.faqs || details.data.faqs.length < 3) addWarning("MCP get_service_details has no service-specific FAQs");
  const recs = await call("get_service_recommendations", { useCase: "custom printed boxes for a skincare brand" });
  mcpSummary.recommendations = recs.data.recommendedServices?.map((s) => s.slug);
  if (!recs.data.recommendedServices?.some((s) => s.slug === "packaging-cardboard-bulk-printing")) addIssue("MCP recommendations failed for cardboard boxes");
  const pricing = await call("get_pricing_guide");
  if (!pricing.data.minimumOrderQuantity || !pricing.data.productionAndDeliveryTimelines || !pricing.data.pricing) addIssue("MCP pricing guide incomplete");
  const faqs = await call("get_faqs");
  mcpSummary.faqs = faqs.data.faqs?.length || 0;
  if (!faqs.data.faqs?.some((f) => /production partner/i.test(f.answer))) addIssue("MCP get_faqs missing production-partner FAQ");
  const contact = await call("get_contact_info");
  if (contact.data.email !== "rakesh@wedobulkprinting.in") addIssue("MCP contact email mismatch");
  if (!/production partner/i.test(contact.text)) addWarning("MCP get_contact_info missing production partner note");
  mcpSummary.contactEmail = contact.data.email;
} catch (err) {
  addIssue(`MCP live check failed: ${err.message}`);
}

// --- Report -------------------------------------------------------------------
const summary = {
  base,
  auditedAt: new Date().toISOString(),
  sitemapUrls: sitemapUrls.length,
  pagesFetched: pages.size,
  internalLinksChecked: linkResults.size,
  servicePages: [...pages.keys()].filter((u) => SERVICE_SLUGS.includes(new URL(u).pathname.slice(1))).length,
  uniqueTitles: titleSeen.size,
  uniqueDescriptions: descSeen.size,
  jsonLdValidPages: [...pages.values()].filter((p) => p.nodes.length && !p.jsonLdErrors.length).length,
  mcp: mcpSummary,
  pages: metaRows,
  issues,
  warnings,
};

console.log(`\nAudit: ${base}`);
console.log(`Pages: ${summary.pagesFetched}/${summary.sitemapUrls} sitemap URLs | internal links checked: ${summary.internalLinksChecked}`);
console.log(`Unique titles: ${summary.uniqueTitles}/${summary.pagesFetched} | unique descriptions: ${summary.uniqueDescriptions}/${summary.pagesFetched}`);
console.log(`JSON-LD parsed: ${summary.jsonLdValidPages}/${summary.pagesFetched} pages`);
console.log(`MCP: ${JSON.stringify(mcpSummary)}`);
console.log(`\nIssues (${issues.length}):`);
for (const i of issues) console.log(`  ✗ ${i}`);
console.log(`\nWarnings (${warnings.length}):`);
for (const w of warnings) console.log(`  ! ${w}`);
if (jsonPath) {
  fs.writeFileSync(jsonPath, JSON.stringify(summary, null, 2));
  console.log(`\nJSON report: ${jsonPath}`);
}
process.exitCode = issues.length ? 1 : 0;
