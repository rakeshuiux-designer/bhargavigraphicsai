import { categories, type CategorySlug } from "./categories";
import { SITE, STATEMENTS, PRODUCTION_PARTNER_NOTE } from "./config";

export { categories };
export type { CategorySlug };

/**
 * Service catalogue — the 18 existing services only.
 * The 12 additional service slots are pending owner confirmation and must not
 * be added here or published until approved.
 *
 * MOQ and turnaround are NOT universal: owner-approved general statements are
 * exported from lib/config.ts (STATEMENTS) and shown on every service. A
 * per-service override (moq / turnaround) may only be added once confirmed.
 */
export type Product = {
  slug: string;
  name: string;
  category: CategorySlug;
  short: string;
  intro: string;
  uses: string[];
  image?: string;
  gallery?: string[];
  /** Confirmed per-service override only; otherwise the approved general statement is used. */
  moq?: string;
  /** Confirmed per-service override only; otherwise the approved general statement is used. */
  turnaround?: string;
  bestFor?: string;
  /** Optional shorter page title for metadata when the service name is too long. */
  metaTitle?: string;
};

const P = (
  slug: string,
  category: CategorySlug,
  name: string,
  short: string,
  intro: string,
  uses: string[],
  bestFor?: string,
  galleryExtra: string[] = [],
  metaTitle?: string,
): Product => {
  const image = `/products/${slug}-1.jpg`;
  return {
    slug,
    category,
    name,
    short,
    intro,
    uses,
    image,
    gallery: galleryExtra.length ? [image, ...galleryExtra] : [image],
    bestFor,
    ...(metaTitle ? { metaTitle } : {}),
  };
};

