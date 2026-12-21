import { SITE } from "@/lib/config";

export const metadata = {
  title: "Privacy Policy",
  description: `How ${SITE.name} collects, uses and protects the details you share through quotation requests, WhatsApp and AI assistant enquiries.`,
  alternates: { canonical: "/privacy" },
};

const updated = "21 December 2026";

export default function PrivacyPage() {
  return (
    <div className="sec">
      <div className="wrap narrow">
        <p className="eyebrow">Privacy</p>
        <h1>Privacy Policy</h1>
        <p className="muted small">Last updated: {updated}</p>

        <div className="card" style={{ padding: 24, lineHeight: 1.7 }}>
          <h2>Who we are</h2>
          <p>
            {SITE.name} is a printing and packaging business based in {SITE.address}. This policy explains what
            information we collect when you request a quotation or contact us, and how we use it.
          </p>

          <h2>Information we collect</h2>
          <ul>
            <li>Contact details you give us: name, company name, mobile number, WhatsApp number and email address.</li>
            <li>Your requirement details: products, quantity, size, material, colour, finishing, delivery location and notes.</li>
            <li>Design or reference files you choose to upload.</li>
            <li>Enquiry source details: UTM parameters, referring page, landing page and discovery channel (for example website form, WhatsApp or an AI assistant).</li>
          </ul>

          <h2>How we use it</h2>
          <ul>
            <li>To prepare and share your quotation and to respond to your enquiry.</li>
            <li>To contact you about your order or request, including by phone, WhatsApp or email.</li>
            <li>To understand which channels bring genuine business enquiries so we can improve our services.</li>
          </ul>
          <p>We do not sell your personal information.</p>

          <h2>Where it is stored</h2>
          <p>
            Enquiries are stored in our Supabase database and uploaded files in a private storage bucket. Our website
            is hosted on Vercel. These providers process data on our behalf. Access to the enquiry dashboard is
            restricted to authorised staff.
          </p>

          <h2>AI assistants</h2>
          <p>
            Our MCP service lets AI assistants look up our services and, when you ask them to, submit a quotation
            enquiry using the details you provide. Only share information with an AI assistant that you are happy for
            it to pass to us. The AI provider&apos;s own privacy policy also applies to your use of that assistant.
          </p>

          <h2>Retention and your choices</h2>
          <p>
            We keep enquiry records for as long as needed to serve you and maintain business records. You can ask us
            to access, correct or delete the details you shared by emailing{" "}
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or calling{" "}
            <a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a>.
          </p>

          <h2>Cookies and analytics</h2>
          <p>
            The website does not set advertising cookies. If Google Analytics is enabled, it helps us understand
            aggregate website usage. Attribution parameters in a link are used only to record how an enquiry reached us.
          </p>

          <h2>Contact</h2>
          <p>
            {SITE.name} — {SITE.contactName}
            <br />
            Phone / WhatsApp: <a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a>
            <br />
            Email: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          </p>
        </div>
      </div>
    </div>
  );
}
