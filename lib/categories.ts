/**
 * Service categories for the Bhargavi Graphics catalogue.
 *
 * Six approved categories, covering the 18 existing services. The 12 additional
 * service slots are pending owner confirmation and are intentionally not listed
 * here or published anywhere on the site.
 */

export const CATEGORY_SLUGS = [
  "packaging-labels",
  "commercial-printing",
  "business-stationery",
  "healthcare-printing",
  "signage-displays",
  "apparel-bags-promotional",
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export type Category = {
  slug: CategorySlug;
  name: string;
  short: string;
  intro: string;
  metaTitle: string;
  metaDescription: string;
};

export const categories: Category[] = [
  {
    slug: "packaging-labels",
    name: "Packaging & Labels",
    short: "Custom packaging, printed boards, pouches, labels and stickers for products and retail.",
    intro:
      "Packaging and label printing for brands, manufacturers and retail businesses — from custom cardboard boxes and printed flute board to flexible pouches, product labels and stickers. Printing is arranged through production partners.",
    metaTitle: "Packaging & Label Printing in Hyderabad",
    metaDescription:
      "Custom packaging, cardboard boxes, flute board, pouches, labels and stickers printed for businesses in Hyderabad, Andhra Pradesh and Telangana.",
  },
  {
    slug: "commercial-printing",
    name: "Commercial & Marketing Print",
    short: "Brochures, catalogues, flyers and pamphlets for marketing and events.",
    intro:
      "Marketing and commercial print for businesses — brochures, catalogues, flyers and pamphlets printed to your specifications.",
    metaTitle: "Brochure, Catalogue & Flyer Printing in Hyderabad",
    metaDescription:
      "Brochures, catalogues, flyers and pamphlets printed for businesses in Hyderabad, Andhra Pradesh and Telangana. Request a quotation.",
  },
  {
    slug: "business-stationery",
    name: "Business Stationery & Cards",
    short: "Letterheads, visiting cards, bill books and ID cards for day-to-day business use.",
    intro:
      "Business stationery and cards — letterheads, visiting cards, bill books, voucher books and ID cards — printed with your business details and layouts.",
    metaTitle: "Business Stationery & Card Printing in Hyderabad",
    metaDescription:
      "Letterheads, visiting cards, bill books, voucher books and ID cards printed for businesses in Hyderabad, Andhra Pradesh and Telangana.",
  },
  {
    slug: "healthcare-printing",
    name: "Healthcare & Institutional Printing",
    short: "OP files, X-ray covers and report covers for hospitals, clinics and offices.",
    intro:
      "Files, covers and institutional print for hospitals, clinics, diagnostic centres and offices — OP files, X-ray covers and report covers.",
    metaTitle: "OP Files, X-Ray & Report Covers Printing",
    metaDescription:
      "Custom printed OP files, X-ray covers and report covers for hospitals, clinics and offices in Hyderabad, Andhra Pradesh and Telangana.",
  },
  {
    slug: "signage-displays",
    name: "Signage & Displays",
    short: "Flex banners, vinyl prints, hoardings, stall branding and standees.",
    intro:
      "Indoor and outdoor display print for shops, promotions and events — flex and vinyl banners, hoardings, stall graphics and standees.",
    metaTitle: "Flex, Vinyl, Hoarding & Standee Printing",
    metaDescription:
      "Flex banners, vinyl prints, hoardings, stall branding and standees made for shops, promotions and events in Hyderabad, Andhra Pradesh and Telangana.",
  },
  {
    slug: "apparel-bags-promotional",
    name: "Apparel, Bags & Promotional",
    short: "T-shirts, cloth flags, screen printing, jute carry bags, gift items and key chains.",
    intro:
      "Promotional and branded merchandise — T-shirts and cloth flags, screen printing, jute and carry bags, corporate gift items and key chains.",
    metaTitle: "T-Shirt, Bag, Gift & Promotional Printing",
    metaDescription:
      "Custom T-shirt and cloth printing, screen printing, jute carry bags, gift items and key chains for businesses in Hyderabad, Andhra Pradesh and Telangana.",
  },
];

export function findCategory(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}
