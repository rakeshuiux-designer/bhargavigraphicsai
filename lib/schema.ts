import { SITE } from "./config";
import { products } from "./products";

/**
 * Shared structured-data builders so every page describes the same business,
 * website and services with consistent @id references.
 *
 * Pricing is quotation-based: no Offer, price or numeric rate is published.
 */

export const BUSINESS_ID = `${SITE.url}/#business`;
export const WEBSITE_ID = `${SITE.url}/#website`;
export const LOGO_ID = `${SITE.url}/#logo`;

export const postalAddress = {
  "@type": "PostalAddress",
  addressLocality: "Hyderabad",
  addressRegion: "Telangana",
  addressCountry: "IN",
} as const;

const areaServed = [
  { "@type": "City", name: "Hyderabad" },
  { "@type": "State", name: "Telangana" },
  { "@type": "State", name: "Andhra Pradesh" },
];

/** Compact business reference (with @id) for use inside Service/Article nodes. */
export function businessRef() {
  return {
    "@type": "LocalBusiness",
    "@id": BUSINESS_ID,
    name: SITE.name,
    url: SITE.url,
    telephone: SITE.phone,
    email: SITE.email,
    address: postalAddress,
  };
}

/** Full LocalBusiness node emitted once per page in the layout graph. */
export function businessNode() {
  return {
    "@type": "LocalBusiness",
    "@id": BUSINESS_ID,
    name: SITE.name,
    legalName: SITE.legalName,
    description: SITE.description,
    url: SITE.url,
    telephone: SITE.phone,
    email: SITE.email,
    logo: {
      "@type": "ImageObject",
      "@id": LOGO_ID,
      url: `${SITE.url}/logo.png`,
      contentUrl: `${SITE.url}/logo.png`,
      caption: SITE.name,
    },
    image: [`${SITE.url}/og-default.jpg`, `${SITE.url}/logo.png`],
    address: postalAddress,
    geo: { "@type": "GeoCoordinates", latitude: 17.359108, longitude: 78.536449 },
    hasMap: SITE.mapLink,
    areaServed,
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "10:00",
        closes: "20:00",
      },
    ],
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: SITE.phone,
        email: SITE.email,
        contactType: "sales",
        areaServed: "IN",
        availableLanguage: ["English", "Telugu", "Hindi"],
      },
    ],
    sameAs: [SITE.portfolio],
    knowsAbout: ["Printing", "Packaging", "Graphic design", "Bulk printing", "Offset printing"],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${SITE.name} printing and packaging services`,
      numberOfItems: products.length,
      itemListElement: products.map((p) => ({
        "@type": "Service",
        name: p.name,
        url: `${SITE.url}/${p.slug}`,
        provider: { "@id": BUSINESS_ID },
      })),
    },
  };
}

/** WebSite node tying pages and publisher together. */
export function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE.url,
    name: SITE.name,
    description: SITE.description,
    inLanguage: "en-IN",
    publisher: { "@id": BUSINESS_ID },
  };
}

/** BreadcrumbList builder for consistent breadcrumbs across page types. */
export function breadcrumbNode(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
