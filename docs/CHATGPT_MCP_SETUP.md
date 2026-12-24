# ChatGPT / AI client integration (MCP)

Bhargavi Graphics exposes a public **MCP (Model Context Protocol)** endpoint from the same Vercel deployment as the website:

```
POST https://www.wedobulkprinting.in/api/mcp
```

(or your Vercel preview URL while testing, e.g. `https://<project>.vercel.app/api/mcp`).

- **Transport:** Streamable HTTP, **stateless** (no session ID needed), JSON responses.
- **Methods:** `POST` only (`GET` and `DELETE` return `405`). `OPTIONS` is supported for CORS.
- **Auth:** none — the endpoint is read-mostly plus an enquiry form. It is rate limited (60 requests/min per IP) and honeypot protected.
- **Client headers required by the MCP spec:** `Content-Type: application/json` and `Accept: application/json, text/event-stream`.

## Tools exposed

| Tool | What it does |
| --- | --- |
| `list_services` | Lists all 18 printing & packaging services with MOQ, turnaround, and page URL |
| `get_service_details` | Details for one service by slug (uses, specs, page URL, WhatsApp link) |
| `get_service_recommendations` | Maps a customer use case to the best-fit Bhargavi services |
| `get_pricing_guide` | MOQ, turnaround, payment methods, delivery area, design support |
| `get_faqs` | Common ordering questions and answers |
| `get_contact_info` | Phone, WhatsApp, email, address, hours, service area, map |
| `submit_enquiry` | Validates and stores a quotation request in Supabase with `channel` attribution |

Resources: `services://catalog`, `contact://info`, `pricing://guide`.

The server instructions tell the assistant to never invent prices (all quotes are custom) and to collect and confirm customer details before calling `submit_enquiry`. Enquiries submitted from ChatGPT appear on `/admin` with the channel value the client passes (e.g. `chatgpt`) or `mcp` by default.

## Verify the endpoint before connecting ChatGPT

With the deployment running (local `npm run dev` or production):

```bash
curl -sS -X POST https://www.wedobulkprinting.in/api/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "MCP-Protocol-Version: 2025-06-18" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl-check","version":"1.0.0"}}}'
```

Expected: HTTP 200 with `"serverInfo":{"name":"bhargavi-graphics",...}` and an `instructions` string.

Then list tools:

```bash
curl -sS -X POST https://www.wedobulkprinting.in/api/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'
```

Or use the official visual tester:

```bash
npx @modelcontextprotocol/inspector
# Transport: Streamable HTTP
# URL: https://www.wedobulkprinting.in/api/mcp
```

## Connect it in ChatGPT

Custom connectors are available on paid ChatGPT plans (Plus / Pro / Business / Enterprise / Edu) and the exact menu labels change as OpenAI updates the product. The general steps are:

1. Sign in to ChatGPT on the web.
2. Open **Settings → Apps & Connectors** (older builds: **Settings → Connectors**) **→ Advanced settings** and enable **Developer mode**.
3. Choose **Create** / **Add custom connector**.
4. Name: `Bhargavi Graphics`. Description: `Printing and packaging services in Hyderabad — browse services and request a quotation.`
5. URL: `https://www.wedobulkprinting.in/api/mcp` (or the preview URL while testing).
6. Authentication: **None**.
7. Save, then in a chat enable the connector (or `@`-mention it) and try prompts such as:
   - "What printing services does Bhargavi Graphics offer in Hyderabad?"
   - "I need 1,000 custom cardboard boxes for my skincare brand in Hyderabad — which service fits, and how do I get a quote?"
   - "Submit an enquiry to Bhargavi Graphics: Name, mobile, email, product, quantity, delivery location."

### Notes and expectations

- **There is no guaranteed recommendation or ranking.** A connector makes it *possible* for ChatGPT to read Bhargavi's services and submit enquiries when a user asks about this business or enables the connector. It does not make ChatGPT recommend Bhargavi unprompted, and it does not replace SEO/content work.
- **Public discovery in ChatGPT's app directory** is a separate submission/review process controlled by OpenAI. Requirements typically include a publicly reachable HTTPS endpoint, a privacy policy page (this site has one at `https://www.wedobulkprinting.in/privacy`), domain verification, and a reviewed listing. Treat that as a later step after the deployment is stable on its own domain.
- **Privacy:** Do not ask users to send sensitive data through the tool. `submit_enquiry` needs the customer's name, mobile, email, product, quantity, and location; only submit after the user confirms those details and agrees to be contacted.
- **Tool calls cost a round trip.** The endpoint answers in well under a second locally; real latency depends on Vercel + Supabase region.
- **Stateless design:** each request creates a fresh MCP server/transport, so Vercel can scale freely and no session storage is needed.

## Troubleshooting

| Symptom | Likely cause / fix |
| --- | --- |
| `405` on the connector URL | The endpoint is stateless and only accepts `POST`. Make sure the URL ends in `/api/mcp` and the client uses Streamable HTTP, not SSE-with-GET. |
| `406 Not Acceptable` | Client must send `Accept: application/json, text/event-stream`. |
| `429` | Rate limit hit (60 requests/min per IP). Wait and retry. |
| Tool `submit_enquiry` returns "Server is not configured yet." | `SUPABASE_URL` / `SUPABASE_SERVICE_KEY` are missing on the Vercel deployment. |
| ChatGPT can't add the connector | Connector creation may require a paid plan, Developer mode, or an HTTPS URL. Try MCP Inspector first to confirm the server side works. |
| Enquiry doesn't show in `/admin` | Check Vercel function logs for `/api/mcp`, and confirm `/admin` points at the same Supabase project. |
| `404` on `/api/mcp` | The deployment is older than this code, or the domain still points to the existing site. Deploy the new Vercel project first and use its `.vercel.app` URL. |

## Local testing

```bash
npm run test:mcp     # stdio server via MCP SDK client
npm run test:http    # /api/mcp + /api/quote + /admin against the production build
```

## Public endpoint readiness

What is already in place:

- Stateless Streamable HTTP endpoint at `/api/mcp` (POST only; GET/DELETE return a JSON-RPC 405, OPTIONS handles CORS).
- CORS allowed for connector clients, with a 60 requests/minute per-IP rate limit.
- No secrets are exposed through tools; the service role key stays server-side.
- Seven tools covering service discovery, recommendations, pricing guidance, FAQs, contact details and enquiry submission.
- MCP server instructions tell the assistant to confirm details with the customer before submitting an enquiry.

What still requires the account owner:

1. A public Production deployment on `www.wedobulkprinting.in` (Vercel Deployment Protection currently blocks public access to Preview URLs).
2. Production environment variables (Supabase URL/key; notification email if wanted).
3. Registering the connector in ChatGPT (developer mode) and optionally submitting it to the app directory, which needs OpenAI account access and a reviewed listing.

