import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Cancellation & Reprint Policy",
  description: `Cancellation, reprint and refund terms for custom printing orders from ${SITE.name}.`,
  alternates: { canonical: "/refund-policy" },
};

const UPDATED = "23 December 2026";

export default function RefundPolicyPage() {
  return (
    <LegalPage title="Cancellation & Reprint Policy" updated={UPDATED}>
      <p>Printing is made to order, so cancellations and reprints depend on the stage of the job.</p>

      <h2>Payment background</h2>
      <p>Orders require a 50% advance; the remaining 50% is payable when the printed material is ready for dispatch/delivery.</p>

      <h2>Cancellation</h2>
      <ul>
        <li>Before production starts: cancellation is accepted in writing. The advance is refunded only if no materials or work have already been committed to your order.</li>
        <li>After production starts: cancellation is not possible.</li>
        <li>Custom or personalised items are produced to your approved specification.</li>
      </ul>
      <p>
        Send cancellation requests in writing to <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or on WhatsApp (+91
        94412 30700). A cancellation is effective only when we confirm it.
      </p>

      <h2>Refunds</h2>
      <p>
        Our current stated position is that payments are non-refundable. An exception applies where a defect caused
        by us cannot be fixed by a reprint. Nothing in this policy excludes rights that the law does not allow us to
        exclude.
      </p>

      <h2>Reprints</h2>
      <p>
        If the finished job differs from the approved proof or specification because of a fault on our side, we will
        reprint the job, or refund it if a reprint is not possible. We may ask for photos and batch details.
      </p>
      <p>We do not normally reprint or refund for:</p>
      <ul>
        <li>Errors present in the artwork or proof you approved (spelling, layout, size, missing content).</li>
        <li>Reasonable colour variation between screen and print, or between paper stocks and print runs.</li>
        <li>Damage after delivery, or damage from improper use or storage.</li>
      </ul>

      <h2>Reporting a problem</h2>
      <p>
        Report any quality issue within 7 days of delivery, with photos and the order reference, to{" "}
        <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or <a href={`tel:${SITE.phone}`}>{SITE.phoneDisplay}</a>. We
        will confirm what information we need and the next steps.
      </p>

      <h2>Returns</h2>
      <p>Returns are not accepted, except for defective items covered above.</p>

      <h2>Refund method</h2>
      <p>Approved refunds are paid back through the original payment method. Refund processing time is confirmed when a refund is approved.</p>
    </LegalPage>
  );
}
