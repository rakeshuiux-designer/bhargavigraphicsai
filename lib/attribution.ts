/**
 * Shared attribution helpers used by server-rendered quote pages and the
 * client-side quote form. Keeps the recorded channel as the real discovery
 * source (e.g. google, chatgpt, instagram) instead of a generic "utm" label.
 */

export type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  referrer?: string;
  landing_page?: string;
  channel?: string;
};

export type SearchParams = Record<string, string | string[] | undefined>;

export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

function first(v: string | string[] | undefined): string | undefined {
  const value = (Array.isArray(v) ? v[0] : v)?.trim();
  return value || undefined;
}

/** Extract UTM parameters + landing page on the server. Channel/referrer are resolved on the client. */
export function attributionFromSearchParams(sp: SearchParams, landingPage: string): Attribution {
  return {
    utm_source: first(sp["utm_source"]),
    utm_medium: first(sp["utm_medium"]),
    utm_campaign: first(sp["utm_campaign"]),
    utm_term: first(sp["utm_term"]),
    utm_content: first(sp["utm_content"]),
    landing_page: landingPage,
  };
}

/** Lower-case, URL-safe channel label (max 32 chars). */
export function normaliseChannel(raw: string | undefined | null): string {
  const value = String(raw || "").toLowerCase().trim();
  if (!value) return "direct";
  return /^[a-z0-9_-]{1,32}$/.test(value) ? value : "direct";
}

/** Map a referrer URL to a concise discovery channel. */
export function referrerChannel(referrer: string, siteHost?: string): string {
  if (!referrer) return "";
  try {
    const host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
    if (siteHost && host === siteHost.toLowerCase().replace(/^www\./, "")) return "";
    if (/(^|\.)google\./.test(host)) return "google";
    if (/(^|\.)bing\.com$/.test(host)) return "bing";
    if (/(^|\.)chatgpt\.com$/.test(host) || /(^|\.)openai\.com$/.test(host)) return "chatgpt";
    if (/(^|\.)perplexity\.ai$/.test(host)) return "perplexity";
    if (/(^|\.)claude\.ai$/.test(host) || /(^|\.)anthropic\.com$/.test(host)) return "claude";
    if (/(^|\.)gemini\.google\.com$/.test(host)) return "gemini";
    return "referral";
  } catch {
    return "";
  }
}

/**
 * Resolve the real discovery channel:
 *   1. non-empty utm_source (e.g. "google", "chatgpt", "instagram")
 *   2. external referrer (google / chatgpt / bing / referral)
 *   3. direct
 */
export function channelFromAttribution(input: {
  utmSource?: string;
  referrer?: string;
  siteHost?: string;
}): string {
  const fromUtm = normaliseChannel(input.utmSource);
  if (input.utmSource && fromUtm !== "direct") return fromUtm;
  const fromRef = referrerChannel(input.referrer || "", input.siteHost);
  if (fromRef) return normaliseChannel(fromRef);
  return "direct";
}