export const products: Product[] = [
  P(
    "packaging-cardboard-bulk-printing",
    "packaging-labels",
    "Packaging / Cardboard Bulk Printing",
    "Custom packaging and cardboard box printing for products and bulk orders.",
    "Customised packaging and cardboard box printing for brands, manufacturers, and bulk business requirements. Printing for boxes and packaging is arranged through production partners to your size, material, and branding needs.",
    ["Product packaging boxes", "Cardboard & folding cartons", "Custom sizes and styles", "Bulk order printing"],
    "Brands, manufacturers, FMCG, e-commerce, bulk product packaging",
  ),
  P(
    "flute-board-printing",
    "packaging-labels",
    "Flute Board Printing",
    "Printed flute boards and corrugated packaging.",
    "Printed flute board and corrugated packaging, plus display solutions for products.",
    ["Corrugated packaging", "Display packaging", "Custom printed boards", "Product displays"],
    "Product shipping boxes, retail displays, corrugated cartons",
    ["/products/flute-board-printing-2.svg", "/products/flute-board-printing-3.svg"],
  ),
  P(
    "cloth-printing",
    "apparel-bags-promotional",
    "Cloth Printing (T-Shirts & Cloth Flags)",
    "Custom printing on T-shirts, cloth flags and fabric.",
    "Printing on cloth for T-shirts, cloth flags, banners, promotional materials and other fabric applications.",
    ["T-shirt printing", "Cloth flags", "Fabric banners", "Promotional cloth items"],
    "Corporate apparel, promotional T-shirts, event flags, fabric branding",
    ["/products/cloth-printing-2.svg", "/products/cloth-printing-3.svg"],
    "T-Shirt & Cloth Flag Printing in Hyderabad",
  ),
  P(
    "brochure-printing",
    "commercial-printing",
    "Brochures / Catalogues",
    "Bi-fold, tri-fold and multi-page brochures and catalogues.",
    "Corporate and promotional brochures and product catalogues, printed to your specifications.",
    ["Bi-fold and tri-fold", "Multi-page brochures", "Product catalogues", "Marketing handouts"],
    "Corporate profiles, product catalogues, marketing collateral",
    ["/products/brochure-printing-2.svg", "/products/brochure-printing-3.svg"],
  ),
  P(
    "flyers-pamphlets",
    "commercial-printing",
    "Flyers / Pamphlets",
    "Promotional flyers and pamphlets for marketing and events.",
    "High-quality flyers and pamphlets for promotions, offers, events, and business marketing.",
    ["Promotional flyers", "Pamphlets", "Event handouts", "Business marketing prints"],
    "Event promotions, sales offers, local marketing, awareness campaigns",
  ),
  P(
    "id-cards",
    "business-stationery",
    "ID Cards",
    "Professional ID cards for staff, students and events.",
    "Custom ID card printing for offices, schools, events, and organisations with clear details and professional finish.",
    ["Employee ID cards", "Student ID cards", "Event/pass cards", "Custom layouts"],
    "Office staff IDs, student cards, event passes, membership cards",
  ),
  P(
    "bill-books",
    "business-stationery",
    "Bill Books / Voucher Books",
    "Custom bill books and voucher books for business use.",
    "Printed bill books, voucher books, and receipt books with your business details and numbering requirements.",
    ["Bill books", "Voucher books", "Receipt books", "Custom business formats"],
    "Retail billing, service invoices, restaurant vouchers, receipt books",
  ),
  P(
    "letterhead-printing",
    "business-stationery",
    "Letterheads Printing",
    "Corporate letterheads and business stationery.",
    "Customised letterheads and office stationery for a professional look.",
    ["Letterheads", "Business stationery", "Office print materials", "Branded documents"],
    "Corporate stationery, official letters, branded documents",
    ["/products/letterhead-printing-2.svg", "/products/letterhead-printing-3.svg"],
  ),
  P(
    "visiting-card-printing",
    "business-stationery",
    "Visiting Cards",
    "Corporate and premium business cards.",
    "Single and double-sided visiting cards in different papers and finishes.",
    ["Corporate cards", "Premium cards", "Paper and finish options", "Double-sided cards"],
    "Business networking, corporate identity, professional introductions",
    ["/products/visiting-card-printing-2.svg", "/products/visiting-card-printing-3.svg"],
  ),
  P(
    "pouches-printing",
    "packaging-labels",
    "Packing Pouches Printing",
    "Printed flexible packaging pouches.",
    "Branded stand-up and flexible packaging pouches for your products.",
    ["Stand-up pouches", "Custom branded pouches", "Product pouches", "Flexible packaging"],
    "Food packaging, snack pouches, liquid packaging, retail product pouches",
    ["/products/pouches-printing-2.svg", "/products/pouches-printing-3.svg"],
  ),
  P(
    "labels-stickers-printing",
    "packaging-labels",
    "Labels / Stickers",
    "Product labels, roll labels and die-cut stickers.",
    "Labels and stickers in custom shapes, materials and finishes for products, packaging and promotions.",
    ["Roll labels", "Die-cut stickers", "Packaging labels", "Promotional stickers"],
    "Product labeling, branding stickers, packaging seals, promotional giveaways",
    ["/products/labels-stickers-printing-2.svg", "/products/labels-stickers-printing-3.svg"],
  ),
  P(
    "screen-printing",
    "apparel-bags-promotional",
    "Screen Printing",
    "Screen printing for fabric, promotional and custom items.",
    "Screen printing services for garments, promotional materials, and custom business needs.",
    ["Garment printing", "Promotional items", "Custom screen prints", "Bulk orders"],
    "Custom T-shirts, bulk garment printing, promotional merchandise",
  ),
  P(
    "gift-items-printing",
    "apparel-bags-promotional",
    "Gift Items Printing",
    "Custom printed gift items for branding and promotions.",
    "Personalised and branded gift item printing for corporate gifting, events, and promotions.",
    ["Corporate gifts", "Promotional gifts", "Custom branded items", "Event giveaways"],
    "Corporate gifting, employee appreciation, event souvenirs, client gifts",
  ),
  P(
    "flex-vinyl-printing",
    "signage-displays",
    "Flex & Vinyl Printing",
    "Flex banners and vinyl prints for outdoor and indoor promotion.",
    "Flex and vinyl printing for banners, shop branding, promotions, and events.",
    ["Flex banners", "Vinyl prints", "Shop/outdoor branding", "Event displays"],
    "Shop signage, outdoor banners, event backdrops, street promotions",
  ),
  P(
    "jute-carry-bags-printing",
    "apparel-bags-promotional",
    "Jute Bags / Carry Bags Printing",
    "Printed jute bags and carry bags for branding and packaging.",
    "Custom printed jute bags and carry bags for shops, promotions, events, and eco-friendly branding.",
    ["Jute bags", "Carry bags", "Branded bags", "Promotional bags"],
    "Retail carry bags, eco-friendly packaging, event tote bags, brand giveaways",
  ),
  P(
    "hoarding-stalls-standees",
    "signage-displays",
    "Hoarding / Stalls / Standees Making",
    "Hoardings, stalls and standees for promotions and events.",
    "Branding and display solutions including hoardings, stall graphics, and standees for events and promotions.",
    ["Hoardings", "Stall branding", "Standees", "Event displays"],
    "Trade show stalls, exhibition stands, shop hoardings, event standees",
  ),
  P(
    "key-chains-printing",
    "apparel-bags-promotional",
    "Key Chains Printing",
    "Custom printed key chains for gifts and promotions.",
    "Custom key chain printing for branding, giveaways, and personalised gifts.",
    ["Promotional key chains", "Branded key chains", "Gift key chains", "Custom designs"],
    "Corporate giveaways, conference gifts, promotional merchandise",
  ),
  P(
    "report-covers-files",
    "healthcare-printing",
    "OP Files, X-Ray Covers, Report Covers",
    "Printed files and covers for hospitals, clinics and offices.",
    "Custom printed OP files, X-ray covers, report covers, and office file products for professional use.",
    ["OP files", "X-ray covers", "Report covers", "Office file printing"],
    "Hospitals, clinics, diagnostic centers, offices, patient file management",
  ),
];

