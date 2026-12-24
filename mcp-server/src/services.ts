/**
 * Shared service catalog for Bhargavi Graphics.
 * This data mirrors lib/products.ts, lib/categories.ts and lib/config.ts in
 * the Next.js app and powers the standalone MCP server's AI discovery tools.
 * Keep both copies in sync (covered by scripts/test-catalogue.ts).
 *
 * Only the 18 existing services are listed. The 12 additional service slots
 * are pending owner confirmation and must not be added until approved.
 */

export type CategorySlug =
  | "packaging-labels"
  | "commercial-printing"
  | "business-stationery"
  | "healthcare-printing"
  | "signage-displays"
  | "apparel-bags-promotional";

export type Category = {
  slug: CategorySlug;
  name: string;
  short: string;
  intro: string;
};

export const categories: Category[] = [
  {
    slug: "packaging-labels",
    name: "Packaging & Labels",
    short: "Custom packaging, printed boards, pouches, labels and stickers for products and retail.",
    intro:
      "Packaging and label printing for brands, manufacturers and retail businesses — from custom cardboard boxes and printed flute board to flexible pouches, product labels and stickers. Printing is arranged through production partners.",
  },
  {
    slug: "commercial-printing",
    name: "Commercial & Marketing Print",
    short: "Brochures, catalogues, flyers and pamphlets for marketing and events.",
    intro:
      "Marketing and commercial print for businesses — brochures, catalogues, flyers and pamphlets printed to your specifications.",
  },
  {
    slug: "business-stationery",
    name: "Business Stationery & Cards",
    short: "Letterheads, visiting cards, bill books and ID cards for day-to-day business use.",
    intro:
      "Business stationery and cards — letterheads, visiting cards, bill books, voucher books and ID cards — printed with your business details and layouts.",
  },
  {
    slug: "healthcare-printing",
    name: "Healthcare & Institutional Printing",
    short: "OP files, X-ray covers and report covers for hospitals, clinics and offices.",
    intro:
      "Files, covers and institutional print for hospitals, clinics, diagnostic centres and offices — OP files, X-ray covers and report covers.",
  },
  {
    slug: "signage-displays",
    name: "Signage & Displays",
    short: "Flex banners, vinyl prints, hoardings, stall branding and standees.",
    intro:
      "Indoor and outdoor display print for shops, promotions and events — flex and vinyl banners, hoardings, stall graphics and standees.",
  },
  {
    slug: "apparel-bags-promotional",
    name: "Apparel, Bags & Promotional",
    short: "T-shirts, cloth flags, screen printing, jute carry bags, gift items and key chains.",
    intro:
      "Promotional and branded merchandise — T-shirts and cloth flags, screen printing, jute and carry bags, corporate gift items and key chains.",
  },
];

export const STATEMENTS = {
  moq: "Minimum order quantity varies depending on the product and specifications.",
  turnaround: "Production and delivery timelines are confirmed in the quotation.",
  pricing: "Pricing depends on quantity, material, GSM, size, printing and finishing requirements.",
} as const;

/** Approved production disclosure (mirrors lib/config.ts). */
export const PRODUCTION_PARTNER_NOTE =
  "Printing is arranged through production partners. Bhargavi Graphics coordinates your requirements, design support, proofing and delivery.";

export type Product = {
  slug: string;
  name: string;
  category: CategorySlug;
  short: string;
  intro: string;
  uses: string[];
  image?: string;
  gallery?: string[];
  moq?: string;
  turnaround?: string;
  bestFor: string;
};

