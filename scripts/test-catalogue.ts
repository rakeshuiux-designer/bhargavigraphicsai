/**
 * Catalogue, approved-wording and recommendation tests.
 * Run:  npm run test:catalogue
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  categories,
  products,
  faqs,
  findProduct,
  productsByCategory,
  recommendServices,
  relatedServices,
  serviceGallery,
  serviceMoq,
  serviceTurnaround,
  serviceFaqs,
} from "../lib/products";
import { STATEMENTS, SITE, PRODUCTION_PARTNER_NOTE } from "../lib/config";
import * as mirror from "../mcp-server/src/services";

const ROOT = process.cwd();
const EXPECTED_STATEMENTS = {
  moq: "Minimum order quantity varies depending on the product and specifications.",
  turnaround: "Production and delivery timelines are confirmed in the quotation.",
  pricing: "Pricing depends on quantity, material, GSM, size, printing and finishing requirements.",
};
const EXPECTED_CATEGORIES: [string, string, number][] = [
  ["packaging-labels", "Packaging & Labels", 4],
  ["commercial-printing", "Commercial & Marketing Print", 2],
  ["business-stationery", "Business Stationery & Cards", 4],
  ["healthcare-printing", "Healthcare & Institutional Printing", 1],
  ["signage-displays", "Signage & Displays", 2],
  ["apparel-bags-promotional", "Apparel, Bags & Promotional", 5],
];
const EXPECTED_SLUGS = [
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

const passed: string[] = [];
function test(name: string, fn: () => void) {
  fn();
  passed.push(name);
  console.log(`  ✓ ${name}`);
}

console.log("Catalogue & wording tests");

test("approved MOQ, timeline and pricing statements are exact", () => {
  assert.deepEqual(STATEMENTS, EXPECTED_STATEMENTS);
  assert.equal(mirror.STATEMENTS.moq, EXPECTED_STATEMENTS.moq);
  assert.equal(mirror.STATEMENTS.turnaround, EXPECTED_STATEMENTS.turnaround);
  assert.equal(mirror.STATEMENTS.pricing, EXPECTED_STATEMENTS.pricing);
});

test("six approved categories with expected names and service counts", () => {
  assert.equal(categories.length, 6);
  for (let i = 0; i < EXPECTED_CATEGORIES.length; i += 1) {
    const [slug, name, count] = EXPECTED_CATEGORIES[i];
    const c = categories[i];
    assert.equal(c.slug, slug);
    assert.equal(c.name, name);
    assert.equal(productsByCategory(slug).length, count, `count for ${slug}`);
    assert.ok(c.metaTitle && c.metaDescription && c.intro && c.short, `category ${slug} fields`);
  }
});

test("exactly the 18 existing services are published, with unique slugs and valid categories", () => {
  assert.equal(products.length, 18);
  assert.deepEqual(products.map((p) => p.slug), EXPECTED_SLUGS);
  assert.equal(new Set(products.map((p) => p.slug)).size, 18);
  const categorySlugs = new Set(categories.map((c) => c.slug));
  for (const p of products) {
    assert.ok(categorySlugs.has(p.category), `${p.slug} has valid category`);
    assert.ok(p.name && p.short && p.intro && p.uses.length > 0, `${p.slug} has content`);
    assert.equal(p.moq, undefined, `${p.slug} must not have an unconfirmed MOQ override`);
    assert.equal(p.turnaround, undefined, `${p.slug} must not have an unconfirmed turnaround override`);
  }
});

test("12 pending service slots are not published", () => {
  const combined = [
    ...products.map((p) => p.name),
    ...products.map((p) => p.slug),
    ...categories.map((c) => c.metaTitle),
    ...categories.map((c) => c.intro),
  ]
    .join(" ")
    .toLowerCase();
  const pendingTerms = [
    "paper carry bag",
    "food packaging box",
    "posters",
    "calendars",
    "diaries",
    "invitation",
    "wedding",
    "menu cards",
    "notebooks",
    "registers",
    "spiral binding",
    "lamination /",
    "photocopy",
    "prescription pad",
    "case sheet",
    "acrylic",
    "sunboard",
    "glow-sign",
    "danglers",
    "shelf talkers",
    "pos displays",
    "mugs",
    "pens",
    "drinkware",
    "mementos",
    "trophies",
    "photo frames",
  ];
  for (const term of pendingTerms) {
    assert.ok(!combined.includes(term), `pending slot term should not be published: ${term}`);
  }
});

test("all service and gallery images exist on disk (no broken galleries)", () => {
  for (const p of products) {
    const gallery = serviceGallery(p);
    assert.ok(gallery.length >= 1, `${p.slug} has at least one gallery image`);
    assert.ok(gallery.length <= 3, `${p.slug} has at most three gallery images`);
    assert.equal(new Set(gallery).size, gallery.length, `${p.slug} gallery has no duplicates`);
    assert.equal(gallery[0], `/products/${p.slug}-1.jpg`, `${p.slug} primary image`);
    for (const src of gallery) {
      const file = path.join(ROOT, "public", src.replace(/^\//, ""));
      assert.ok(fs.existsSync(file), `missing image for ${p.slug}: ${src}`);
      assert.ok(!src.endsWith(".png"), `${p.slug} should use optimised assets, not heavy PNGs`);
    }
  }
});

test("shared FAQs and helpers use only approved wording", () => {
  const faqMap = new Map(faqs);
  assert.ok(faqMap.get("What is the minimum order quantity?")?.includes(STATEMENTS.moq));
  assert.ok(faqMap.get("How is pricing calculated?")?.includes(STATEMENTS.pricing));
  assert.ok(faqMap.get("What is the typical turnaround time?")?.includes(STATEMENTS.turnaround));
  assert.match(faqMap.get("Which areas do you deliver to?") || "", /Andhra Pradesh and Telangana/);
  assert.equal(faqMap.get("Who does the printing?"), PRODUCTION_PARTNER_NOTE);
  assert.equal(mirror.PRODUCTION_PARTNER_NOTE, PRODUCTION_PARTNER_NOTE);
  for (const p of products) {
    assert.equal(serviceMoq(p), STATEMENTS.moq);
    assert.equal(serviceTurnaround(p), STATEMENTS.turnaround);
    const derived = serviceFaqs(p);
    assert.equal(derived.length, 3, `${p.slug} has three service-specific FAQs`);
    for (const [q, a] of derived) {
      assert.ok(q.includes(p.name) || /What details should I share/.test(q), `${p.slug} FAQ is service-specific: ${q}`);
      assert.ok(a.length > 40, `${p.slug} FAQ answer has substance`);
    }
    assert.deepEqual(mirror.serviceFaqs(mirror.findProduct(p.slug)!), derived, `${p.slug} mirror serviceFaqs match`);
  }
  assert.equal(new Set(products.map((p) => JSON.stringify(serviceFaqs(p)))).size, products.length, "service FAQ sets are unique per service");
});

test("service area is Andhra Pradesh and Telangana everywhere in config", () => {
  assert.equal(SITE.serviceArea, "Andhra Pradesh and Telangana");
  assert.ok(SITE.areaServed.includes("Andhra Pradesh"));
  assert.ok(SITE.areaServed.includes("Telangana"));
  assert.ok(!JSON.stringify(SITE).includes("South India"));
  assert.equal(mirror.SITE.serviceArea, SITE.serviceArea);
  assert.deepEqual(mirror.SITE.areaServed, SITE.areaServed);
});

test("recommendations use whole-word matching and return nothing for unknown use cases", () => {
  const cardboard = recommendServices("cardboard boxes for a cosmetics brand").map((p) => p.slug);
  assert.ok(cardboard.includes("packaging-cardboard-bulk-printing"));
  assert.ok(!cardboard.includes("visiting-card-printing"), "cardboard must not match cards");

  const rigid = recommendServices("rigid boxes for a skincare brand").map((p) => p.slug);
  assert.ok(rigid.includes("packaging-cardboard-bulk-printing") || rigid.includes("flute-board-printing"));
  assert.ok(!rigid.includes("id-cards"), "rigid must not match id");

  const holiday = recommendServices("holiday gifts for staff").map((p) => p.slug);
  assert.ok(holiday.includes("gift-items-printing"));
  assert.ok(!holiday.includes("id-cards"), "holiday must not match id");

  const cards = recommendServices("business cards for a salon").map((p) => p.slug);
  assert.equal(cards[0], "visiting-card-printing");

  const tees = recommendServices("T-shirts for an event").map((p) => p.slug);
  assert.ok(tees.includes("cloth-printing"));
  assert.ok(tees.includes("screen-printing"));

  const jute = recommendServices("printed jute carry bags").map((p) => p.slug);
  assert.equal(jute[0], "jute-carry-bags-printing");

  assert.deepEqual(recommendServices(""), []);
  assert.deepEqual(recommendServices("quantum flux capacitor"), []);
});

test("standalone MCP mirror stays in sync with the website catalogue", () => {
  assert.equal(mirror.categories.length, categories.length);
  for (let i = 0; i < categories.length; i += 1) {
    assert.equal(mirror.categories[i].slug, categories[i].slug);
    assert.equal(mirror.categories[i].name, categories[i].name);
    assert.equal(mirror.categories[i].short, categories[i].short);
    assert.equal(mirror.categories[i].intro, categories[i].intro);
  }
  assert.equal(mirror.products.length, products.length);
  for (const p of products) {
    const m = mirror.findProduct(p.slug);
    assert.ok(m, `mirror has ${p.slug}`);
    assert.equal(m!.name, p.name);
    assert.equal(m!.category, p.category);
    assert.equal(m!.short, p.short);
    assert.equal(m!.intro, p.intro);
    assert.deepEqual(m!.uses, p.uses);
    assert.equal(m!.bestFor, p.bestFor);
    assert.deepEqual(m!.gallery, p.gallery);
    assert.equal(m!.moq, undefined);
    assert.equal(m!.turnaround, undefined);
  }
  assert.deepEqual(mirror.FAQS, faqs);
  assert.ok(llmsIncludesProductionNote());

  for (const useCase of [
    "cardboard boxes for a cosmetics brand",
    "rigid boxes for skincare",
    "holiday gifts",
    "business cards",
    "quantum flux capacitor",
  ]) {
    assert.deepEqual(
      mirror.recommendServices(useCase),
      recommendServices(useCase).map((p) => p.slug),
      `mirror recommendations for: ${useCase}`,
    );
  }
});

test("related services are contextual, distinct and valid", () => {
  for (const p of products) {
    const related = relatedServices(p.slug, 3);
    assert.equal(related.length, 3, `${p.slug} has 3 related services`);
    assert.equal(new Set(related.map((r) => r.slug)).size, 3);
    assert.ok(related.every((r) => r.slug !== p.slug && findProduct(r.slug)));
  }
});

test("no outdated MOQ, turnaround or service-area claims remain in public copy or MCP", () => {
  const files = [
    "lib/products.ts",
    "lib/config.ts",
    "lib/categories.ts",
    "lib/mcp.ts",
    "app/page.tsx",
    "app/[slug]/page.tsx",
    "app/layout.tsx",
    "app/services/page.tsx",
    "app/services/[category]/page.tsx",
    "app/request-a-quote/page.tsx",
    "app/blog/page.tsx",
    "app/blog/[slug]/page.tsx",
    "app/blog/data.ts",
    "components/QuoteForm.tsx",
    "components/ServiceGroups.tsx",
    "public/llms.txt",
    "mcp-server/src/services.ts",
    "mcp-server/src/server.ts",
  ];
  const forbidden = /(500\+|500 pieces|around 3 days|~3 days|3 days after|South India|MOQ starts|Typical turnaround:|max 5 MB)/i;
  for (const rel of files) {
    const text = fs.readFileSync(path.join(ROOT, rel), "utf8");
    const match = text.match(forbidden);
    assert.equal(match, null, `${rel} contains outdated wording: ${match?.[0]}`);
  }
});

test("llms.txt lists the 18 services and six category hubs with approved wording", () => {
  const llms = fs.readFileSync(path.join(ROOT, "public", "llms.txt"), "utf8");
  for (const statement of Object.values(STATEMENTS)) {
    assert.ok(llms.includes(statement), `llms.txt should include: ${statement}`);
  }
  for (const c of categories) {
    assert.ok(llms.includes(`/services/${c.slug}`), `llms.txt should link category ${c.slug}`);
    assert.ok(llms.includes(c.name), `llms.txt should name category ${c.name}`);
  }
  for (const p of products) {
    assert.ok(llms.includes(`https://www.wedobulkprinting.in/${p.slug}`), `llms.txt should link ${p.slug}`);
  }
  assert.match(llms, /Andhra Pradesh and Telangana/);
  assert.ok(llms.includes("production partners"), "llms.txt should disclose production partners");
  assert.ok(llms.includes(PRODUCTION_PARTNER_NOTE), "llms.txt should carry the approved production-partner note");
});

function llmsIncludesProductionNote() {
  return fs.readFileSync(path.join(ROOT, "public", "llms.txt"), "utf8").includes(PRODUCTION_PARTNER_NOTE);
}

console.log(`\n${passed.length} catalogue tests passed.`);
