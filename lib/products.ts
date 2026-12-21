export type Product = {
  slug: string;
  name: string;
  short: string;
  intro: string;
  uses: string[];
  image?: string;
  moq?: string;
  turnaround?: string;
  bestFor?: string;
};

const P = (
  slug: string,
  name: string,
  short: string,
  intro: string,
  uses: string[],
  image?: string,
  bestFor?: string,
): Product => ({
  slug,
  name,
  short,
  intro,
  uses,
  image,
  moq: "500+ pieces per item",
  turnaround: "Around 3 days after design approval & confirmation",
  bestFor,
});

export const products: Product[] = [
  P("packaging-cardboard-bulk-printing", "Packaging / Cardboard Bulk Printing", "Custom packaging and cardboard box printing for products and bulk orders.", "Customised packaging and cardboard box printing for brands, manufacturers, and bulk business requirements. We produce boxes and packaging to your size, material, and branding needs.", ["Product packaging boxes", "Cardboard & folding cartons", "Custom sizes and styles", "Bulk order printing"], "/products/packaging-cardboard-bulk-printing-1.png", "Brands, manufacturers, FMCG, e-commerce, bulk product packaging"),
  P("flute-board-printing", "Flute Board Printing", "Printed flute boards and corrugated packaging.", "Printed flute board and corrugated packaging, plus display solutions for products.", ["Corrugated packaging", "Display packaging", "Custom printed boards", "Product displays"], "/products/flute-board-printing-1.png", "Product shipping boxes, retail displays, corrugated cartons"),
  P("cloth-printing", "Cloth Printing (T-Shirts & Cloth Flags)", "Custom printing on T-shirts, cloth flags and fabric.", "Printing on cloth for T-shirts, cloth flags, banners, promotional materials and other fabric applications.", ["T-shirt printing", "Cloth flags", "Fabric banners", "Promotional cloth items"], "/products/cloth-printing-1.png", "Corporate apparel, promotional T-shirts, event flags, fabric branding"),
  P("brochure-printing", "Brochures / Catalogues", "Bi-fold, tri-fold and multi-page brochures and catalogues.", "Corporate and promotional brochures and product catalogues, printed to your specifications.", ["Bi-fold and tri-fold", "Multi-page brochures", "Product catalogues", "Marketing handouts"], "/products/brochure-printing-1.png", "Corporate profiles, product catalogues, marketing collateral"),
  P("flyers-pamphlets", "Flyers / Pamphlets", "Promotional flyers and pamphlets for marketing and events.", "High-quality flyers and pamphlets for promotions, offers, events, and business marketing.", ["Promotional flyers", "Pamphlets", "Event handouts", "Business marketing prints"], "/products/flyers-pamphlets-1.png", "Event promotions, sales offers, local marketing, awareness campaigns"),
  P("id-cards", "ID Cards", "Professional ID cards for staff, students and events.", "Custom ID card printing for offices, schools, events, and organisations with clear details and professional finish.", ["Employee ID cards", "Student ID cards", "Event/pass cards", "Custom layouts"], "/products/id-cards-1.png", "Office staff IDs, student cards, event passes, membership cards"),
  P("bill-books", "Bill Books / Voucher Books", "Custom bill books and voucher books for business use.", "Printed bill books, voucher books, and receipt books with your business details and numbering requirements.", ["Bill books", "Voucher books", "Receipt books", "Custom business formats"], "/products/bill-books-1.png", "Retail billing, service invoices, restaurant vouchers, receipt books"),
  P("letterhead-printing", "Letterheads Printing", "Corporate letterheads and business stationery.", "Customised letterheads and office stationery for a professional look.", ["Letterheads", "Business stationery", "Office print materials", "Branded documents"], "/products/letterhead-printing-1.png", "Corporate stationery, official letters, branded documents"),
  P("visiting-card-printing", "Visiting Cards", "Corporate and premium business cards.", "Single and double-sided visiting cards in different papers and finishes.", ["Corporate cards", "Premium cards", "Paper and finish options", "Double-sided cards"], "/products/visiting-card-printing-1.png", "Business networking, corporate identity, professional introductions"),
  P("pouches-printing", "Packing Pouches Printing", "Printed flexible packaging pouches.", "Branded stand-up and flexible packaging pouches for your products.", ["Stand-up pouches", "Custom branded pouches", "Product pouches", "Flexible packaging"], "/products/pouches-printing-1.png", "Food packaging, snack pouches, liquid packaging, retail product pouches"),
  P("labels-stickers-printing", "Labels / Stickers", "Product labels, roll labels and die-cut stickers.", "Labels and stickers in custom shapes, materials and finishes for products, packaging and promotions.", ["Roll labels", "Die-cut stickers", "Packaging labels", "Promotional stickers"], "/products/labels-stickers-printing-1.png", "Product labeling, branding stickers, packaging seals, promotional giveaways"),
  P("screen-printing", "Screen Printing", "Screen printing for fabric, promotional and custom items.", "Screen printing services for garments, promotional materials, and custom business needs.", ["Garment printing", "Promotional items", "Custom screen prints", "Bulk orders"], "/products/screen-printing-1.png", "Custom T-shirts, bulk garment printing, promotional merchandise"),
  P("gift-items-printing", "Gift Items Printing", "Custom printed gift items for branding and promotions.", "Personalised and branded gift item printing for corporate gifting, events, and promotions.", ["Corporate gifts", "Promotional gifts", "Custom branded items", "Event giveaways"], "/products/gift-items-printing-1.png", "Corporate gifting, employee appreciation, event souvenirs, client gifts"),
  P("flex-vinyl-printing", "Flex & Vinyl Printing", "Flex banners and vinyl prints for outdoor and indoor promotion.", "Flex and vinyl printing for banners, shop branding, promotions, and events.", ["Flex banners", "Vinyl prints", "Shop/outdoor branding", "Event displays"], "/products/flex-vinyl-printing-1.png", "Shop signage, outdoor banners, event backdrops, street promotions"),
  P("jute-carry-bags-printing", "Jute Bags / Carry Bags Printing", "Printed jute bags and carry bags for branding and packaging.", "Custom printed jute bags and carry bags for shops, promotions, events, and eco-friendly branding.", ["Jute bags", "Carry bags", "Branded bags", "Promotional bags"], "/products/jute-carry-bags-printing-1.png", "Retail carry bags, eco-friendly packaging, event tote bags, brand giveaways"),
  P("hoarding-stalls-standees", "Hoarding / Stalls / Standees Making", "Hoardings, stalls and standees for promotions and events.", "Branding and display solutions including hoardings, stall graphics, and standees for events and promotions.", ["Hoardings", "Stall branding", "Standees", "Event displays"], "/products/hoarding-stalls-standees-1.png", "Trade show stalls, exhibition stands, shop hoardings, event standees"),
  P("key-chains-printing", "Key Chains Printing", "Custom printed key chains for gifts and promotions.", "Custom key chain printing for branding, giveaways, and personalised gifts.", ["Promotional key chains", "Branded key chains", "Gift key chains", "Custom designs"], "/products/key-chains-printing-1.png", "Corporate giveaways, conference gifts, promotional merchandise"),
  P("report-covers-files", "OP Files, X-Ray Covers, Report Covers", "Printed files and covers for hospitals, clinics and offices.", "Custom printed OP files, X-ray covers, report covers, and office file products for professional use.", ["OP files", "X-ray covers", "Report covers", "Office file printing"], "/products/report-covers-files-1.png", "Hospitals, clinics, diagnostic centers, offices, patient file management"),
];

