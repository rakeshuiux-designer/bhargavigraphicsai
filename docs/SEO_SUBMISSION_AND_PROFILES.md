# Search Console, Bing Webmaster Tools, Google Business Profile & Bing Places

Status checked: **24 Dec 2026**. This file is the submission runbook and the
single source of truth for official profile details. It does not claim that any
account, property, listing or page has been verified or indexed.

## 1. Official website facts (use exactly)

| Field | Official value |
| --- | --- |
| Business name | Bhargavi Graphics |
| Canonical website | `https://www.wedobulkprinting.in` |
| Sitemap | `https://www.wedobulkprinting.in/sitemap.xml` |
| Public email | `rakesh@wedobulkprinting.in` |
| Phone / WhatsApp | `+91 94412 30700` (`+919441230700`, `wa.me/919441230700`) |
| Contact person | Rakesh Aala |
| Hours | Mon-Sat: 10:00 AM - 8:00 PM |
| Public location | Hyderabad, Telangana, India |
| Service area | Andhra Pradesh and Telangana |
| Map reference | `https://www.google.com/maps?q=17.359108,78.536449` |
| Primary services | 18 services in 6 categories (see below) |

Important limits:

- The website publishes **only** "Hyderabad, Telangana, India" - no street
  address is published. If a profile needs a street address or storefront,
  use only the owner's real, verifiable address from business records. Do not
  invent or borrow an address.
- The website states only Mon-Sat hours. Confirm Sunday/holiday hours with the
  owner before entering them in a profile.
- Use the same name, phone, website and service area everywhere. Do not add
  keywords to the business name or create duplicate listings.
- Description wording must keep the production disclosure: printing is arranged
  through production partners and Bhargavi Graphics coordinates requirements,
  design support, proofing and delivery. Never claim factory/machinery ownership,
  invented MOQ, pricing, reviews, certifications or delivery guarantees.

### Copy-ready profile description

> Bhargavi Graphics provides printing and packaging coordination for businesses
> in Hyderabad, Andhra Pradesh and Telangana. Services include packaging and
> cardboard box printing, labels and stickers, pouches, brochures, flyers,
> letterheads, visiting cards, bill books, ID cards, OP files and report covers,
> flex and vinyl printing, hoardings, stall branding, standees, cloth and
> T-shirt printing, screen printing, jute carry bags, gift items and key chains.
> Printing is arranged through production partners; Bhargavi Graphics
> coordinates your requirements, design support, proofing and delivery. Minimum
> order quantity, pricing and timelines depend on the product and
> specifications and are confirmed in the quotation. Request a quotation at
> https://www.wedobulkprinting.in/request-a-quote.

### Services to list (18 published services)

- Packaging / Cardboard Bulk Printing
- Flute Board Printing
- Packing Pouches Printing
- Labels / Stickers
- Brochures / Catalogues
- Flyers / Pamphlets
- Letterheads Printing
- Visiting Cards
- Bill Books / Voucher Books
- ID Cards
- OP Files, X-Ray Covers, Report Covers
- Flex & Vinyl Printing
- Hoarding / Stalls / Standees Making
- Cloth Printing (T-Shirts & Cloth Flags)
- Screen Printing
- Jute Bags / Carry Bags Printing
- Gift Items Printing
- Key Chains Printing

## 2. Google Search Console

Current on-site readiness:

- `https://www.wedobulkprinting.in/robots.txt` points to the sitemap and allows
  crawling of public pages while disallowing `/admin` and `/api/`.
- `https://www.wedobulkprinting.in/sitemap.xml` returns 200 and lists 41 public
  `https://www.wedobulkprinting.in/...` URLs.
- The Google HTML verification file is already deployed and live at
  `https://www.wedobulkprinting.in/googlefb857bc4b7f84560.html` (HTTP 200,
  body: `google-site-verification: googlefb857bc4b7f84560.html`).

Steps (owner Google account required; not completed in this environment):

1. Open <https://search.google.com/search-console> and sign in with an account
   that owns/manages Bhargavi Graphics.
2. Add a **URL-prefix** property: `https://www.wedobulkprinting.in/`.
   Choose **HTML file** verification; it should detect the existing
   `googlefb857bc4b7f84560.html` file. If adding a **Domain** property instead,
   a DNS TXT record is required and must be approved before any DNS change.
