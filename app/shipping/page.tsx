import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Delivery & Shipping Policy",
  description: `Delivery area, RTC Cargo dispatch, transport charges and receipt inspection for ${SITE.name} orders.`,
  alternates: { canonical: "/shipping" },
};

const UPDATED = "23 December 2026";

export default function ShippingPage() {
  return (
    <LegalPage title="Delivery & Shipping Policy" updated={UPDATED}>
      <h2>Where we deliver</h2>
      <p>We serve Andhra Pradesh and Telangana.</p>

      <h2>Dispatch</h2>
      <ul>
        <li>Orders are dispatched through RTC Cargo.</li>
        <li>The customer pays the transport charges.</li>
        <li>Transit insurance is not included.</li>
        <li>We do not currently offer pickup from our premises. If that changes, this policy will be updated.</li>
      </ul>

      <h2>Timelines</h2>
      <p>
        Production and delivery timelines are confirmed in the quotation. They depend on the product, quantity,
        material, finishing and destination, and start from the advance payment and proof approval.
      </p>
      <p>
        We are not responsible for delays caused by the transport operator, weather, strikes or other events outside
        our control.
      </p>

      <h2>Receiving your order</h2>
      <ul>
        <li>Check the quantity and condition when the consignment arrives.</li>
        <li>
          Report shortages or transit damage within 48 hours, with photos, to{" "}
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or <a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a>. We
          will coordinate with RTC Cargo.
        </li>
      </ul>

      <h2>Address accuracy</h2>
      <p>You are responsible for giving a complete and correct delivery address and a reachable phone number.</p>
    </LegalPage>
  );
}
