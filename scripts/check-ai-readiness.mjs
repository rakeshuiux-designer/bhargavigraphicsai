#!/usr/bin/env node
/**
 * AI / search readiness audit for a running Bhargavi Graphics website.
 *
 * Usage:
 *   node scripts/check-ai-readiness.mjs
 *   node scripts/check-ai-readiness.mjs https://preview-url.vercel.app
 *
 * Read-only: it fetches public pages and calls MCP initialize / tools/list and
 * the read-only get_contact_info tool. It never submits an enquiry.
 */

const base = (process.argv[2] || process.env.AI_CHECK_BASE || "https://www.wedobulkprinting.in").replace(/\/$/, "");
const EXPECTED_EMAIL = "rakesh@wedobulkprinting.in";
const OLD_EMAIL = "bhargavi.designprint@gmail.com";
const STATEMENTS = [
  "Minimum order quantity varies depending on the product and specifications.",
  "Production and delivery timelines are confirmed in the quotation.",
  "Pricing depends on quantity, material, GSM, size, printing and finishing requirements.",
];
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
const EXPECTED_TOOLS = [
  "get_contact_info",
  "get_faqs",
  "get_pricing_guide",
  "get_service_details",
  "get_service_recommendations",
  "list_services",
  "submit_enquiry",
];

let passed = 0;
let failed = 0;
const failures = [];

async function check(name, fn) {
  try {
    const detail = await fn();
    passed++;
    console.log(`  ✓ ${name}${detail ? ` — ${detail}` : ""}`);
  } catch (err) {
    failed++;
    failures.push(`${name}: ${err.message}`);
    console.log(`  ✗ ${name} — ${err.message}`);
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function fetchText(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  return { res, text };
}

async function fetchJsonLd(pageUrl) {
  const { res, text } = await fetchText(pageUrl);
  assert(res.status === 200, `${pageUrl} returned HTTP ${res.status}`);
  const scripts = [...text.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  const nodes = [];
  for (const [, raw] of scripts) {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) nodes.push(...parsed);
    else if (parsed && Array.isArray(parsed["@graph"])) nodes.push(...parsed["@graph"]);
    else nodes.push(parsed);
  }
  return { html: text, nodes, scripts: scripts.map((m) => m[1]) };
}

function findNode(nodes, type) {
  return nodes.find((n) => n && (n["@type"] === type || (Array.isArray(n["@type"]) && n["@type"].includes(type))));
}

function parseRobotsGroups(text) {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) {
      current = null;
      lastWasAgent = false;
      continue;
    }
    const [key, ...rest] = line.split(":");
    const field = key.trim().toLowerCase();
    const value = rest.join(":").trim();
    if (field === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value);
      lastWasAgent = true;
    } else if (current) {
      current.rules.push({ field, value });
      lastWasAgent = false;
    }
  }
  return groups;
}

