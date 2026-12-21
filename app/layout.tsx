import "./globals.css";
import Link from "next/link";
import Script from "next/script";
import type { Metadata } from "next";
import { SITE, waLink } from "@/lib/config";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} | Printing & Packaging in Hyderabad`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  alternates: { canonical: "/" },
  openGraph: {
    siteName: SITE.name,
    type: "website",
    locale: "en_IN",
    url: SITE.url,
    title: `${SITE.name} | Printing & Packaging in Hyderabad`,
    description: SITE.description,
    images: [{ url: "/products/package-printing-1.svg", width: 1200, height: 900, alt: `${SITE.name} printing and packaging` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} | Printing & Packaging in Hyderabad`,
    description: SITE.description,
    images: ["/products/package-printing-1.svg"],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ga = process.env.NEXT_PUBLIC_GA_ID;
  const ld = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: SITE.name,
    url: SITE.url,
    email: SITE.email,
    telephone: SITE.phone,
    image: `${SITE.url}/logo.png`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Hyderabad",
      addressRegion: "Telangana",
      addressCountry: "IN",
    },
    areaServed: SITE.areaServed,
    openingHours: "Mo-Sa 10:00-20:00",
    sameAs: [SITE.portfolio, SITE.mapLink],
    contactPoint: [{ "@type": "ContactPoint", telephone: SITE.phone, contactType: "sales", areaServed: "IN", availableLanguage: ["en", "te", "hi"] }],
  };

  return (
    <html lang="en-IN">
      <body>
        <header className="site-header">
          <div className="wrap header-inner">
            <Link href="/" className="brand" aria-label={`${SITE.name} home`}>
              <img src="/logo.png" alt={`${SITE.name} logo`} width="180" height="56" />
            </Link>
            <nav className="nav" aria-label="Primary">
              <Link className="hide-mobile" href="/#services">Services</Link>
              <Link className="hide-mobile" href="/blog">Guides</Link>
              <Link className="hide-mobile" href="/#portfolio">Portfolio</Link>
              <Link className="hide-mobile" href="/request-a-quote">Request a Quote</Link>
              <a className="btn btn-small" href={waLink()} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              <Link className="btn btn-small" href="/request-a-quote">Get a Quote</Link>
            </nav>
          </div>
        </header>

        <main>{children}</main>

        <footer className="site-footer">
          <div className="wrap footer-grid">
            <div>
              <div className="footer-brand">{SITE.name}</div>
              <p className="muted">Custom printing and packaging solutions for businesses, manufacturers, and brands.</p>
              <p className="muted small">Contact: {SITE.contactName}</p>
            </div>
            <div>
              <div className="footer-title">Contact</div>
              <p><a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a></p>
              <p><a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
              <p><a href={SITE.mapLink} target="_blank" rel="noopener noreferrer">Hyderabad, Telangana (View map)</a></p>
              <p className="muted small">{SITE.hours}</p>
            </div>
            <div>
              <div className="footer-title">Quick links</div>
              <p><Link href="/#services">Services</Link></p>
              <p><Link href="/request-a-quote">Request a Quote</Link></p>
              <p><a href={SITE.portfolio} target="_blank" rel="noopener noreferrer">Portfolio</a></p>
              <p><Link href="/privacy">Privacy Policy</Link></p>
            </div>
          </div>
          <div className="wrap footer-bottom">
            <span>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</span>
            <span>Serving {SITE.areaServed.join(", ")}.</span>
          </div>
        </footer>

        <a className="wa-float" href={waLink()} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp">WhatsApp</a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
        {ga && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}</Script>
          </>
        )}
      </body>
    </html>
  );
}
