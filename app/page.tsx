import Link from "next/link";
import { products } from "@/lib/products";
import { SITE, STATEMENTS, PRODUCTION_PARTNER_NOTE, waLink } from "@/lib/config";
import ServiceGroups from "@/components/ServiceGroups";
import SiteImage from "@/components/SiteImage";

const why = [
  {
    title: "Customised solutions",
    text: "Sizes, materials, finishes, and quantities tailored to your requirement.",
    icon: (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    ),
  },
  {
    title: "Design support",
    text: "Share your own artwork or get graphic design assistance from our team.",
    icon: (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.5-3.5L9 20" />
      </svg>
    ),
  },
  {
    title: "Clear pricing",
    text: STATEMENTS.pricing,
    icon: (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 1v22" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
  },
  {
    title: "Flexible order quantities",
    text: STATEMENTS.moq,
    icon: (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    ),
  },
  {
    title: "Confirmed timelines",
    text: STATEMENTS.turnaround,
    icon: (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
      </svg>
    ),
  },
  {
    title: `Serving ${SITE.serviceArea}`,
    text: "Based in Hyderabad, we work with businesses, manufacturers and brands across Andhra Pradesh and Telangana.",
    icon: (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" />
      </svg>
    ),
  },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <p className="eyebrow">Printing &amp; Graphic Designing in Hyderabad</p>
            <h1>All types of Bulk Printing Solutions, for AP &amp; Telangana</h1>
            <p className="lead">
              From custom product packaging to commercial printing, {SITE.name} coordinates tailored printing solutions
              through production partners for businesses, manufacturers, and brands across {SITE.serviceArea}.
            </p>
            <div className="row">
              <a className="btn o" href="#services">Explore Our Services</a>
              <a className="btn g" href={waLink()} target="_blank" rel="noopener noreferrer">WhatsApp Enquiry</a>
            </div>
            <div className="hero-points">
              <span>Graphic designing &amp; printing</span>
              <span>Custom specifications &amp; sizes</span>
              <span>Hyderabad • Telangana • Andhra Pradesh</span>
            </div>
          </div>
          <div className="hero-media card">
            <SiteImage
              src="/products/offset-printing-machine.jpg"
              alt="Offset printing for bulk orders arranged by Bhargavi Graphics through production partners"
              width={1200}
              height={800}
              priority
              sizes="(max-width: 900px) 100vw, 560px"
            />
          </div>
        </div>
      </section>

      <section className="sec" id="services">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Our services</p>
              <h2>Printing Services for Every Business Need</h2>
              <p className="muted">
                {products.length} services grouped into six categories. Choose a service to see details and request a
                quotation, or <Link href="/services">browse all services</Link>.
              </p>
            </div>
            <Link className="btn o btn-small" href="/services">All services</Link>
          </div>
          <ServiceGroups categoryLevel={3} serviceLevel={4} />
          <p className="muted small" style={{ marginTop: 18 }}>
            Don&#39;t see your item listed? Send your requirement and we&#39;ll confirm the best option.
          </p>
        </div>
      </section>

      <section className="sec alt">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Why choose us</p>
              <h2>Why Businesses Choose {SITE.name}</h2>
            </div>
          </div>
          <div className="grid why-grid">
            {why.map((item) => (
              <div className="card feature" key={item.title}>
                <span className="feature-icon">{item.icon}</span>
                <h3>{item.title}</h3>
                <p className="muted">{item.text}</p>
              </div>
            ))}
          </div>
          <p className="muted small" style={{ marginTop: 18 }}>{PRODUCTION_PARTNER_NOTE}</p>
        </div>
      </section>

      <section className="sec" id="portfolio">
        <div className="wrap narrow">
          <div>
            <p className="eyebrow">Portfolio</p>
            <h2>See Our Design &amp; Print Work</h2>
            <p className="muted">
              Our design and print portfolio covers packaging, labels, cards, brochures, and brand print materials for
              different businesses. View a selection of the work in the portfolio.
            </p>
            <div className="row" style={{ justifyContent: "center" }}>
              <Link className="btn o" href="/portfolio">View Portfolio</Link>
              <Link className="btn" href="/request-a-quote">Request a Quote</Link>
            </div>
            <div className="blog-tags" style={{ justifyContent: "center", marginTop: 16 }}>
              <span className="tag">Packaging</span>
              <span className="tag">Labels &amp; Stickers</span>
              <span className="tag">Visiting Cards</span>
              <span className="tag">Brochures</span>
              <span className="tag">Flex &amp; Signage</span>
            </div>
          </div>
        </div>
      </section>

      <section className="sec cta-band">
        <div className="wrap cta-band-inner">
          <div>
            <h2>Have a Printing Requirement?</h2>
            <p>Share your product, quantity, size, and location. We’ll get back with the right printing solution and quote.</p>
            <p className="contact-line">
              <a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a> <span aria-hidden="true">•</span> <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            </p>
          </div>
          <div className="row">
            <Link className="btn" href="/request-a-quote">Request a Quote</Link>
            <a className="btn o light" href={waLink()} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
          </div>
        </div>
      </section>
    </>
  );
}
