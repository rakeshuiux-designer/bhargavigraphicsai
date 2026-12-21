/**
 * Constant-time Basic Auth helpers for the admin area.
 * Edge-runtime compatible (used by middleware.ts, the admin page and API routes).
 */

export function safeEqual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  let diff = ea.length ^ eb.length;
  const len = Math.max(ea.length, eb.length);
  for (let i = 0; i < len; i += 1) {
    diff |= (ea[i] ?? 0) ^ (eb[i] ?? 0);
  }
  return diff === 0;
}

/** Validate a raw `Authorization` header value against ADMIN_USER / ADMIN_PASSWORD. */
export function isAuthorizedHeader(header: string | null): boolean {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const username = process.env.ADMIN_USER || "admin";
  if (!header || !header.startsWith("Basic ")) return false;
  try {
    const decoded = atob(header.slice(6).trim());
    const separator = decoded.indexOf(":");
    if (separator < 0) return false;
    const user = decoded.slice(0, separator);
    const pass = decoded.slice(separator + 1);
    return safeEqual(user, username) && safeEqual(pass, password);
  } catch {
    return false;
  }
}

export function isAuthorizedAdmin(req: Request): boolean {
  return isAuthorizedHeader(req.headers.get("authorization"));
}
