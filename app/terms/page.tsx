import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { SITE, PRODUCTION_PARTNER_NOTE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `Terms for using the ${SITE.name} website and ordering custom printing, packaging and design work.`,
  alternates: { canonical: "/terms" },
};

const UPDATED = "23 December 2026";

export default function TermsPage() {
  return (
    <LegalPage title="Terms & Conditions" updated={UPDATED}>
      <p>
        These terms apply to this website and to printing, packaging and design work ordered from Bhargavi Graphics
        (“we”, “us”), Hyderabad, Telangana, India. By using the site or placing an order you agree to them.
      </p>

      <h2>Our services</h2>
      <p>
        We provide custom printing and packaging services across the categories listed on this website, including
        packaging and labels, commercial print, business stationery, healthcare printing, signage and promotional
        print. Descriptions on the site are general; the exact specification of your job is the one agreed in your
        quotation and order confirmation.
      </p>
      <p>{PRODUCTION_PARTNER_NOTE}</p>

      <h2>Quotations and pricing</h2>
      <ul>
        <li>All prices are quoted per job. Pricing depends on quantity, material, GSM, size, printing and finishing requirements.</li>
        <li>Minimum order quantity varies depending on the product and specifications.</li>
        <li>Production and delivery timelines are confirmed in the quotation.</li>
        <li>A quotation is valid for 15 days unless stated otherwise, and may change if your specification or quantity changes.</li>
        <li>
          Prices are in Indian Rupees. No GST is currently charged because the business is not GST-registered. If that
          changes, prices and invoices will state GST separately.
        </li>
      </ul>

      <h2>Placing an order</h2>
      <p>An order is confirmed only when:</p>
      <ol>
        <li>you approve the quotation and artwork/proof,</li>
        <li>we accept the order in writing, and</li>
        <li>a 50% advance payment is received.</li>
      </ol>
      <p>The remaining 50% is payable when the printed material is ready for dispatch/delivery.</p>
      <p>We may decline an order that is unlawful, infringing, or outside our capabilities.</p>

      <h2>Artwork, proofs and content</h2>
      <ul>
        <li>You are responsible for the accuracy of text, spelling, logos, images and dimensions in the artwork you send, and you confirm you have the right to use it.</li>
        <li>We may assist with design, but final approval of the proof is yours.</li>
        <li>Print colours may vary reasonably from what you see on a screen, and between paper stocks and processes.</li>
        <li>Files sent through the website form are limited to 4 MB (PDF, JPG, PNG, AI, CDR). If your files are larger, contact us and we will tell you how to share them.</li>
      </ul>

      <h2>Payment</h2>
      <ul>
        <li>Accepted methods: Bank Transfer / UPI.</li>
        <li>50% advance; the balance is due when the material is ready for dispatch/delivery.</li>
        <li>This website does not take online payments.</li>
      </ul>

      <h2>Delivery</h2>
      <p>
        We serve Andhra Pradesh and Telangana. Orders are dispatched through RTC Cargo, and the customer pays the
        transport charges. See the Delivery &amp; Shipping Policy.
      </p>

      <h2>Cancellation, reprints and refunds</h2>
      <p>
        See the Cancellation &amp; Reprint Policy. Custom printing is made to order. Our current stated position is that
        payments are non-refundable, except where a reprint is not possible for a defect caused by us. Nothing here
        excludes rights the law does not allow us to exclude.
      </p>

      <h2>Intellectual property</h2>
      <p>
        The website content belongs to Bhargavi Graphics. You keep ownership of your artwork; you grant us the
        limited right to use it to produce your order. We may show completed work in our portfolio unless you object.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent permitted by law, our liability for any order is limited to the amount you paid for that order.
        We are not liable for indirect or consequential loss.
      </p>

      <h2>Governing law</h2>
      <p>
        These terms are governed by the laws of India, and the courts at Hyderabad, Telangana have jurisdiction.
      </p>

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
