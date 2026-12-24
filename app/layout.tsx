import "./globals.css";
import Link from "next/link";
import Script from "next/script";
import Image from "next/image";
import type { Metadata } from "next";
import { SITE, PRODUCTION_PARTNER_NOTE, waLink } from "@/lib/config";
import { businessNode, websiteNode } from "@/lib/schema";
import MobileNav from "@/components/MobileNav";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} | Printing & Packaging in Hyderabad`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  alternates: { canonical: `${SITE.url}/` },
  openGraph: {
    siteName: SITE.name,
    type: "website",
    locale: "en_IN",
    url: SITE.url,
    title: `${SITE.name} | Printing & Packaging in Hyderabad`,
    description: SITE.description,
    images: [{ url: "/og-default.jpg", width: 1200, height: 630, alt: `${SITE.name} — printing and packaging in Hyderabad` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} | Printing & Packaging in Hyderabad`,
    description: SITE.description,
    images: ["/og-default.jpg"],
  },
  robots: { index: true, follow: true },
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png", sizes: "64x64" }],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ga = process.env.NEXT_PUBLIC_GA_ID;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [businessNode(), websiteNode()],
  };

  return (
    <html lang="en-IN">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <header className="site-header">
          <div className="wrap header-inner">
            <Link href="/" className="brand" aria-label={`${SITE.name} home`}>
              <Image src="/logo.png" alt={`${SITE.name} logo`} width={200} height={46} sizes="200px" priority />
            </Link>
            <nav className="nav" aria-label="Primary">
              <Link className="nav-link" href="/services">Services</Link>
              <Link className="nav-link" href="/about">About</Link>
              <Link className="nav-link" href="/portfolio">Portfolio</Link>
              <Link className="nav-link" href="/contact">Contact</Link>
              <a className="btn btn-small g hide-mobile" href={waLink()} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              <Link className="btn btn-small hide-sm" href="/request-a-quote">Request a Quote</Link>
            </nav>
            <MobileNav />
          </div>
        </header>

        <main id="main-content" tabIndex={-1}>{children}</main>

        <footer className="site-footer">
          <div className="wrap footer-grid">
            <div>
              <Image src="/footer-logo.png" alt={`${SITE.name} logo`} className="footer-logo" width={269} height={59} sizes="269px" loading="lazy" />
              <p className="muted">Printing and packaging solutions for businesses, manufacturers, and brands.</p>
              <p className="muted small">{PRODUCTION_PARTNER_NOTE}</p>
              <p className="muted small">Contact: {SITE.contactName}</p>
            </div>
            <div>
              <div className="footer-title">Contact</div>
              <p><a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a></p>
              <p><a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
              <p><a href={SITE.mapLink} target="_blank" rel="noopener noreferrer">Hyderabad, Telangana (View map)</a></p>
              <p className="muted small">{SITE.hours}</p>
              <p className="muted small">Serving {SITE.serviceArea}</p>
            </div>
            <div>
              <div className="footer-title">Quick links</div>
              <p><Link href="/services">Services</Link></p>
              <p><Link href="/blog">Guides</Link></p>
              <p><Link href="/about">About</Link></p>
              <p><Link href="/contact">Contact</Link></p>
              <p><Link href="/request-a-quote">Request a Quote</Link></p>
              <p><Link href="/portfolio">Portfolio</Link></p>
              <p className="footer-policies">
                <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link> ·{" "}
                <Link href="/refund-policy">Refunds &amp; Reprints</Link> · <Link href="/shipping">Delivery</Link>
              </p>
            </div>
          </div>
          <div className="wrap footer-bottom">
            <span>© {new Date().getFullYear()} {SITE.name}. All rights reserved.</span>
            <span>Serving {SITE.serviceArea}.</span>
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
