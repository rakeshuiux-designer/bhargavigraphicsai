/**
 * Bhargavi Graphics MCP Server - Server definition (transport-agnostic).
 *
 * Exports the configured McpServer instance. Transport entry points
 * (stdio.ts, http.ts) import this and attach their transport.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  products,
  SITE,
  STATEMENTS,
  categories,
  categoryName,
  findProduct,
  recommendServices,
  serviceMoq,
  serviceTurnaround,
  serviceFaqs,
  PRODUCTION_PARTNER_NOTE,
} from "./services.js";

// ---------------------------------------------------------------------------
// Tool input schemas
// ---------------------------------------------------------------------------

const ListServicesInput = z.object({});
const GetServiceDetailsInput = z.object({
  slug: z.string().describe("Service slug (e.g. packaging-cardboard-bulk-printing)"),
});
const GetContactInfoInput = z.object({});
const GetPricingGuideInput = z.object({});
const GetRecommendationsInput = z.object({
  useCase: z.string().describe("Describe what you need printed (e.g. 'cardboard boxes for products', 'T-shirts for event')"),
});
type SubmitEnquiryInputType = z.infer<typeof SubmitEnquiryInput>;
const SubmitEnquiryInput = z.object({
  name: z.string().describe("Full name of the enquirer"),
  mobile: z.string().describe("10-digit Indian mobile number"),
  email: z.string().email().describe("Email address"),
  products: z.array(z.string()).describe("Product names or 'Other (details in notes)'"),
  quantity: z.string().describe("Required quantity, e.g. '1000 pieces'"),
  size: z.string().optional().describe("Product size / dimensions"),
  material: z.string().optional().describe("Paper / material type"),
  colour: z.string().optional().describe("Colour requirements"),
  finishing: z.string().optional().describe("Finishing requirements"),
  location: z.string().describe("Delivery location (city / area)"),
  whatsapp: z.string().optional().describe("WhatsApp number if different from mobile"),
  company: z.string().optional().describe("Company / business name"),
  notes: z.string().optional().describe("Additional instructions"),
  utmSource: z.string().optional().describe("UTM source (attribution)"),
  utmMedium: z.string().optional().describe("UTM medium (attribution)"),
  utmCampaign: z.string().optional().describe("UTM campaign (attribution)"),
  utmTerm: z.string().optional().describe("UTM term (attribution)"),
  utmContent: z.string().optional().describe("UTM content (attribution)"),
  referrer: z.string().optional().describe("Referrer URL (attribution)"),
  channel: z.string().optional().describe("Discovery channel: mcp, website, whatsapp, google, direct"),
});

// ---------------------------------------------------------------------------
// Helper: forward enquiry to the Next.js /api/quote endpoint
// ---------------------------------------------------------------------------

async function forwardEnquiry(payload: SubmitEnquiryInputType): Promise<{ ok: boolean; error?: string }> {
  const siteUrl = process.env.SITE_URL || SITE.url;
  const apiUrl = `${siteUrl}/api/quote`;

  try {
    const fd = new FormData();
    fd.append("name", payload.name);
    fd.append("mobile", payload.mobile);
    fd.append("email", payload.email);
    fd.append("products", payload.products.join(", "));
    fd.append("quantity", payload.quantity);
    if (payload.size) fd.append("size", payload.size);
    if (payload.material) fd.append("material", payload.material);
    if (payload.colour) fd.append("colour", payload.colour);
    if (payload.finishing) fd.append("finishing", payload.finishing);
    fd.append("location", payload.location);
    if (payload.whatsapp) fd.append("whatsapp", payload.whatsapp);
    if (payload.company) fd.append("company", payload.company);
    if (payload.notes) fd.append("notes", payload.notes);
    // Attribution fields
    if (payload.utmSource) fd.append("utm_source", payload.utmSource);
    if (payload.utmMedium) fd.append("utm_medium", payload.utmMedium);
    if (payload.utmCampaign) fd.append("utm_campaign", payload.utmCampaign);
    if (payload.utmTerm) fd.append("utm_term", payload.utmTerm);
    if (payload.utmContent) fd.append("utm_content", payload.utmContent);
    if (payload.referrer) fd.append("referrer", payload.referrer);
    if (payload.channel) fd.append("channel", payload.channel);
    // Website honeypot must be empty
    fd.append("website", "");

    const res = await fetch(apiUrl, { method: "POST", body: fd });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      return { ok: false, error: json.error || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || "Failed to submit enquiry" };
  }
}

// ---------------------------------------------------------------------------
// Build the MCP server
// ---------------------------------------------------------------------------

/**
 * Build a fresh, fully-registered MCP server.
 * A factory (instead of a shared singleton) is required for stateless HTTP:
 * each request gets its own server + transport, so concurrent requests cannot
 * interfere with each other.
 */
