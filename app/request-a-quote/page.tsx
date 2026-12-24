import QuoteForm from "@/components/QuoteForm";
import PrintAssistant from "@/components/PrintAssistant";
import { SITE, PRODUCTION_PARTNER_NOTE } from "@/lib/config";

// Attribution (UTM/referrer) is resolved client-side in QuoteForm so this page
// stays static and metadata renders in <head>.
export const metadata = {
  title: "Request a Quote",
  description: `Request a printing quotation from ${SITE.name}. Share your product, quantity, size, and delivery location for a quick quote.`,
  alternates: { canonical: "/request-a-quote" },
};

export default function QuotePage() {
  return (
    <div className="sec">
      <div className="wrap narrow">
        <p className="eyebrow">Get a quote</p>
        <h1>Request a Quote</h1>
        <p className="lead">Tell us what you need printed. We’ll review your requirements and get back with the right solution and quotation.</p>
        <p className="muted small">{PRODUCTION_PARTNER_NOTE}</p>
        <div className="contact-inline card">
          <span><strong>Phone/WhatsApp:</strong> <a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a></span>
          <span><strong>Email:</strong> <a href={`mailto:${SITE.email}`}>{SITE.email}</a></span>
          <span><strong>Hours:</strong> {SITE.hours}</span>
        </div>
        <QuoteForm />
        <div style={{ marginTop: 24 }}>
          <PrintAssistant />
        </div>
      </div>
    </div>
  );
}