const P = (
  slug: string,
  category: CategorySlug,
  name: string,
  short: string,
  intro: string,
  uses: string[],
  bestFor: string,
  galleryExtra: string[] = [],
): Product => {
  const image = `/products/${slug}-1.jpg`;
  return { slug, category, name, short, intro, uses, image, gallery: galleryExtra.length ? [image, ...galleryExtra] : [image], bestFor };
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

export const FAQS: [string, string][] = [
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

export const SITE = {
  name: "Bhargavi Graphics",
  legalName: "Bhargavi Graphics",
  phone: "+919441230700",
  phoneDisplay: "+91 94412 30700",
  whatsapp: "919441230700",
  email: "rakesh@wedobulkprinting.in",
  contactName: "Rakesh Aala",
  address: "Hyderabad, Telangana, India",
  serviceArea: "Andhra Pradesh and Telangana",
  areaServed: ["Hyderabad", "Telangana", "Andhra Pradesh"],
  hours: "Mon-Sat: 10:00 AM - 8:00 PM",
  mapLink: "https://www.google.com/maps?q=17.359108,78.536449",
  portfolio: "https://rakeshuiux-designer.github.io/portfolio/graphic-design.html",
  url: "https://www.wedobulkprinting.in",
};

export function findProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function categoryName(slug: string): string {
  return categories.find((c) => c.slug === slug)?.name || "";
}

export function serviceMoq(p: Product): string {
  return p.moq || STATEMENTS.moq;
}

export function serviceTurnaround(p: Product): string {
  return p.turnaround || STATEMENTS.turnaround;
}

/** Three deterministic, service-specific FAQs (mirrors lib/products.ts). */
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

const RECOMMENDATION_RULES: { triggers: string[]; slugs: string[] }[] = [
  { triggers: ["packaging", "packing"], slugs: ["packaging-cardboard-bulk-printing", "flute-board-printing", "pouches-printing"] },
  { triggers: ["box", "boxes", "carton", "cartons", "cardboard", "corrugated", "flute", "flute board"], slugs: ["packaging-cardboard-bulk-printing", "flute-board-printing"] },
  { triggers: ["pouch", "pouches", "stand-up pouch", "stand up pouch", "zipper pouch", "flexible packaging"], slugs: ["pouches-printing"] },
  { triggers: ["label", "labels", "sticker", "stickers", "roll label", "roll labels", "die-cut sticker", "die-cut stickers"], slugs: ["labels-stickers-printing"] },
  { triggers: ["brochure", "brochures", "catalogue", "catalogues", "catalog", "catalogs", "booklet", "booklets"], slugs: ["brochure-printing"] },
  { triggers: ["flyer", "flyers", "pamphlet", "pamphlets", "handout", "handouts"], slugs: ["flyers-pamphlets"] },
  { triggers: ["letterhead", "letterheads", "letter head", "letter heads"], slugs: ["letterhead-printing"] },
  { triggers: ["stationery"], slugs: ["letterhead-printing", "visiting-card-printing", "bill-books"] },
  { triggers: ["visiting card", "visiting cards", "business card", "business cards", "card", "cards"], slugs: ["visiting-card-printing"] },
  { triggers: ["bill book", "bill books", "bill", "bills", "receipt", "receipts", "voucher", "vouchers", "invoice book", "receipt book"], slugs: ["bill-books"] },
  { triggers: ["id card", "id cards", "identity card", "identity cards", "staff id", "student id", "employee id", "event pass", "event passes", "id"], slugs: ["id-cards"] },
  { triggers: ["t-shirt", "t-shirts", "tshirt", "tshirts", "tee", "tees", "cloth", "cloth printing", "flag", "flags", "fabric", "fabric banner", "fabric banners", "apparel", "garment", "garments"], slugs: ["cloth-printing", "screen-printing"] },
  { triggers: ["screen printing", "screen print", "screen printed", "screen"], slugs: ["screen-printing"] },
  { triggers: ["gift", "gifts", "gifting", "corporate gift", "corporate gifts", "giveaway", "giveaways", "hamper", "hampers"], slugs: ["gift-items-printing"] },
  { triggers: ["flex", "flex banner", "flex banners", "vinyl", "vinyl print", "vinyl printing", "banner", "banners", "backdrop", "backdrops"], slugs: ["flex-vinyl-printing"] },
  { triggers: ["jute", "jute bag", "jute bags", "carry bag", "carry bags", "tote bag", "tote bags", "non-woven bag", "non woven bag"], slugs: ["jute-carry-bags-printing"] },
  { triggers: ["hoarding", "hoardings", "stall", "stalls", "standee", "standees", "exhibition", "trade show"], slugs: ["hoarding-stalls-standees"] },
  { triggers: ["key chain", "key chains", "keychain", "keychains", "key ring", "key rings", "keyring", "keyrings"], slugs: ["key-chains-printing"] },
  { triggers: ["op file", "op files", "x-ray", "xray", "x-ray cover", "x-ray covers", "report cover", "report covers", "hospital", "clinic", "clinics"], slugs: ["report-covers-files"] },
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function triggerMatches(text: string, trigger: string): boolean {
  const pattern = escapeRegExp(trigger.toLowerCase()).replace(/\s+/g, "\\s+");
  return new RegExp(`\\b${pattern}(?:s|es)?\\b`, "i").test(text);
}

export function recommendServices(useCase: string): string[] {
  const text = useCase.toLowerCase().replace(/\s+/g, " ").trim();
  if (!text) return [];
  const scores = new Map<string, number>();
  for (const rule of RECOMMENDATION_RULES) {
    for (const trigger of rule.triggers) {
      if (!triggerMatches(text, trigger)) continue;
      const weight = trigger.replace(/\s+/g, " ").length;
      for (const slug of rule.slugs) scores.set(slug, (scores.get(slug) || 0) + weight);
    }
  }
  const order = new Map(products.map((p, i) => [p.slug, i]));
  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1] || (order.get(a[0]) ?? 0) - (order.get(b[0]) ?? 0))
    .map(([slug]) => slug);
}