export const faqs: [string, string][] = [
  [
    "What is the minimum order quantity?",
    `${STATEMENTS.moq} Share your requirement and we will confirm the exact MOQ in your quotation.`,
  ],
  [
    "How is pricing calculated?",
    `${STATEMENTS.pricing} Share your specifications and we will prepare a custom quotation.`,
  ],
  ["Who does the printing?", PRODUCTION_PARTNER_NOTE],
  [
    "What is the typical turnaround time?",
    `${STATEMENTS.turnaround} Share your quantity, specifications and delivery location so we can confirm the schedule.`,
  ],
  ["Can I provide my own design?", "Yes. You can upload your own artwork/design with your enquiry. We also provide graphic design support if you need help."],
  ["Do you offer customised sizes?", "Yes. Custom sizes and specifications are available based on your product and packaging needs."],
  ["Do you provide design assistance?", "Yes. Our team can assist with graphic design and print-ready artwork. Mention your requirement in the form."],
  ["Which areas do you deliver to?", "We serve customers across Andhra Pradesh and Telangana, with our base in Hyderabad."],
  [
    "How can I get a quotation and pay?",
    "Submit the quotation form or message us on WhatsApp with your specs. Quotations are shared based on requirements. Payment is accepted mainly via Bank Transfer / UPI.",
  ],
];

/** Approved general statements — used unless a confirmed per-service override exists. */
export function serviceMoq(p: Product): string {
  return p.moq || STATEMENTS.moq;
}

export function serviceTurnaround(p: Product): string {
  return p.turnaround || STATEMENTS.turnaround;
}

/**
 * Three deterministic, service-specific FAQs derived from the service's
 * approved name, uses, bestFor and general statements. Mirrored in
 * mcp-server/src/services.ts and covered by scripts/test-catalogue.ts.
 */
export function serviceFaqs(p: Product): [string, string][] {
  const samples = p.uses.slice(0, 3).join(", ").toLowerCase();
  const bestFor = (p.bestFor || `businesses across ${SITE.serviceArea}`).replace(/\.$/, "");
  return [
    [
      `What can I order under ${p.name}?`,
      `${SITE.name} coordinates ${p.name} for ${samples}, among other requirements. Share your specification for a custom quotation.`,
    ],
    [
      `Who is ${p.name} suitable for?`,
      `Typical users include ${bestFor}. Share your requirement and we will confirm the right option and quotation.`,
    ],
    [
      `What details should I share for ${p.name}?`,
      `Share quantity, size, material, colour, finishing and delivery location. ${STATEMENTS.moq} ${STATEMENTS.turnaround} ${STATEMENTS.pricing}`,
    ],
  ];
}

