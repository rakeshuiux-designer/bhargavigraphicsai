import Link from "next/link";
import { products } from "@/lib/products";
import { SITE, waLink } from "@/lib/config";

const why = [
  { title: "Customised solutions", text: "Sizes, materials, finishes, and quantities tailored to your requirement." },
  { title: "Design support", text: "Share your own artwork or get graphic design assistance from our team." },
  { title: "Bulk orders welcome", text: "MOQ starts from 500 pieces per item (depends on product/specification)." },
  { title: "Reliable turnaround", text: "Typical turnaround is around 3 days after design approval and confirmation." },
  { title: "Serving South India", text: "Delivery across Hyderabad, Telangana, and Andhra Pradesh." },
  { title: "Clear communication", text: "Quick quotations over WhatsApp/phone with practical print guidance." },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <p className="eyebrow">Printing & Packaging in Hyderabad</p>
            <h1>Professional Printing &amp; Packaging Solutions for Growing Businesses.</h1>
            <p className="lead">
              From premium product packaging to commercial printing, {SITE.name} delivers customised printing
              solutions for businesses, manufacturers, and brands.
            </p>
            <div className="row">
              <Link className="btn" href="/request-a-quote">Request a Quote</Link>
              <a className="btn o" href="#services">Explore Services</a>
              <a className="btn g" href={waLink()} target="_blank" rel="noopener noreferrer">WhatsApp Us</a>
            </div>
            <div className="hero-points">
              <span>MOQ: 500+ pieces</span>
              <span>Typical turnaround: 3 days</span>
              <span>Hyderabad • Telangana • Andhra Pradesh</span>
            </div>
          </div>
          <div className="hero-media card">
            <img src="/products/offset-printing-machine.png" alt="Offset printing machine at Bhargavi Graphics" width="1200" height="900" />
          </div>
        </div>
      </section>

      <section className="sec" id="services">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Our services</p>
              <h2>Printing Services for Every Business Need</h2>
              <p className="muted">Choose a service to see details and request a quotation.</p>
            </div>
          </div>
          <div className="grid services-grid">
            {products.map((p) => (
              <Link key={p.slug} href={`/${p.slug}`} className="card service-card">
                <div className="media">
                  <img src={p.image || `/products/${p.slug}-1.svg`} alt={`${p.name} sample`} loading="lazy" width="1200" height="900" />
                </div>
                <div className="card-body">
                  <h3>{p.name}</h3>
                  <p>{p.short}</p>
                  <span className="link-arrow">Explore service &rarr;</span>
                </div>
              </Link>
            ))}
          </div>
          <p className="muted small" style={{marginTop:18}}>Don&#39;t see your item listed? Send your requirement and we&#39;ll confirm the best option.</p>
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
                <h3>{item.title}</h3>
                <p className="muted">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" id="portfolio">
        <div className="wrap split">
          <div>
            <p className="eyebrow">Portfolio</p>
            <h2>See Our Design &amp; Print Work</h2>
            <p className="muted">
              We’ve worked on packaging, labels, cards, brochures, and brand print materials for different businesses.
              View a selection of our work in the portfolio.
            </p>
            <div className="row">
              <a className="btn o" href={SITE.portfolio} target="_blank" rel="noopener noreferrer">View Portfolio</a>
              <Link className="btn" href="/request-a-quote">Request a Quote</Link>
            </div>
          </div>
          <div className="card note-card">
            <h3>What you can expect</h3>
            <ul className="checklist">
              <li>Custom sizes and materials</li>
              <li>Own design accepted (print-ready files)</li>
              <li>Graphic design assistance available</li>
              <li>Quotation based on specs and quantity</li>
              <li>Payment: Bank Transfer / UPI</li>
            </ul>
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
