/**
 * Optional LLM layer for the catalogue assistant.
 *
 * Works with any OpenAI-compatible chat-completions endpoint, configured only
 * through environment variables:
 *   ASSISTANT_BASE_URL  e.g. https://api.openai.com/v1
 *   ASSISTANT_API_KEY   provider key (Secret)
 *   ASSISTANT_MODEL     e.g. gpt-4.1-mini
 *
 * When unconfigured - or on any timeout/error - it returns null and the
 * deterministic rule-based assistant answers instead. No paid service is
 * required for the website to work.
 */

import { categories, products } from "@/lib/products";
import { SITE, STATEMENTS } from "@/lib/config";

export function llmConfigured(): boolean {
  return Boolean(process.env.ASSISTANT_API_KEY && process.env.ASSISTANT_BASE_URL && process.env.ASSISTANT_MODEL);
}

function systemPrompt(): string {
  const services = products.map((p) => `- ${p.name}: ${p.short}`).join("\n");
  return [
    `You are the printing assistant for ${SITE.name}, a printing and packaging business in Hyderabad serving ${SITE.serviceArea}.`,
    "Answer briefly and helpfully in plain language.",
    "Never invent prices, minimum order quantities, timelines or services.",
    `Pricing: ${STATEMENTS.pricing}`,
    `Minimum order quantity: ${STATEMENTS.moq}`,
    `Timelines: ${STATEMENTS.turnaround}`,
    "For an exact price, direct the customer to request a quotation at /request-a-quote.",
    `Contact: ${SITE.phoneDisplay} (phone/WhatsApp), ${SITE.email}. Hours: ${SITE.hours}.`,
    `Categories: ${categories.map((c) => c.name).join(", ")}.`,
    "Confirmed services:",
    services,
    "If asked about something outside this catalogue, say it is not confirmed and offer the quotation form.",
  ].join("\n");
}

export async function llmAnswer(message: string): Promise<string | null> {
  if (!llmConfigured()) return null;
  const base = String(process.env.ASSISTANT_BASE_URL).replace(/\/+$/, "");
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.ASSISTANT_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.ASSISTANT_MODEL,
        temperature: 0.2,
        max_tokens: 400,
        messages: [
          { role: "system", content: systemPrompt() },
          { role: "user", content: message },
        ],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
    const content = json.choices?.[0]?.message?.content;
    return typeof content === "string" && content.trim() ? content.trim() : null;
  } catch {
    return null;
  }
}
