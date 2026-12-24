# Bhargavi Graphics — Service Catalogue Structure (Internal)

> Status: internal reference. This document is not published on the website.
> Wave 1 implements **six approved categories** covering the **18 existing services only**.
> The **12 additional service slots are pending** owner confirmation and are **not** published anywhere on the site, MCP server, `llms.txt`, or sitemap.

## Approved general statements

These three statements are used everywhere a general MOQ, timeline or pricing statement is needed. Do not replace them with universal numeric claims. Per-service overrides may only be added once confirmed by the owner.

- **MOQ:** Minimum order quantity varies depending on the product and specifications.
- **Production & delivery timelines:** Production and delivery timelines are confirmed in the quotation.
- **Pricing:** Pricing depends on quantity, material, GSM, size, printing and finishing requirements.

## Service area

- Andhra Pradesh and Telangana (base: Hyderabad, Telangana).
- "Serving South India" has been removed.

## URL architecture

- `/services` — all-services hub, grouped by the six categories.
- `/services/{category}` — one hub page per category.
- `/{slug}` — each existing service keeps its original root URL (unchanged).
- Breadcrumbs: Home › Services › Category › Service.
- Header navigation "Services" points to `/services`; the homepage lists services grouped by category.

## Categories and existing services (18)

| Category | Slug | Existing services (root URLs unchanged) | Existing count | Pending slots |
| --- | --- | --- | --- | --- |
| Packaging & Labels | `packaging-labels` | Packaging / Cardboard Bulk Printing (`/packaging-cardboard-bulk-printing`), Flute Board Printing (`/flute-board-printing`), Packing Pouches Printing (`/pouches-printing`), Labels / Stickers (`/labels-stickers-printing`) | 4 | 2 |
| Commercial & Marketing Print | `commercial-printing` | Brochures / Catalogues (`/brochure-printing`), Flyers / Pamphlets (`/flyers-pamphlets`) | 2 | 3 |
| Business Stationery & Cards | `business-stationery` | Letterheads Printing (`/letterhead-printing`), Visiting Cards (`/visiting-card-printing`), Bill Books / Voucher Books (`/bill-books`), ID Cards (`/id-cards`) | 4 | 2 |
| Healthcare & Institutional Printing | `healthcare-printing` | OP Files, X-Ray Covers, Report Covers (`/report-covers-files`) | 1 | 1 |
| Signage & Displays | `signage-displays` | Flex & Vinyl Printing (`/flex-vinyl-printing`), Hoarding / Stalls / Standees Making (`/hoarding-stalls-standees`) | 2 | 2 |
| Apparel, Bags & Promotional | `apparel-bags-promotional` | Cloth Printing (T-Shirts & Cloth Flags) (`/cloth-printing`), Screen Printing (`/screen-printing`), Jute Bags / Carry Bags Printing (`/jute-carry-bags-printing`), Gift Items Printing (`/gift-items-printing`), Key Chains Printing (`/key-chains-printing`) | 5 | 2 |
| **Total** | | | **18** | **12** |

## Pending slots (12) — NOT confirmed, NOT published

These are placeholders from the earlier planning discussion. They must not be added to `lib/products.ts`, `lib/categories.ts`, `mcp-server/src/services.ts`, `llms.txt`, the sitemap or any page until the owner confirms the actual service names, scope, URLs and specifications.

| Ref | Category | Candidate slot (unconfirmed) |
| --- | --- | --- |
| M1 | Packaging & Labels | Paper carry bags (e.g. kraft / paper bags) |
| M2 | Packaging & Labels | Food packaging boxes |
| M3 | Commercial & Marketing Print | Posters |
| M4 | Commercial & Marketing Print | Calendars & diaries |
| M5 | Commercial & Marketing Print | Invitation / wedding / menu cards |
| M6 | Business Stationery & Cards | Notebooks / registers |
| M7 | Business Stationery & Cards | Spiral binding / lamination / photocopy |
| M8 | Healthcare & Institutional Printing | Prescription pads / case sheets / forms |
| M9 | Signage & Displays | Acrylic / sunboard / glow-sign boards |
| M10 | Signage & Displays | Danglers / shelf talkers / POS displays |
| M11 | Apparel, Bags & Promotional | Mugs / pens / drinkware |
| M12 | Apparel, Bags & Promotional | Mementos / trophies / photo frames |

## Business information still needed (owner confirmation)

- Confirmed list of the 12 additional services (names, descriptions, uses, categories, URL slugs).
- Per-service confirmed MOQ / timeline rules if any service should differ from the general statements.
- Full registered business name, complete shop address with PIN code, Google Business Profile link and social profiles for NAP consistency.
- Delivery, payment, cancellation/reprint and tax/legal details for policy drafts.
- Lead notification recipient address and approved sender domain/from-address.
- Owner for approving legal drafts and business facts.

## Files that define the catalogue

- `lib/categories.ts` — six categories (slug, name, short description, intro, SEO title/description).
- `lib/products.ts` — 18 services, galleries, related services, recommendation rules, shared FAQs.
- `lib/config.ts` — `SITE` details and `STATEMENTS` (approved wording).
- `mcp-server/src/services.ts` — standalone MCP server mirror (kept in sync; verified by `scripts/test-catalogue.ts`).
- `public/llms.txt` — AI discovery summary (18 services, six categories, approved wording).
- `scripts/test-catalogue.ts` — catalogue consistency tests (`npm run test:catalogue`).
