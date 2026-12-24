import type { NextConfig } from "next";

// On Vercel the address is known by itself, so nothing has to be filled in.
const site = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const config: NextConfig = {
  env: { NEXT_PUBLIC_SITE_URL: site },
  // Read when a server process starts, see src/db/index.ts.
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*", "./node_modules/better-sqlite3/prebuilds/linux-x64.node"] },
  serverExternalPackages: ["better-sqlite3"],
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"] },
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Pages may only talk to this site, so a fitting-room photo cannot be sent anywhere else.
          { key: "Content-Security-Policy", value: "connect-src 'self' blob: data:; frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
          // Camera is used by the fitting-room mirror, on this origin only.
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};
export default config;