async function mcp(method, params) {
  const res = await fetch(`${base}/api/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const text = await res.text();
  assert(res.status === 200, `MCP ${method} returned HTTP ${res.status}`);
  return JSON.parse(text);
}

console.log(`\nAI / search readiness audit — ${base}\n`);

// --- robots.txt -------------------------------------------------------------
let robotsText = "";
await check("robots.txt allows OAI-SearchBot and other AI agents on public pages, blocks /admin and /api/", async () => {
  const { res, text } = await fetchText(`${base}/robots.txt`);
  assert(res.status === 200, `HTTP ${res.status}`);
  robotsText = text;
  const groups = parseRobotsGroups(text);
  for (const agent of AI_AGENTS) {
    const group = groups.find((g) => g.agents.some((a) => a.toLowerCase() === agent.toLowerCase()));
    assert(group, `no explicit group for ${agent}`);
    const allowsRoot = group.rules.some((r) => r.field === "allow" && r.value === "/");
    const blocksAdmin = group.rules.some((r) => r.field === "disallow" && r.value === "/admin");
    const blocksApi = group.rules.some((r) => r.field === "disallow" && r.value === "/api/");
    assert(allowsRoot, `${agent} does not Allow: /`);
    assert(blocksAdmin, `${agent} does not Disallow: /admin`);
    assert(blocksApi, `${agent} does not Disallow: /api/`);
  }
  const wildcard = groups.find((g) => g.agents.includes("*"));
  assert(wildcard && wildcard.rules.some((r) => r.field === "disallow" && r.value === "/admin"), "wildcard group missing /admin block");
  assert(/^sitemap:\s*https:\/\//im.test(text), "missing Sitemap directive");
  return `${AI_AGENTS.length} AI agents + wildcard`;
});

// --- llms.txt -----------------------------------------------------------------
await check("llms.txt describes the business, 18 services, contact email, approved wording and MCP", async () => {
  const { res, text } = await fetchText(`${base}/llms.txt`);
  assert(res.status === 200, `HTTP ${res.status}`);
  assert(text.includes("Bhargavi Graphics"), "missing business name");
  assert(text.includes("18 services"), "missing 18 services count");
  assert(text.includes(EXPECTED_EMAIL), "missing public email");
  assert(!text.includes(OLD_EMAIL), "contains old Gmail address");
  for (const s of STATEMENTS) assert(text.includes(s), `missing approved statement: ${s.slice(0, 40)}…`);
  for (const slug of ["packaging-labels", "commercial-printing", "business-stationery", "healthcare-printing", "signage-displays", "apparel-bags-promotional"]) {
    assert(text.includes(`/services/${slug}`), `missing category /services/${slug}`);
  }
  assert(text.includes(`${base}/api/mcp`), "missing MCP endpoint URL");
  assert(text.includes(`${base}/portfolio`), "missing portfolio page link");
  return `${text.length} chars`;
});

// --- sitemap + page status ----------------------------------------------------
let sitemapUrls = [];
await check("sitemap.xml lists all pages and every URL returns HTTP 200", async () => {
  const { res, text } = await fetchText(`${base}/sitemap.xml`);
  assert(res.status === 200, `HTTP ${res.status}`);
  sitemapUrls = [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  assert(new Set(sitemapUrls).size === sitemapUrls.length, "duplicate URLs in sitemap");
  assert(sitemapUrls.length === 41, `expected 41 URLs (11 static + 6 categories + 18 services + 6 guides), got ${sitemapUrls.length}`);
  for (const u of sitemapUrls) assert(u.startsWith(`${base}/`), `unexpected host in sitemap: ${u}`);
  const bad = [];
  const queue = [...sitemapUrls];
  const workers = Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const url = queue.shift();
      const r = await fetch(url, { redirect: "follow" });
      if (r.status !== 200) bad.push(`${url} -> ${r.status}`);
      await r.text();
    }
  });
  await Promise.all(workers);
  assert(bad.length === 0, `non-200 URLs: ${bad.slice(0, 5).join(", ")}`);
  return `${sitemapUrls.length} URLs checked`;
});

// --- homepage metadata + structured data -------------------------------------
await check("homepage has complete SEO/social metadata and LocalBusiness + WebSite JSON-LD", async () => {
  const { html, nodes, scripts } = await fetchJsonLd(`${base}/`);
  assert(/<title>[^<]*Bhargavi Graphics[^<]*<\/title>/i.test(html), "title missing business name");
  assert(/<meta name="description" content="[^"]{50,}"/i.test(html), "meta description missing/short");
  assert(/<link rel="canonical" href="https:\/\/www\.wedobulkprinting\.in\/?"/i.test(html), "canonical link missing");
  assert(/property="og:title"/i.test(html) && /property="og:description"/i.test(html) && /property="og:image"/i.test(html), "Open Graph tags incomplete");
  assert(/name="twitter:card"/i.test(html), "twitter card missing");
  assert(/rel="icon"[^>]*favicon\.svg/i.test(html), "favicon link missing");
  assert(/rel="apple-touch-icon"[^>]*apple-icon\.png/i.test(html), "apple touch icon link missing");

  const business = findNode(nodes, "LocalBusiness");
  assert(business, "LocalBusiness node missing");
  assert(business["@id"]?.endsWith("#business"), "LocalBusiness @id missing");
  assert(business.email === EXPECTED_EMAIL, `business email is ${business.email}`);
  assert(business.telephone, "business telephone missing");
  assert(business.address?.addressLocality === "Hyderabad" && business.address?.addressRegion === "Telangana", "address incomplete");
  assert(business.geo?.latitude && business.geo?.longitude, "geo coordinates missing");
  assert(business.hasMap, "hasMap missing");
  assert(business.openingHoursSpecification?.length >= 1, "opening hours missing");
  const area = JSON.stringify(business.areaServed || "");
  assert(area.includes("Andhra Pradesh") && area.includes("Telangana"), "areaServed missing AP/Telangana");
  const catalog = business.hasOfferCatalog;
  assert(catalog && catalog.itemListElement?.length === 18, `expected 18 services in OfferCatalog, got ${catalog?.itemListElement?.length}`);
  assert(catalog.itemListElement.every((s) => s["@type"] === "Service" && s.name && /^https:\/\//.test(s.url || "")), "catalog items must be Services with names and URLs");
  const website = findNode(nodes, "WebSite");
  assert(website && website["@id"]?.endsWith("#website"), "WebSite node missing");
  assert(website.publisher?.["@id"] === business["@id"], "WebSite publisher should reference business @id");
  assert(!scripts.some((s) => s.includes('"@type":"Offer"')), "must not publish Offer/price data");
  assert(!html.includes(OLD_EMAIL), "homepage contains old Gmail address");
  assert(html.includes(EXPECTED_EMAIL), "homepage missing public email");
  return `${nodes.length} JSON-LD nodes, 18 services`;
});

// --- service page -------------------------------------------------------------
await check("service page has Service, FAQPage and Breadcrumb JSON-LD linked to the business", async () => {
  const { html, nodes, scripts } = await fetchJsonLd(`${base}/packaging-cardboard-bulk-printing`);
  const service = findNode(nodes, "Service");
  assert(service && service.name && service.url?.startsWith(`${base}/`), "Service node missing");
  assert(service.provider?.["@id"]?.endsWith("#business"), "Service provider missing business @id");
  assert(service.areaServed, "Service areaServed missing");
  const faq = findNode(nodes, "FAQPage");
  assert(faq && faq.mainEntity?.length >= 4, "FAQPage missing questions");
  assert(findNode(nodes, "BreadcrumbList"), "BreadcrumbList missing");
  assert(!scripts.some((s) => s.includes('"@type":"Offer"')), "service page must not publish Offer/price data");
  assert(/rel="canonical" href="https:\/\/www\.wedobulkprinting\.in\/packaging-cardboard-bulk-printing"/.test(html), "canonical missing");
  return `${faq.mainEntity.length} FAQs`;
});

// --- services hub + category --------------------------------------------------
await check("services hub lists 18 services and FAQs in JSON-LD", async () => {
  const { nodes } = await fetchJsonLd(`${base}/services`);
  const page = findNode(nodes, "CollectionPage");
  assert(page && page.about?.["@id"]?.endsWith("#business"), "CollectionPage missing business reference");
  assert(page.mainEntity?.["@type"] === "ItemList" && page.mainEntity.itemListElement?.length === 18, "expected ItemList of 18 services");
  assert(findNode(nodes, "FAQPage"), "FAQPage missing on /services");
  return "18 services + FAQPage";
});

await check("category page has CollectionPage ItemList and breadcrumb", async () => {
  const { nodes } = await fetchJsonLd(`${base}/services/packaging-labels`);
  const page = findNode(nodes, "CollectionPage");
  assert(page && page.mainEntity?.itemListElement?.length >= 1, "category ItemList empty");
  assert(page.isPartOf?.["@id"]?.endsWith("#website"), "category page missing WebSite reference");
  assert(findNode(nodes, "BreadcrumbList"), "category breadcrumb missing");
  return `${page.mainEntity.itemListElement.length} services`;
});

// --- portfolio -----------------------------------------------------------------
await check("portfolio page has ImageGallery JSON-LD for all 95 images and reachable samples", async () => {
  const { html, nodes } = await fetchJsonLd(`${base}/portfolio`);
  const page = findNode(nodes, "CollectionPage");
  assert(page && page.mainEntity?.["@type"] === "ImageGallery", "ImageGallery missing");
  assert(page.mainEntity.numberOfItems === 95, `expected 95 portfolio items, got ${page.mainEntity.numberOfItems}`);
  const images = page.mainEntity.image || [];
  assert(images.length === 95, `expected 95 ImageObjects, got ${images.length}`);
  for (const img of images) {
    assert(img.contentUrl?.startsWith(`${base}/portfolio/`), `unexpected image URL ${img.contentUrl}`);
    assert(img.width > 0 && img.height > 0, "image dimensions missing");
  }
  for (const idx of [0, 47, 94]) {
    const r = await fetch(images[idx].contentUrl);
    assert(r.status === 200, `portfolio image ${images[idx].contentUrl} returned ${r.status}`);
  }
  const visibleItems = (html.match(/class="portfolio-item"/g) || []).length;
  assert(visibleItems === 95, `expected 95 rendered portfolio items, got ${visibleItems}`);
  return "95 images in schema and HTML";
});

// --- about / contact / guide ---------------------------------------------------
await check("about and contact pages expose AboutPage / ContactPage JSON-LD", async () => {
  const about = await fetchJsonLd(`${base}/about`);
  const aboutPage = findNode(about.nodes, "AboutPage");
  assert(aboutPage && aboutPage.mainEntity?.["@id"]?.endsWith("#business"), "AboutPage missing business reference");
  const contact = await fetchJsonLd(`${base}/contact`);
  const contactPage = findNode(contact.nodes, "ContactPage");
  assert(contactPage && contactPage.mainEntity?.["@id"]?.endsWith("#business"), "ContactPage missing business reference");
  assert(contact.html.includes(EXPECTED_EMAIL), "contact page missing public email");
  return "AboutPage + ContactPage";
});

await check("guide article has Article JSON-LD with publisher/author and dates", async () => {
  const { nodes } = await fetchJsonLd(`${base}/blog/bulk-cardboard-box-printing-guide-hyderabad`);
  const article = findNode(nodes, "Article");
  assert(article && article.headline && article.datePublished && article.dateModified, "Article fields incomplete");
  assert(article.publisher?.["@id"]?.endsWith("#business"), "publisher missing business @id");
  assert(article.publisher?.logo?.url, "publisher logo missing");
  assert(article.author?.name, "author missing");
  assert(findNode(nodes, "BreadcrumbList"), "article breadcrumb missing");
  return "Article + Breadcrumb";
});

// --- static assets --------------------------------------------------------------
await check("favicon, apple icon, OG image and footer logo are served", async () => {
  for (const p of ["/favicon.svg", "/apple-icon.png", "/og-default.jpg", "/footer-logo.svg"]) {
    const r = await fetch(`${base}${p}`);
    assert(r.status === 200, `${p} returned ${r.status}`);
  }
  return "4 assets";
});

// --- MCP endpoint ----------------------------------------------------------------
await check("MCP endpoint initializes, lists 7 tools and returns the public contact email", async () => {
  const init = await mcp("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "ai-readiness-audit", version: "1.0.0" },
  });
  assert(init.result?.serverInfo?.name === "bhargavi-graphics", "unexpected serverInfo.name");
  assert(typeof init.result?.instructions === "string" && /Bhargavi Graphics/.test(init.result.instructions), "instructions missing");

  const list = await mcp("tools/list", {});
  const names = (list.result?.tools || []).map((t) => t.name).sort();
  assert(JSON.stringify(names) === JSON.stringify(EXPECTED_TOOLS), `unexpected tool list: ${names.join(", ")}`);

  const contact = await mcp("tools/call", { name: "get_contact_info", arguments: {} });
  const payload = JSON.parse(contact.result?.content?.[0]?.text || "{}");
  const serialized = JSON.stringify(payload);
  assert(serialized.includes(EXPECTED_EMAIL), `MCP contact info does not include ${EXPECTED_EMAIL}`);
  assert(!serialized.includes(OLD_EMAIL), "MCP contact info contains old Gmail address");
  return "initialize + 7 tools + contact email";
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) {
  console.log("\nFailures:");
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