export function findProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function productsByCategory(category: CategorySlug | string): Product[] {
  return products.filter((p) => p.category === category);
}

export function serviceGallery(p: Product): string[] {
  if (p.gallery && p.gallery.length) return p.gallery;
  return p.image ? [p.image] : [];
}

export function categoryName(slug: CategorySlug | string): string {
  return categories.find((c) => c.slug === slug)?.name || "";
}

/** Contextual related services (3), never arbitrary first products. */
const RELATED: Record<string, string[]> = {
  "packaging-cardboard-bulk-printing": ["flute-board-printing", "pouches-printing", "labels-stickers-printing"],
  "flute-board-printing": ["packaging-cardboard-bulk-printing", "hoarding-stalls-standees", "labels-stickers-printing"],
  "cloth-printing": ["screen-printing", "gift-items-printing", "jute-carry-bags-printing"],
  "brochure-printing": ["flyers-pamphlets", "visiting-card-printing", "letterhead-printing"],
  "flyers-pamphlets": ["brochure-printing", "flex-vinyl-printing", "visiting-card-printing"],
  "id-cards": ["letterhead-printing", "bill-books", "visiting-card-printing"],
  "bill-books": ["letterhead-printing", "visiting-card-printing", "id-cards"],
  "letterhead-printing": ["visiting-card-printing", "bill-books", "brochure-printing"],
  "visiting-card-printing": ["letterhead-printing", "brochure-printing", "flyers-pamphlets"],
  "pouches-printing": ["labels-stickers-printing", "packaging-cardboard-bulk-printing", "flute-board-printing"],
  "labels-stickers-printing": ["pouches-printing", "packaging-cardboard-bulk-printing", "visiting-card-printing"],
  "screen-printing": ["cloth-printing", "gift-items-printing", "key-chains-printing"],
  "gift-items-printing": ["key-chains-printing", "cloth-printing", "screen-printing"],
  "flex-vinyl-printing": ["hoarding-stalls-standees", "flyers-pamphlets", "brochure-printing"],
  "jute-carry-bags-printing": ["cloth-printing", "screen-printing", "gift-items-printing"],
  "hoarding-stalls-standees": ["flex-vinyl-printing", "flyers-pamphlets", "brochure-printing"],
  "key-chains-printing": ["gift-items-printing", "screen-printing", "visiting-card-printing"],
  "report-covers-files": ["letterhead-printing", "bill-books", "brochure-printing"],
};

export function relatedServices(slug: string, limit = 3): Product[] {
  const p = findProduct(slug);
  if (!p) return [];
  const explicit = (RELATED[slug] || [])
    .map((s) => findProduct(s))
    .filter((x): x is Product => Boolean(x) && x!.slug !== slug);
  const sameCategory = products.filter((x) => x.category === p.category && x.slug !== slug);
  const seen = new Set<string>();
  const result: Product[] = [];
  for (const candidate of [...explicit, ...sameCategory]) {
    if (seen.has(candidate.slug)) continue;
    seen.add(candidate.slug);
    result.push(candidate);
    if (result.length >= limit) break;
  }
  return result;
}

/**
 * Keyword rules for use-case recommendations.
 * Matching uses word boundaries (so "rigid" does not match "id" and
 * "cardboard" does not match "card"), and longer phrases score higher than
 * generic words. No match returns an empty list instead of arbitrary services.
 */
