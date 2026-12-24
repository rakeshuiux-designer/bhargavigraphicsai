/**
 * Bhargavi Graphics MCP server (in-process, transport-agnostic).
 *
 * This module defines the same tools/resources as the standalone server in
 * `mcp-server/src/server.ts`, but reuses the website's own catalog and enquiry
 * pipeline. It is mounted at `app/api/mcp/route.ts`, so AI clients (ChatGPT
 * connectors, MCP Inspector, etc.) can reach it on the same Vercel deployment.
 *
 * A fresh McpServer is created per request: the HTTP transport is stateless,
 * so no session state is shared between serverless invocations.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  products,
  findProduct,
  recommendServices,
  faqs,
  categories,
  categoryName,
  serviceMoq,
  serviceTurnaround,
  serviceFaqs,
} from "@/lib/products";
import { SITE, STATEMENTS, PRODUCTION_PARTNER_NOTE, waLink } from "@/lib/config";
import { processEnquiry } from "@/lib/enquiry";

const ListServicesInput = z.object({});
const GetServiceDetailsInput = z.object({
  slug: z.string().min(1).describe("Service slug, e.g. packaging-cardboard-bulk-printing"),
});
const GetContactInfoInput = z.object({});
const GetPricingGuideInput = z.object({});
const GetFaqsInput = z.object({});
const GetRecommendationsInput = z.object({
  useCase: z.string().min(2).describe("What the customer needs printed, e.g. 'cardboard boxes for skincare products'"),
});

const SubmitEnquiryInput = z.object({
  name: z.string().min(1).max(120).describe("Full name of the enquirer"),
  mobile: z.string().min(6).max(20).describe("Indian mobile number (10 digits; +91 accepted)"),
  email: z.string().email().max(200).describe("Email address"),
  products: z.array(z.string().min(1).max(200)).min(1).max(20).describe("Product names, or 'Other (details in notes)'"),
  quantity: z.string().min(1).max(100).describe("Required quantity, e.g. '1000 pieces'"),
  location: z.string().min(1).max(200).describe("Delivery city / area"),
  size: z.string().max(200).optional().describe("Product size / dimensions"),
  material: z.string().max(200).optional().describe("Paper / material type"),
  colour: z.string().max(200).optional().describe("Colour requirements"),
  finishing: z.string().max(200).optional().describe("Finishing requirements"),
  whatsapp: z.string().max(20).optional().describe("WhatsApp number if different from mobile"),
  company: z.string().max(200).optional().describe("Company / business name"),
  notes: z.string().max(2000).optional().describe("Additional instructions"),
  utmSource: z.string().max(200).optional().describe("UTM source (attribution)"),
  utmMedium: z.string().max(200).optional().describe("UTM medium (attribution)"),
  utmCampaign: z.string().max(200).optional().describe("UTM campaign (attribution)"),
  utmTerm: z.string().max(200).optional().describe("UTM term (attribution)"),
  utmContent: z.string().max(200).optional().describe("UTM content (attribution)"),
  referrer: z.string().max(500).optional().describe("Referrer URL (attribution)"),
  channel: z.string().max(32).optional().describe("Discovery channel: mcp, chatgpt, website, whatsapp, google, direct"),
});

type SubmitEnquiryInputType = z.infer<typeof SubmitEnquiryInput>;

function serviceSummary(slug: string) {
  const p = findProduct(slug);
  if (!p) return null;
  return {
    slug: p.slug,
    name: p.name,
    category: p.category,
    categoryName: categoryName(p.category),
    short: p.short,
    bestFor: p.bestFor,
    moq: serviceMoq(p),
    turnaround: serviceTurnaround(p),
    url: `${SITE.url}/${p.slug}`,
  };
}

/** Register every tool and resource on the given server instance. */
export function registerBhargaviTools(server: McpServer): McpServer {
  // -------------------------------------------------------------------------
  // Tools
  // -------------------------------------------------------------------------

  server.registerTool(
    "list_services",
    {
      title: "List Services",
      description:
        "List all 18 printing and packaging services offered by Bhargavi Graphics, grouped into six categories. MOQ, pricing and timelines are confirmed per quotation.",
      inputSchema: ListServicesInput.shape,
    },
    async () => {
      const list = products.map((p) => serviceSummary(p.slug)).filter(Boolean);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                business: SITE.name,
                location: SITE.address,
                serviceArea: SITE.serviceArea,
                categories: categories.map((c) => ({
                  slug: c.slug,
                  name: c.name,
                  short: c.short,
                  url: `${SITE.url}/services/${c.slug}`,
                })),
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

  server.registerTool(
    "get_service_details",
    {
      title: "Get Service Details",
      description:
        "Get detailed information about one printing service by its slug, including category, uses, approved MOQ/timeline guidance, page URL and a WhatsApp link.",
      inputSchema: GetServiceDetailsInput.shape,
    },
    async ({ slug }) => {
      const p = findProduct(slug);
      if (!p) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Service not found: ${slug}. Call list_services to see valid slugs.`,
            },
          ],
          isError: true,
        };
      }
      return {
        content: [
          {
            type: "text" as const,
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
                whatsapp: waLink(p.name),
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.registerTool(
    "get_contact_info",
    {
      title: "Get Contact Info",
      description:
        "Get Bhargavi Graphics business contact details: phone, WhatsApp, email, address, service area, working hours and website.",
      inputSchema: GetContactInfoInput.shape,
    },
    async () => {
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                name: SITE.name,
                contact: SITE.contactName,
                phone: SITE.phone,
                phoneDisplay: SITE.phoneDisplay,
                whatsapp: waLink(),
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

  server.registerTool(
    "get_pricing_guide",
    {
      title: "Get Pricing Guide",
      description:
        "Get approved MOQ, timeline, pricing factors, payment terms, service area and design support guidance. Does not return fixed prices because every job is quoted on specification.",
      inputSchema: GetPricingGuideInput.shape,
    },
    async () => {
      return {
        content: [
          {
            type: "text" as const,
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
                note: "Quotations are prepared for each requirement. Submit an enquiry or message on WhatsApp for a custom quote.",
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.registerTool(
    "get_faqs",
    {
      title: "Get FAQs",
      description: "Get frequently asked questions about ordering, MOQ, design support, turnaround and delivery.",
      inputSchema: GetFaqsInput.shape,
    },
    async () => {
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              { faqs: faqs.map(([question, answer]) => ({ question, answer })) },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  server.registerTool(
    "get_service_recommendations",
    {
      title: "Get Service Recommendations",
      description:
        "Recommend Bhargavi Graphics services based on a customer's use case or requirement description.",
      inputSchema: GetRecommendationsInput.shape,
    },
    async ({ useCase }) => {
      const recommended = recommendServices(useCase)
        .map((p) => serviceSummary(p.slug))
        .filter(Boolean);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                useCase,
                recommendedServices: recommended,
                count: recommended.length,
                productionNote: PRODUCTION_PARTNER_NOTE,
                nextStep:
                  recommended.length > 0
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

  server.registerTool(
    "submit_enquiry",
    {
      title: "Submit Enquiry",
      description:
        "Submit a printing quotation enquiry to Bhargavi Graphics on behalf of the customer. Only call after collecting name, mobile, email, product(s), quantity and delivery location, with the customer's permission.",
      inputSchema: SubmitEnquiryInput.shape,
    },
    async (input: SubmitEnquiryInputType) => {
      const fd = new FormData();
      fd.append("name", input.name);
      fd.append("mobile", input.mobile);
      fd.append("email", input.email);
      for (const product of input.products) fd.append("products", product);
      fd.append("quantity", input.quantity);
      fd.append("location", input.location);
      if (input.size) fd.append("size", input.size);
      if (input.material) fd.append("material", input.material);
      if (input.colour) fd.append("colour", input.colour);
      if (input.finishing) fd.append("finishing", input.finishing);
      if (input.whatsapp) fd.append("whatsapp", input.whatsapp);
      if (input.company) fd.append("company", input.company);
      if (input.notes) fd.append("notes", input.notes);
      if (input.utmSource) fd.append("utm_source", input.utmSource);
      if (input.utmMedium) fd.append("utm_medium", input.utmMedium);
      if (input.utmCampaign) fd.append("utm_campaign", input.utmCampaign);
      if (input.utmTerm) fd.append("utm_term", input.utmTerm);
      if (input.utmContent) fd.append("utm_content", input.utmContent);
      if (input.referrer) fd.append("referrer", input.referrer);
      fd.append("channel", input.channel || "mcp");
      // Honeypot must stay empty for genuine submissions.
      fd.append("website", "");

      const result = await processEnquiry(fd);
      if (!result.ok) {
        return {
          content: [{ type: "text" as const, text: `Enquiry submission failed: ${result.error}` }],
          isError: true,
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                status: "received",
                leadQuality: result.lead_quality,
                message:
                  "The quotation request has been submitted to Bhargavi Graphics. The team will review the requirements and contact the customer during business hours.",
                nextSteps: `For a faster response, message on WhatsApp or call ${SITE.phoneDisplay}.`,
                whatsapp: waLink(),
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // -------------------------------------------------------------------------
  // Resources
  // -------------------------------------------------------------------------

  server.registerResource(
    "services-catalog",
    "services://catalog",
    {
      title: "Bhargavi Graphics services catalog",
      description: "Complete catalog of printing and packaging services, with MOQ and turnaround.",
      mimeType: "application/json",
    },
    async () => ({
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
    }),
  );

  server.registerResource(
    "contact-info",
    "contact://info",
    {
      title: "Bhargavi Graphics contact details",
      description: "Phone, WhatsApp, email, address, service area and working hours.",
      mimeType: "application/json",
    },
    async () => ({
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
              whatsapp: waLink(),
              email: SITE.email,
              address: SITE.address,
              serviceArea: SITE.serviceArea,
              areaServed: SITE.areaServed,
              hours: SITE.hours,
              website: SITE.url,
              productionNote: PRODUCTION_PARTNER_NOTE,
            },
            null,
            2,
          ),
        },
      ],
    }),
  );

  server.registerResource(
    "pricing-guide",
    "pricing://guide",
    {
      title: "Bhargavi Graphics pricing guide",
      description: "MOQ, turnaround, payment methods, delivery area and design support.",
      mimeType: "application/json",
    },
    async () => ({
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
              productionNote: PRODUCTION_PARTNER_NOTE,
            },
            null,
            2,
          ),
        },
      ],
    }),
  );

  return server;
}

/** Create a fresh, fully-registered MCP server. */
export function createMcpServer(): McpServer {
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
  return registerBhargaviTools(server);
}
