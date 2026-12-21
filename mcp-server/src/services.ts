/**
 * Shared service catalog for Bhargavi Graphics.
 * This data mirrors lib/products.ts in the Next.js app and powers
 * both the service pages and the MCP server's AI discovery tools.
 */

export type Product = {
  slug: string;
  name: string;
  short: string;
  intro: string;
  uses: string[];
  image?: string;
  moq: string;
  turnaround: string;
  bestFor: string;
};

const P = (
  slug: string,
  name: string,
  short: string,
  intro: string,
  uses: string[],
  moq: string,
  turnaround: string,
  bestFor: string,
  image?: string,
): Product => ({ slug, name, short, intro, uses, moq, turnaround, bestFor, image });

export const products: Product[] = [
  P(
    "packaging-cardboard-bulk-printing",
    "Packaging / Cardboard Bulk Printing",
    "Custom packaging and cardboard box printing for products and bulk orders.",
    "Customised packaging and cardboard box printing for brands, manufacturers, and bulk business requirements. We produce boxes and packaging to your size, material, and branding needs.",
    ["Product packaging boxes", "Cardboard & folding cartons", "Custom sizes and styles", "Bulk order printing"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Brands, manufacturers, FMCG, e-commerce, bulk product packaging",
    "/products/packaging-cardboard-bulk-printing-1.png",
  ),
  P(
    "flute-board-printing",
    "Flute Board Printing",
    "Printed flute boards and corrugated packaging.",
    "Printed flute board and corrugated packaging, plus display solutions for products.",
    ["Corrugated packaging", "Display packaging", "Custom printed boards", "Product displays"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Product shipping boxes, retail displays, corrugated cartons",
    "/products/flute-board-printing-1.png",
  ),
  P(
    "cloth-printing",
    "Cloth Printing (T-Shirts & Cloth Flags)",
    "Custom printing on T-shirts, cloth flags and fabric.",
    "Printing on cloth for T-shirts, cloth flags, banners, promotional materials and other fabric applications.",
    ["T-shirt printing", "Cloth flags", "Fabric banners", "Promotional cloth items"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Corporate apparel, promotional T-shirts, event flags, fabric branding",
    "/products/cloth-printing-1.png",
  ),
  P(
    "brochure-printing",
    "Brochures / Catalogues",
    "Bi-fold, tri-fold and multi-page brochures and catalogues.",
    "Corporate and promotional brochures and product catalogues, printed to your specifications.",
    ["Bi-fold and tri-fold", "Multi-page brochures", "Product catalogues", "Marketing handouts"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Corporate profiles, product catalogues, marketing collateral",
    "/products/brochure-printing-1.png",
  ),
  P(
    "flyers-pamphlets",
    "Flyers / Pamphlets",
    "Promotional flyers and pamphlets for marketing and events.",
    "High-quality flyers and pamphlets for promotions, offers, events, and business marketing.",
    ["Promotional flyers", "Pamphlets", "Event handouts", "Business marketing prints"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Event promotions, sales offers, local marketing, awareness campaigns",
    "/products/flyers-pamphlets-1.png",
  ),
  P(
    "id-cards",
    "ID Cards",
    "Professional ID cards for staff, students and events.",
    "Custom ID card printing for offices, schools, events, and organisations with clear details and professional finish.",
    ["Employee ID cards", "Student ID cards", "Event/pass cards", "Custom layouts"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Office staff IDs, student cards, event passes, membership cards",
    "/products/id-cards-1.png",
  ),
  P(
    "bill-books",
    "Bill Books / Voucher Books",
    "Custom bill books and voucher books for business use.",
    "Printed bill books, voucher books, and receipt books with your business details and numbering requirements.",
    ["Bill books", "Voucher books", "Receipt books", "Custom business formats"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Retail billing, service invoices, restaurant vouchers, receipt books",
    "/products/bill-books-1.png",
  ),
  P(
    "letterhead-printing",
    "Letterheads Printing",
    "Corporate letterheads and business stationery.",
    "Customised letterheads and office stationery for a professional look.",
    ["Letterheads", "Business stationery", "Office print materials", "Branded documents"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Corporate stationery, official letters, branded documents",
    "/products/letterhead-printing-1.png",
  ),
  P(
    "visiting-card-printing",
    "Visiting Cards",
    "Corporate and premium business cards.",
    "Single and double-sided visiting cards in different papers and finishes.",
    ["Corporate cards", "Premium cards", "Paper and finish options", "Double-sided cards"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Business networking, corporate identity, professional introductions",
    "/products/visiting-card-printing-1.png",
  ),
  P(
    "pouches-printing",
    "Packing Pouches Printing",
    "Printed flexible packaging pouches.",
    "Branded stand-up and flexible packaging pouches for your products.",
    ["Stand-up pouches", "Custom branded pouches", "Product pouches", "Flexible packaging"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Food packaging, snack pouches, liquid packaging, retail product pouches",
    "/products/pouches-printing-1.png",
  ),
  P(
    "labels-stickers-printing",
    "Labels / Stickers",
    "Product labels, roll labels and die-cut stickers.",
    "Labels and stickers in custom shapes, materials and finishes for products, packaging and promotions.",
    ["Roll labels", "Die-cut stickers", "Packaging labels", "Promotional stickers"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Product labeling, branding stickers, packaging seals, promotional giveaways",
    "/products/labels-stickers-printing-1.png",
  ),
  P(
    "screen-printing",
    "Screen Printing",
    "Screen printing for fabric, promotional and custom items.",
    "Screen printing services for garments, promotional materials, and custom business needs.",
    ["Garment printing", "Promotional items", "Custom screen prints", "Bulk orders"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Custom T-shirts, bulk garment printing, promotional merchandise",
    "/products/screen-printing-1.png",
  ),
  P(
    "gift-items-printing",
    "Gift Items Printing",
    "Custom printed gift items for branding and promotions.",
    "Personalised and branded gift item printing for corporate gifting, events, and promotions.",
    ["Corporate gifts", "Promotional gifts", "Custom branded items", "Event giveaways"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Corporate gifting, employee appreciation, event souvenirs, client gifts",
    "/products/gift-items-printing-1.png",
  ),
  P(
    "flex-vinyl-printing",
    "Flex & Vinyl Printing",
    "Flex banners and vinyl prints for outdoor and indoor promotion.",
    "Flex and vinyl printing for banners, shop branding, promotions, and events.",
    ["Flex banners", "Vinyl prints", "Shop/outdoor branding", "Event displays"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Shop signage, outdoor banners, event backdrops, street promotions",
    "/products/flex-vinyl-printing-1.png",
  ),
  P(
    "jute-carry-bags-printing",
    "Jute Bags / Carry Bags Printing",
    "Printed jute bags and carry bags for branding and packaging.",
    "Custom printed jute bags and carry bags for shops, promotions, events, and eco-friendly branding.",
    ["Jute bags", "Carry bags", "Branded bags", "Promotional bags"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Retail carry bags, eco-friendly packaging, event tote bags, brand giveaways",
    "/products/jute-carry-bags-printing-1.png",
  ),
  P(
    "hoarding-stalls-standees",
    "Hoarding / Stalls / Standees Making",
    "Hoardings, stalls and standees for promotions and events.",
    "Branding and display solutions including hoardings, stall graphics, and standees for events and promotions.",
    ["Hoardings", "Stall branding", "Standees", "Event displays"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Trade show stalls, exhibition stands, shop hoardings, event standees",
    "/products/hoarding-stalls-standees-1.png",
  ),
  P(
    "key-chains-printing",
    "Key Chains Printing",
    "Custom printed key chains for gifts and promotions.",
    "Custom key chain printing for branding, giveaways, and personalised gifts.",
    ["Promotional key chains", "Branded key chains", "Gift key chains", "Custom designs"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Corporate giveaways, conference gifts, promotional merchandise",
    "/products/key-chains-printing-1.png",
  ),
  P(
    "report-covers-files",
    "OP Files, X-Ray Covers, Report Covers",
    "Printed files and covers for hospitals, clinics and offices.",
    "Custom printed OP files, X-ray covers, report covers, and office file products for professional use.",
    ["OP files", "X-ray covers", "Report covers", "Office file printing"],
    "500+ pieces per item",
    "Around 3 days after design approval & confirmation",
    "Hospitals, clinics, diagnostic centers, offices, patient file management",
    "/products/report-covers-files-1.png",
  ),
];

export const SITE = {
  name: "Bhargavi Graphics",
  legalName: "Bhargavi Graphics",
  phone: "+919441230700",
  phoneDisplay: "+91 94412 30700",
  whatsapp: "919441230700",
  email: "bhargavi.designprint@gmail.com",
  contactName: "Rakesh Aala",
  address: "Hyderabad, Telangana, India",
  areaServed: ["Hyderabad", "Telangana", "Andhra Pradesh"],
  hours: "Mon-Sat: 10:00 AM - 8:00 PM",
  mapLink: "https://www.google.com/maps?q=17.359108,78.536449",
  portfolio: "https://rakeshuiux-designer.github.io/portfolio/graphic-design.html",
  url: "https://www.wedobulkprinting.in",
};

export function findProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function recommendServices(useCase: string) {
  const u = useCase.toLowerCase();
  const keywords: Record<string, string[]> = {
    packaging: ["packaging-cardboard-bulk-printing", "flute-board-printing", "pouches-printing"],
    box: ["packaging-cardboard-bulk-printing", "flute-board-printing"],
    carton: ["packaging-cardboard-bulk-printing", "flute-board-printing", "pharmaceutical-carton-printing"],
    tshirt: ["cloth-printing", "screen-printing"],
    "t-shirt": ["cloth-printing", "screen-printing"],
    fabric: ["cloth-printing", "screen-printing"],
    brochure: ["brochure-printing", "flyers-pamphlets"],
    catalogue: ["brochure-printing"],
    catalog: ["brochure-printing"],
    flyer: ["flyers-pamphlets"],
    pamphlet: ["flyers-pamphlets"],
    id: ["id-cards"],
    "id card": ["id-cards"],
    bill: ["bill-books"],
    receipt: ["bill-books"],
    voucher: ["bill-books"],
    letterhead: ["letterhead-printing"],
    stationery: ["letterhead-printing", "visiting-card-printing"],
    "visiting card": ["visiting-card-printing"],
    "business card": ["visiting-card-printing"],
    card: ["visiting-card-printing"],
    pouch: ["pouches-printing"],
    label: ["labels-stickers-printing"],
    sticker: ["labels-stickers-printing"],
    screen: ["screen-printing"],
    flex: ["flex-vinyl-printing"],
    banner: ["flex-vinyl-printing"],
    vinyl: ["flex-vinyl-printing"],
    jute: ["jute-carry-bags-printing"],
    "carry bag": ["jute-carry-bags-printing"],
    hoarding: ["hoarding-stalls-standees"],
    stall: ["hoarding-stalls-standees"],
    standee: ["hoarding-stalls-standees"],
    "key chain": ["key-chains-printing"],
    "keychain": ["key-chains-printing"],
    gift: ["gift-items-printing"],
    xray: ["report-covers-files"],
    "x-ray": ["report-covers-files"],
    "op file": ["report-covers-files"],
    report: ["report-covers-files"],
    hospital: ["report-covers-files"],
    clinic: ["report-covers-files"],
  };

  const matched = new Set<string>();
  for (const [key, slugs] of Object.entries(keywords)) {
    if (u.includes(key)) {
      for (const s of slugs) matched.add(s);
    }
  }

  if (matched.size === 0) {
    return products.slice(0, 6).map((p) => p.slug);
  }

  return Array.from(matched).map((s) => s).filter(Boolean);
}
