import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${SITE.name} collects, uses and protects the details you share through quotation requests, WhatsApp and AI assistant enquiries.`,
  alternates: { canonical: "/privacy" },
};

const UPDATED = "23 December 2026";

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated={UPDATED} eyebrow="Privacy">
      <p>
        Bhargavi Graphics is a printing and packaging business based in Hyderabad, Telangana, India, serving Andhra
        Pradesh and Telangana. This policy explains what personal information we collect through this website, the
        quotation form and the MCP endpoint used by AI assistants, and how we use it.
      </p>

      <h2>Information we collect</h2>
      <p>When you request a quotation or contact us, we may collect:</p>
      <ul>
        <li>Your name, company/business name, mobile number, WhatsApp number and email address.</li>
        <li>The products or services selected, quantity, size, material, colour, finishing and delivery location.</li>
        <li>Any additional instructions you write, and design or reference files you upload (PDF, JPG, PNG, AI or CDR, up to 4 MB through the website form).</li>
        <li>How you arrived at our site: campaign parameters (UTM source/medium/campaign/term/content), the referring page, the landing page, and a derived channel (for example direct, Google, Bing, ChatGPT, Perplexity, Claude, Gemini or referral).</li>
        <li>Technical information needed to operate and secure the site, such as your IP address (used for rate limiting) and standard server logs.</li>
      </ul>
      <p>We do not ask for payment card details on this website.</p>

      <h2>How we use it</h2>
      <ul>
        <li>To prepare and send your quotation and to communicate about it.</li>
        <li>To produce and deliver an order you approve.</li>
        <li>To keep records of enquiries and orders for business and legal purposes.</li>
        <li>To understand which channels bring enquiries to us and to improve our services.</li>
        <li>To protect the site from spam and abuse (for example, rate limiting and a hidden anti-spam field).</li>
      </ul>
      <p>We do not sell your personal information.</p>

      <h2>Where it is stored and who processes it</h2>
      <p>
        Enquiries are stored in a Supabase database, uploaded design files in a private Supabase storage bucket, and
        the website is hosted on Vercel. Access to enquiries is limited to authorised staff through a
        password-protected admin area.
      </p>
      <ul>
        <li>Vercel (hosting).</li>
        <li>Supabase (database and file storage).</li>
        <li>RTC Cargo (transport operator): your name, phone number and delivery address are shared so that dispatched orders can be delivered.</li>
        <li>WhatsApp, if you choose to contact us there.</li>
      </ul>

      <h2>AI assistants</h2>
      <p>
        Our MCP service lets AI assistants look up our services and, when you ask them to, submit a quotation enquiry
        using the details you provide. Only share information with an AI assistant that you are happy for it to pass
        to us. The AI provider’s own privacy policy also applies to your use of that assistant.
      </p>

      <h2>Analytics and cookies</h2>
      <p>
        Google Analytics (GA4) is not currently configured on this website, and we do not use advertising cookies.
        Attribution parameters in a link are used only to record how an enquiry reached us. If analytics is enabled
        later, this section will describe what it collects and any cookie choices.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Enquiry records: 24 months.</li>
        <li>Uploaded design files: 12 months after the related order is completed or the enquiry is closed.</li>
      </ul>
      <p>We may keep records longer where the law requires it.</p>

      <h2>Your choices</h2>
      <p>
        You can ask us to access, correct or delete the details you shared, or object to certain uses, by emailing{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or calling <a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a>.
        We may need to verify your identity before acting on a request.
      </p>

      <h2>Security</h2>
      <p>
        We use access controls, private file storage and rate limiting, but no system is completely secure. If a data
        breach affects you, we will notify affected people and any authority as required by law.
      </p>

      <h2>Children</h2>
      <p>Our services are intended for businesses and adults. We do not knowingly collect information from children.</p>

      <h2>Changes to this policy</h2>
      <p>We may update this policy and will post the new version with its effective date. The effective date is the date it is published.</p>

      <h2>Contact</h2>
      <p>
        Bhargavi Graphics, Hyderabad, Telangana, India.
        <br />
        Email: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
        <br />
        Phone/WhatsApp: <a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a>
      </p>
    </LegalPage>
  );
}
