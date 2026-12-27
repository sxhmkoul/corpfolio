import type { NextConfig } from "next";
import { contentSecurityPolicy } from "./src/lib/security-policy";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // Only our own editor preview may frame pages.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy({
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
    }),
  },
];

/** Private links carry a secret token in the URL: never send it on, never index it, never cache it. */
const privateLinkHeaders = [
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "Cache-Control", value: "private, no-store" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Image uploads are up to 5 MB and PDF imports up to 4 MB; the default 1 MB would refuse most.
    serverActions: { bodySizeLimit: "6mb" },
  },
  // react-pdf uses Node-only modules and lightningcss a native binary; load both at runtime instead of bundling them.
  serverExternalPackages: ["@react-pdf/renderer", "lightningcss"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/:username/s/:token", headers: privateLinkHeaders },
      { source: "/:username/s/:token/:file*", headers: privateLinkHeaders },
      // The sculptures: up to eight on a page, and a changed one gets a new name.
      { source: "/art/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
      { source: "/app/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
    ];
  },
};

export default nextConfig;