export function createServer(): McpServer {
  const server = new McpServer(
    { name: "bhargavi-graphics", version: "1.2.0" },
    {
      instructions:
        "Bhargavi Graphics is a printing and packaging business in Hyderabad, India, serving Andhra Pradesh and Telangana. " +
        `${PRODUCTION_PARTNER_NOTE} ` +
        "Use list_services or get_service_recommendations to find suitable services, get_service_details for service information, " +
        "and get_pricing_guide for the approved MOQ, pricing and timeline guidance. " +
        "Minimum order quantity varies depending on the product and specifications. Production and delivery timelines are confirmed in the quotation. " +
        "Pricing depends on quantity, material, GSM, size, printing and finishing requirements. Never invent prices, MOQs or timelines. " +
        "When the customer wants a quote, collect name, mobile, email, product(s), quantity and delivery location, " +
        "confirm the details with them, then call submit_enquiry.",
    },
  );

// Tool: list_services
server.registerTool(
  "list_services",
  {
    title: "List Services",
    description: "List all 18 printing and packaging services offered by Bhargavi Graphics, grouped into six categories.",
    inputSchema: ListServicesInput.shape,
  },
  async () => {
    const list = products.map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      categoryName: categoryName(p.category),
      short: p.short,
      bestFor: p.bestFor,
      moq: serviceMoq(p),
      turnaround: serviceTurnaround(p),
      url: `${SITE.url}/${p.slug}`,
    }));
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              business: SITE.name,
              location: SITE.address,
              serviceArea: SITE.serviceArea,
              categories: categories.map((c) => ({ slug: c.slug, name: c.name, short: c.short, url: `${SITE.url}/services/${c.slug}` })),
              services: list,
              count: list.length,
              statements: STATEMENTS,
              productionNote: PRODUCTION_PARTNER_NOTE,
              note: `${PRODUCTION_PARTNER_NOTE} Minimum order quantity, pricing, production and delivery timelines vary by product and specification and are confirmed in the quotation. Never invent prices or timelines.`,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

// Tool: get_service_details
server.registerTool(
  "get_service_details",
  {
    title: "Get Service Details",
    description: "Get detailed information about a specific printing service by its slug.",
    inputSchema: GetServiceDetailsInput.shape,
  },
  async ({ slug }: { slug: string }) => {
    const p = findProduct(slug);
    if (!p) {
      return {
        content: [{ type: "text", text: `Service not found: ${slug}` }],
        isError: true,
      };
    }
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              ...p,
              categoryName: categoryName(p.category),
              categoryUrl: `${SITE.url}/services/${p.category}`,
              moq: serviceMoq(p),
              turnaround: serviceTurnaround(p),
              pricing: STATEMENTS.pricing,
              productionNote: PRODUCTION_PARTNER_NOTE,
              faqs: serviceFaqs(p).map(([question, answer]) => ({ question, answer })),
              url: `${SITE.url}/${p.slug}`,
              whatsapp: `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Hello ${SITE.name}, I am interested in ${p.name} printing services. Please share details, MOQ, pricing, and turnaround time.`)}`,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

// Tool: get_contact_info
server.registerTool(
  "get_contact_info",
  {
    title: "Get Contact Info",
    description: "Get Bhargavi Graphics business contact details (phone, WhatsApp, email, address, hours, area served).",
    inputSchema: GetContactInfoInput.shape,
  },
  async () => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              name: SITE.name,
              contact: SITE.contactName,
              phone: SITE.phone,
              phoneDisplay: SITE.phoneDisplay,
              whatsapp: `https://wa.me/${SITE.whatsapp}`,
              email: SITE.email,
              address: SITE.address,
              serviceArea: SITE.serviceArea,
              areaServed: SITE.areaServed,
              hours: SITE.hours,
              website: SITE.url,
              mapLink: SITE.mapLink,
              portfolio: SITE.portfolio,
              productionNote: PRODUCTION_PARTNER_NOTE,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

