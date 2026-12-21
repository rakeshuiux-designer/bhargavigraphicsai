/** @type {import('next').NextConfig} */
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: projectRoot,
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