const RECOMMENDATION_RULES: { triggers: string[]; slugs: string[] }[] = [
  {
    triggers: ["packaging", "packing"],
    slugs: ["packaging-cardboard-bulk-printing", "flute-board-printing", "pouches-printing"],
  },
  {
    triggers: ["box", "boxes", "carton", "cartons", "cardboard", "corrugated", "flute", "flute board"],
    slugs: ["packaging-cardboard-bulk-printing", "flute-board-printing"],
  },
  {
    triggers: ["pouch", "pouches", "stand-up pouch", "stand up pouch", "zipper pouch", "flexible packaging"],
    slugs: ["pouches-printing"],
  },
  {
    triggers: ["label", "labels", "sticker", "stickers", "roll label", "roll labels", "die-cut sticker", "die-cut stickers"],
    slugs: ["labels-stickers-printing"],
  },
  {
    triggers: ["brochure", "brochures", "catalogue", "catalogues", "catalog", "catalogs", "booklet", "booklets"],
    slugs: ["brochure-printing"],
  },
  {
    triggers: ["flyer", "flyers", "pamphlet", "pamphlets", "handout", "handouts"],
    slugs: ["flyers-pamphlets"],
  },
  {
    triggers: ["letterhead", "letterheads", "letter head", "letter heads"],
    slugs: ["letterhead-printing"],
  },
  {
    triggers: ["stationery"],
    slugs: ["letterhead-printing", "visiting-card-printing", "bill-books"],
  },
  {
    triggers: ["visiting card", "visiting cards", "business card", "business cards", "card", "cards"],
    slugs: ["visiting-card-printing"],
  },
  {
    triggers: ["bill book", "bill books", "bill", "bills", "receipt", "receipts", "voucher", "vouchers", "invoice book", "receipt book"],
    slugs: ["bill-books"],
  },
  {
    triggers: ["id card", "id cards", "identity card", "identity cards", "staff id", "student id", "employee id", "event pass", "event passes", "id"],
    slugs: ["id-cards"],
  },
  {
    triggers: ["t-shirt", "t-shirts", "tshirt", "tshirts", "tee", "tees", "cloth", "cloth printing", "flag", "flags", "fabric", "fabric banner", "fabric banners", "apparel", "garment", "garments"],
    slugs: ["cloth-printing", "screen-printing"],
  },
  {
    triggers: ["screen printing", "screen print", "screen printed", "screen"],
    slugs: ["screen-printing"],
  },
  {
    triggers: ["gift", "gifts", "gifting", "corporate gift", "corporate gifts", "giveaway", "giveaways", "hamper", "hampers"],
    slugs: ["gift-items-printing"],
  },
  {
    triggers: ["flex", "flex banner", "flex banners", "vinyl", "vinyl print", "vinyl printing", "banner", "banners", "backdrop", "backdrops"],
    slugs: ["flex-vinyl-printing"],
  },
  {
    triggers: ["jute", "jute bag", "jute bags", "carry bag", "carry bags", "tote bag", "tote bags", "non-woven bag", "non woven bag"],
    slugs: ["jute-carry-bags-printing"],
  },
  {
    triggers: ["hoarding", "hoardings", "stall", "stalls", "standee", "standees", "exhibition", "trade show"],
    slugs: ["hoarding-stalls-standees"],
  },
  {
    triggers: ["key chain", "key chains", "keychain", "keychains", "key ring", "key rings", "keyring", "keyrings"],
    slugs: ["key-chains-printing"],
  },
  {
    triggers: ["op file", "op files", "x-ray", "xray", "x-ray cover", "x-ray covers", "report cover", "report covers", "hospital", "clinic", "clinics"],
    slugs: ["report-covers-files"],
  },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function triggerMatches(text: string, trigger: string): boolean {
  const pattern = escapeRegExp(trigger.toLowerCase()).replace(/\s+/g, "\\s+");
  return new RegExp(`\\b${pattern}(?:s|es)?\\b`, "i").test(text);
}

export function recommendServices(useCase: string): Product[] {
  const text = useCase.toLowerCase().replace(/\s+/g, " ").trim();
  if (!text) return [];
  const scores = new Map<string, number>();
  for (const rule of RECOMMENDATION_RULES) {
    for (const trigger of rule.triggers) {
      if (!triggerMatches(text, trigger)) continue;
      const weight = trigger.replace(/\s+/g, " ").length;
      for (const slug of rule.slugs) {
        scores.set(slug, (scores.get(slug) || 0) + weight);
      }
    }
  }
  const order = new Map(products.map((p, i) => [p.slug, i]));
  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1] || (order.get(a[0]) ?? 0) - (order.get(b[0]) ?? 0))
    .map(([slug]) => findProduct(slug))
    .filter((p): p is Product => Boolean(p));
}
