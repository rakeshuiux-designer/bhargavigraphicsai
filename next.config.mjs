/** @type {import('next').NextConfig} */
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

// Content-Security-Policy: self-hosted assets by default. Next.js injects inline
// bootstrap scripts and JSON-LD, so inline scripts/styles are allowed; analytics
// hosts are permitted so optional GA4 wiring keeps working. No third-party
// scripts or frames are allowed beyond Google Tag Manager/Analytics.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.google-analytics.com https://*.google-analytics.com",
  "font-src 'self' data:",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "frame-src 'self' https://www.googletagmanager.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
];

const nextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: projectRoot,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      { source: "/package-printing", destination: "/packaging-cardboard-bulk-printing", permanent: true },
      { source: "/cardboard-box-printing", destination: "/packaging-cardboard-bulk-printing", permanent: true },
      { source: "/pharmaceutical-carton-printing", destination: "/packaging-cardboard-bulk-printing", permanent: true },
      { source: "/single-colour-printing", destination: "/screen-printing", permanent: true },
      { source: "/multi-colour-printing", destination: "/brochure-printing", permanent: true },
    ];
  },
};

export default nextConfig;
