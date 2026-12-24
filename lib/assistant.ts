/**
 * Catalogue assistant.
 *
 * Answers customer questions from the confirmed catalogue only (services,
 * approved MOQ/pricing/timeline statements, FAQs, contact details) and points
 * to the quotation form. It is deterministic: no prices or facts are invented.
 * An LLM can later be layered on top of the same tool surface (see /api/mcp).
 */

import { faqs, recommendServices } from "@/lib/products";
import { SITE, STATEMENTS } from "@/lib/config";

export type AssistantSuggestion = { name: string; slug: string; href: string };
export type AssistantAction = { label: string; href: string };
export type AssistantReply = {
  reply: string;
  suggestions: AssistantSuggestion[];
  action?: AssistantAction;
};

export const ASSISTANT_MAX = 500;

const QUOTE_ACTION: AssistantAction = { label: "Request a quotation", href: "/request-a-quote" };

function has(text: string, ...words: string[]) {
  return words.some((w) => text.includes(w));
}

function faqMatch(text: string): string | null {
  const words = text.split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  let best: { score: number; answer: string } | null = null;
  for (const [q, a] of faqs) {
    const qWords = q.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
    const score = qWords.filter((w) => words.includes(w)).length;
    if (score >= 2 && (!best || score > best.score)) best = { score, answer: a };
  }
  return best?.answer ?? null;
}

export function answer(message: string): AssistantReply {
  const text = message.toLowerCase().trim();
  const suggestions = recommendServices(message).map((p) => ({ name: p.name, slug: p.slug, href: `/${p.slug}` }));

  if (!text) {
    return {
      reply: "Tell me what you need printed - for example a product, quantity or use case - and I'll point you to the right service.",
      suggestions: [],
    };
  }

  if (has(text, "hi", "hello", "hey") && text.length < 25) {
    return {
      reply: `Hello! I'm the ${SITE.name} printing assistant. I can help with services, MOQ, pricing guidance, timelines and delivery - or you can request a quotation.`,
      suggestions: [],
      action: QUOTE_ACTION,
    };
  }

  if (has(text, "price", "pricing", "cost", "rate", "quote", "quotation", "estimate")) {
    return { reply: STATEMENTS.pricing, suggestions, action: QUOTE_ACTION };
  }

  if (has(text, "minimum", "moq", "order quantity")) {
    return { reply: STATEMENTS.moq, suggestions, action: QUOTE_ACTION };
  }

  if (has(text, "time", "timeline", "turnaround", "how long", "days", "when will")) {
    return { reply: STATEMENTS.turnaround, suggestions, action: QUOTE_ACTION };
  }

  if (has(text, "deliver", "delivery", "ship", "where", "location", "andhra", "telangana", "hyderabad")) {
    return {
      reply: `We serve customers across ${SITE.serviceArea}, based in Hyderabad. Delivery is by RTC Cargo, with transport charges paid by the customer. Production and delivery timelines are confirmed in the quotation.`,
      suggestions: [],
      action: QUOTE_ACTION,
    };
  }

  if (has(text, "contact", "phone", "call", "whatsapp", "email", "reach")) {
    return {
      reply: `You can reach us on ${SITE.phoneDisplay} (phone/WhatsApp) or ${SITE.email}. Our hours are ${SITE.hours}.`,
      suggestions: [],
      action: { label: "Open the quotation form", href: "/request-a-quote" },
    };
  }

  if (has(text, "design", "artwork", "file", "pdf", "cdr", "ai file", "upload")) {
    return {
      reply:
        "We accept PDF, JPG, PNG, AI and CDR files up to 4 MB through the quotation form. Share your own print-ready artwork, or ask for design assistance. If your files are larger, contact us and we'll tell you how to share them.",
      suggestions,
      action: QUOTE_ACTION,
    };
  }

  if (suggestions.length > 0) {
    const names = suggestions.slice(0, 3).map((s) => s.name).join(", ");
    return {
      reply: `Based on your requirement, these services may fit: ${names}. Open one to see details, or request a quotation with your specifications.`,
      suggestions: suggestions.slice(0, 3),
      action: QUOTE_ACTION,
    };
  }

  const faq = faqMatch(text);
  if (faq) return { reply: faq, suggestions: [], action: QUOTE_ACTION };

  return {
    reply:
      "I can help with our printing services, minimum order quantity, pricing guidance, timelines, delivery, design files and quotation requests. Tell me what you need printed, or browse all services.",
    suggestions: [],
    action: { label: "Browse services", href: "/services" },
  };
}
