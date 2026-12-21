import QuoteForm from "@/components/QuoteForm";
import { SITE } from "@/lib/config";

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

export const metadata = {
  title: "Request a Quote",
  description: `Request a printing quotation from ${SITE.name}. Share your product, quantity, size, and delivery location for a quick quote.`,
  alternates: { canonical: "/request-a-quote" },
};

export default async function QuotePage({ searchParams }: Props) {
  const sp = (await searchParams) as Record<string, string | string[] | undefined>;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  const attribution = {
    utm_source: first(sp["utm_source"]),
    utm_medium: first(sp["utm_medium"]),
    utm_campaign: first(sp["utm_campaign"]),
    utm_term: first(sp["utm_term"]),
    utm_content: first(sp["utm_content"]),
    referrer: undefined,
    landing_page: "/request-a-quote",
    channel: first(sp["utm_source"]) ? "utm" : "direct",
  };

  return (
    <div className="sec">
      <div className="wrap narrow">
        <p className="eyebrow">Get a quote</p>
        <h1>Request a Quote</h1>
        <p className="lead">Tell us what you need printed. We’ll review your requirements and get back with the right solution and quotation.</p>
        <div className="contact-inline card">
          <span><strong>Phone/WhatsApp:</strong> <a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a></span>
          <span><strong>Email:</strong> <a href={`mailto:${SITE.email}`}>{SITE.email}</a></span>
          <span><strong>Hours:</strong> {SITE.hours}</span>
        </div>
        <QuoteForm attribution={attribution} />
      </div>
    </div>
  );
}
