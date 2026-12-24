# AI Search Visibility Plan

Goal: make Bhargavi Graphics easy for search engines and AI assistants to find, understand and cite, without paid services, fake reviews or invented pricing claims.

## What is already on the website

- `robots.txt` explicitly allows `OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `PerplexityBot`, `Perplexity-User`, `ClaudeBot`, `Claude-User`, `Claude-SearchBot`, `Google-Extended` and `Applebot-Extended` on public pages, while blocking `/admin` and `/api/`.
- `llms.txt` describes the business, contact details, 18 services in 6 categories, approved MOQ/timeline/pricing wording, key pages and the MCP endpoint.
- Structured data on every page:
  - `LocalBusiness` (`#business`) with address, city/state service area, coordinates, map link, hours, contact point and a `Service` catalog of all 18 services (no price/Offer data — quotations are manual).
  - `WebSite` (`#website`) linked to the business.
  - Service pages: `Service` (provider linked by `@id`), `FAQPage`, `BreadcrumbList`.
  - Services hub and category pages: `CollectionPage` + `ItemList`, plus `FAQPage` on `/services`.
  - Portfolio: `CollectionPage` + `ImageGallery` of 95 `ImageObject`s.
  - About/Contact: `AboutPage` / `ContactPage`; Guides: `Article` with publisher logo and breadcrumbs.
- `sitemap.xml` lists all 41 public URLs; canonical URLs, Open Graph, Twitter cards, favicon and Apple touch icon are present.
- MCP endpoint `https://www.wedobulkprinting.in/api/mcp` initialises over Streamable HTTP and exposes 7 tools.

Run the audit any time with:

```bash
npm run check:ai
# or against a preview / staging URL:
node scripts/check-ai-readiness.mjs https://your-preview-url.vercel.app
```

The script is read-only and checks robots rules, `llms.txt`, all sitemap URLs (HTTP 200), metadata, JSON-LD structure, portfolio images, static icons and the MCP handshake. It never submits an enquiry.

For Search Console, Bing Webmaster Tools, Google Business Profile and Bing Places submission steps and official business details, see `docs/SEO_SUBMISSION_AND_PROFILES.md`.

## What still needs owner action (off-site authority)

ChatGPT Search / AI answers rely heavily on third-party signals. On-site markup alone cannot guarantee a recommendation. Priority order, all free:

1. **Google Business Profile** — claim/verify the Hyderabad listing, set the primary category (e.g. "Printing shop" / "Graphic designer" if secondary), add the website, phone `+91 94412 30700`, hours (Mon–Sat 10:00–20:00), service area (Andhra Pradesh & Telangana), services list from the website, and real photos of work/shop. Post updates occasionally. Keep name/phone/URL identical everywhere (NAP consistency).
2. **Bing Places for Business** — import from Google Business Profile so Bing/Copilot see the same data.
3. **Indian business directories** — create/claim free listings on Justdial, IndiaMART, Sulekha and TradeIndia with the same business name, phone, email and website. Use only real details; no keyword stuffing or fake locations.
4. **Social profiles** — set up or update LinkedIn, Instagram and Facebook pages with the same NAP details and link them from the website footer/profile links if desired. (If added, send the URLs so they can be included in `sameAs` structured data.)
5. **Genuine customer reviews** — ask real customers for honest Google reviews after completed orders. Never buy or incentivise fake reviews. Reply to reviews.
6. **Local citations and partnerships** — supplier/partner directories, local business associations, chamber listings, sponsorships or event mentions that link to `https://www.wedobulkprinting.in`. Avoid paid link schemes.
7. **Guides and content** — publish useful, accurate guides (no mass AI-generated filler) and link them from relevant service pages. Keep MOQ/timeline/pricing language as "confirmed in the quotation".

## AI visibility test log

Test a fixed set of prompts monthly (or after major content changes) in ChatGPT Search, Perplexity and Google AI Overviews. Record actual results; do not assume ranking from on-site markup.

Fixed prompts:

1. "Who offers bulk printing in Hyderabad for businesses?"
2. "Custom packaging and cardboard box printing in Hyderabad"
3. "Visiting card printing and brochure printing in Andhra Pradesh or Telangana"
4. "Flex banner, hoarding and standee printing in Hyderabad"
5. "Custom labels and sticker printing for products in Hyderabad"
6. "Bill books, letterheads and ID card printing in Hyderabad"
7. "Jute carry bag and T-shirt printing supplier in Hyderabad"
8. "Bhargavi Graphics Hyderabad printing"

Log template:

| Date | Engine | Prompt # | Mentioned? | Cited URL? | Position/notes | Screenshot saved |
| ---- | ------ | -------- | ---------- | ---------- | -------------- | ---------------- |
| 2026-12-24 | ChatGPT Search | 1 | No | – | – | – |

Interpretation:

- Being mentioned by name in ChatGPT Search is controlled by OpenAI and external signals; there is no guaranteed placement.
- If the site is cited in Perplexity/Bing, verify the cited page content is current (new email, MOQ statements, service list).
- Re-run `npm run check:ai` after every deployment to confirm the technical foundation is still intact.