3. Once verified, open **Sitemaps** and submit
   `https://www.wedobulkprinting.in/sitemap.xml`.
4. Use **URL Inspection** on the homepage, a service page, `/portfolio`,
   `/request-a-quote`, and a guide article. Request indexing only if needed.
5. Check **Pages / Indexing** later. A submitted sitemap or successful fetch
   does not mean a URL is indexed; report indexing only from the GSC report
   ("URL is on Google").

## 3. Bing Webmaster Tools

Current on-site readiness:

- The same `robots.txt` and 41-URL sitemap serve Bing.
- No Bing verification file or `msvalidate.01` meta tag is currently present in
  the repository or live HTML. Do not claim Bing verification until one is
  added and the account shows verified.

Steps (owner Microsoft/Bing account required; not completed here):

1. Open <https://www.bing.com/webmasters> and sign in.
2. Add site `https://www.wedobulkprinting.in/`.
3. Verify using either:
   - **Import from Google Search Console** if the GSC property above is verified
     and linked, or
   - a Bing-provided XML file / meta tag / DNS record. If a DNS record is
     required, show the exact record and get approval before changing DNS.
4. Submit `https://www.wedobulkprinting.in/sitemap.xml` under **Sitemaps**.
5. Check **Site Explorer / URL Inspection** for indexing status. Do not report
   pages as indexed until Bing shows them.

## 4. Google Business Profile

Steps (owner Google account required; no listing created or edited here):

1. Search Google Maps for `Bhargavi Graphics Hyderabad` and check for an
   existing listing first. If a real listing exists, claim it instead of
   creating a duplicate. If none exists, create a new profile.
2. Use the official facts in section 1 exactly. Suggested primary category:
   **Printing shop**. Choose only additional platform categories that accurately
   describe coordination of printing/packaging services; avoid factory or
   manufacturer claims.
3. Add the website `https://www.wedobulkprinting.in` and quote page; phone
   `+91 94412 30700`; contact email `rakesh@wedobulkprinting.in` if the field is
   offered.
4. Set the service area to **Hyderabad, Andhra Pradesh and Telangana** only.
   If using a storefront address, enter only the owner's real verified address.
5. Add the copy-ready description and the 18 services above. Do not add prices,
   MOQs, guarantees or review claims.
6. Upload only genuine business/work/design photos the owner has the right to
   use. Do not use stock or unrelated photos.
7. Complete Google's verification process and record the status only after the
   dashboard shows **Verified**.

## 5. Bing Places for Business

Steps (owner Microsoft account required; no listing created or edited here):

1. Open <https://www.bingplaces.com>, search for `Bhargavi Graphics Hyderabad`
   first and claim any existing real listing rather than duplicating it.
2. If Google Business Profile is verified, use Bing Places' import option to
   keep name, phone, website, hours, categories, description and services
   consistent with section 1. Otherwise create the listing manually with the
   same facts.
3. Keep the description, 18 services and production disclosure identical to
   the website. Do not invent prices, attributes, awards or reviews.
4. Complete Bing's verification and record completion only when Bing shows the
   listing as verified.

## 6. Re-check commands (read-only)

```powershell
npm run audit:site
npm run check:ai
node scripts/check-ai-readiness.mjs
```

Manual live checks:

```powershell
# Apex HTTP redirects to www
curl.exe -sS -o NUL -D - --max-redirs 0 https://wedobulkprinting.in/robots.txt?x=1
# Sitemap and verification file
curl.exe -sS https://www.wedobulkprinting.in/sitemap.xml
curl.exe -sS https://www.wedobulkprinting.in/googlefb857bc4b7f84560.html
```

## 7. Current blockers

- No authenticated Google Search Console, Bing Webmaster Tools, Google Business
  Profile or Bing Places session is available in this environment, so sitemap
  submission, URL indexing checks and profile claims/creation/verification have
  **not** been performed.
- Bing site verification needs either a Google Search Console import from the
  owner's account or a Bing-issued verification file/meta tag/DNS record.
- Google Business Profile / Bing Places need the owner's real street address (if
  a storefront is used), Sunday/holiday hours confirmation, genuine photos and
  the platform verification step. Those details are not published on the
  website and must not be invented.
