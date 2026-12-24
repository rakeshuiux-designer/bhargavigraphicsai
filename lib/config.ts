/**
 * Approved general statements (owner-confirmed).
 * Do not replace these with universal MOQ or turnaround claims — actual values
 * depend on the product and are confirmed in the quotation.
 */
export const STATEMENTS = {
  moq: "Minimum order quantity varies depending on the product and specifications.",
  turnaround: "Production and delivery timelines are confirmed in the quotation.",
  pricing: "Pricing depends on quantity, material, GSM, size, printing and finishing requirements.",
} as const;

/**
 * Approved production disclosure. Bhargavi Graphics coordinates jobs and
 * works with production partners; it does not claim to own a factory or presses.
 */
export const PRODUCTION_PARTNER_NOTE =
  "Printing is arranged through production partners. Bhargavi Graphics coordinates your requirements, design support, proofing and delivery.";

export const SITE = {
  name: "Bhargavi Graphics",
  legalName: "Bhargavi Graphics",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://www.wedobulkprinting.in").replace(/\/$/, ""),
  description:
    "Custom printing and packaging in Hyderabad. Bulk orders, offset printing, cartons, labels, brochures and more. Request a quotation.",
  phone: process.env.NEXT_PUBLIC_PHONE || "+919441230700",
  phoneDisplay: process.env.NEXT_PUBLIC_PHONE_DISPLAY || "+91 94412 30700",
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP || "919441230700").replace(/[^0-9]/g, ""),
  email: process.env.NEXT_PUBLIC_EMAIL || "rakesh@wedobulkprinting.in",
  contactName: "Rakesh Aala",
  address: "Hyderabad, Telangana, India",
  serviceArea: "Andhra Pradesh and Telangana",
  areaServed: ["Hyderabad", "Telangana", "Andhra Pradesh"],
  hours: "Mon-Sat: 10:00 AM - 8:00 PM",
  mapLink: "https://www.google.com/maps?q=17.359108,78.536449",
  portfolio: "https://rakeshuiux-designer.github.io/portfolio/graphic-design.html",
};

export const waLink = (product?: string) => {
  const text = product
    ? `Hello ${SITE.name}, I am interested in ${product} printing services. Please share details, MOQ, pricing, and turnaround time.`
    : `Hello ${SITE.name}, I would like to enquire about your printing services. Please share details.`;
  const num = (SITE.whatsapp || "").replace(/[^0-9]/g, "");
  return num
    ? `https://wa.me/${num}?text=${encodeURIComponent(text)}`
    : `mailto:${SITE.email}?subject=${encodeURIComponent("Printing enquiry")}&body=${encodeURIComponent(text)}`;
};