// Tool: get_pricing_guide
server.registerTool(
  "get_pricing_guide",
  {
    title: "Get Pricing Guide",
    description: "Get approved MOQ, pricing factors, timeline, payment terms, service area and design support guidance for Bhargavi Graphics printing services.",
    inputSchema: GetPricingGuideInput.shape,
  },
  async () => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              minimumOrderQuantity: STATEMENTS.moq,
              productionAndDeliveryTimelines: STATEMENTS.turnaround,
              pricing: STATEMENTS.pricing,
              paymentMethods: ["Bank Transfer", "UPI"],
              designSupport: "Share your own artwork or request graphic design assistance",
              serviceArea: SITE.serviceArea,
              customSizes: "Custom sizes and specifications available",
              productionNote: PRODUCTION_PARTNER_NOTE,
              note: "Quotations are prepared for each requirement. Submit a quotation request or message on WhatsApp for a custom quote.",
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

// Tool: get_service_recommendations
server.registerTool(
  "get_service_recommendations",
  {
    title: "Get Service Recommendations",
    description: "Recommend Bhargavi Graphics printing services based on a customer's use case or requirement description.",
    inputSchema: GetRecommendationsInput.shape,
  },
  async ({ useCase }: { useCase: string }) => {
    const slugs = recommendServices(useCase);
    const results = slugs.map((s) => findProduct(s)).filter(Boolean);
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              useCase,
              recommendedServices: results.map((p) => ({
                slug: p!.slug,
                name: p!.name,
                category: p!.category,
                categoryName: categoryName(p!.category),
                short: p!.short,
                bestFor: p!.bestFor,
                moq: serviceMoq(p!),
                turnaround: serviceTurnaround(p!),
                url: `${SITE.url}/${p!.slug}`,
              })),
              count: results.length,
              productionNote: PRODUCTION_PARTNER_NOTE,
              nextStep:
                results.length > 0
                  ? "Ask the customer for quantity, size, material, finishing and delivery location, then call submit_enquiry."
                  : "No exact match was found for that description. Call list_services to review all 18 services, or use submit_enquiry with 'Other (details in notes)'.",
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

// Tool: submit_enquiry
server.registerTool(
  "submit_enquiry",
  {
    title: "Submit Enquiry",
    description: "Submit a printing quotation enquiry on behalf of a customer. Captures attribution data (UTM, channel, referrer) for tracking.",
    inputSchema: SubmitEnquiryInput.shape,
  },
  async (input: SubmitEnquiryInputType) => {
    const result = await forwardEnquiry(input);
    if (!result.ok) {
      return {
        content: [{ type: "text", text: `Enquiry submission failed: ${result.error}` }],
        isError: true,
      };
    }
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "received",
              message: "Your quotation request has been submitted to Bhargavi Graphics. The team will review your requirements and contact you shortly (usually within business hours).",
              nextSteps: "For a faster response, message us on WhatsApp or call +91 94412 30700.",
              whatsapp: `https://wa.me/${SITE.whatsapp}`,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

// ---------------------------------------------------------------------------
// Resources
// ---------------------------------------------------------------------------

server.registerResource(
  "services-catalog",
  "services://catalog",
  {
    description: "Complete catalog of Bhargavi Graphics printing and packaging services.",
    mimeType: "application/json",
  },
  async (_uri: URL) => {
    return {
      contents: [
        {
          uri: "services://catalog",
          mimeType: "application/json",
          text: JSON.stringify(
            products.map((p) => ({
              slug: p.slug,
              name: p.name,
              category: p.category,
              categoryName: categoryName(p.category),
              short: p.short,
              uses: p.uses,
              moq: serviceMoq(p),
              turnaround: serviceTurnaround(p),
              pricing: STATEMENTS.pricing,
              bestFor: p.bestFor,
              url: `${SITE.url}/${p.slug}`,
            })),
            null,
            2,
          ),
        },
      ],
    };
  },
);

server.registerResource(
  "contact-info",
  "contact://info",
  {
    description: "Bhargavi Graphics business contact details.",
    mimeType: "application/json",
  },
  async (_uri: URL) => {
    return {
      contents: [
        {
          uri: "contact://info",
          mimeType: "application/json",
          text: JSON.stringify(
            {
              name: SITE.name,
              contact: SITE.contactName,
              phone: SITE.phone,
              phoneDisplay: SITE.phoneDisplay,
              whatsapp: `https://wa.me/${SITE.whatsapp}`,
              email: SITE.email,
              address: SITE.address,
              serviceArea: SITE.serviceArea,
              areaServed: SITE.areaServed,
              hours: SITE.hours,
              website: SITE.url,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

server.registerResource(
  "pricing-guide",
  "pricing://guide",
  {
    description: "MOQ, turnaround, payment, and delivery information.",
    mimeType: "application/json",
  },
  async (_uri: URL) => {
    return {
      contents: [
        {
          uri: "pricing://guide",
          mimeType: "application/json",
          text: JSON.stringify(
            {
              minimumOrderQuantity: STATEMENTS.moq,
              productionAndDeliveryTimelines: STATEMENTS.turnaround,
              pricing: STATEMENTS.pricing,
              paymentMethods: ["Bank Transfer", "UPI"],
              serviceArea: SITE.serviceArea,
              designSupport: "Own artwork accepted; design assistance available",
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

  return server;
}

/** Shared singleton for the stdio entry point (one process = one stdio session). */
export const server = createServer();