export const faqs: [string, string][] = [
  ["What is the minimum order quantity?", "Minimum order quantity is 500 pieces per item (may vary by product/specification). Share your requirement and we will confirm the exact MOQ."],
  ["Can I provide my own design?", "Yes. You can upload your own artwork/design with your enquiry. We also provide graphic design support if you need help."],
  ["Do you offer customised sizes?", "Yes. Custom sizes and specifications are available based on your product and packaging needs."],
  ["Do you provide design assistance?", "Yes. Our team can assist with graphic design and print-ready artwork. Mention your requirement in the form."],
  ["What is the typical turnaround time?", "Typical turnaround time is around 3 days after design approval and order confirmation (depends on quantity and job type)."],
  ["Which areas do you deliver to?", "We serve Hyderabad, across Telangana, and Andhra Pradesh."],
  ["How can I get a quotation and pay?", "Submit the quotation form or message us on WhatsApp with your specs. Quotations are shared based on requirements. Payment is accepted mainly via Bank Transfer / UPI."],
];

export function findProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function recommendServices(useCase: string): Product[] {
  const u = useCase.toLowerCase();
  const keywords: Record<string, string[]> = {
    packaging: ["packaging-cardboard-bulk-printing", "flute-board-printing", "pouches-printing"],
    box: ["packaging-cardboard-bulk-printing", "flute-board-printing"],
    carton: ["packaging-cardboard-bulk-printing", "flute-board-printing"],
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
    keychain: ["key-chains-printing"],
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

  if (matched.size === 0) return products.slice(0, 6);
  return Array.from(matched)
    .map((s) => findProduct(s))
    .filter((p): p is Product => Boolean(p));
}
