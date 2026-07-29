import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Parent ~/package-lock.json otherwise makes Turbopack pick the wrong root.
  turbopack: {
    root: path.join(__dirname),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "hkjevuxrxjhaafwyudsp.supabase.co",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/knowledge",
        destination: "/library",
        permanent: true,
      },
      {
        source: "/knowledge/:id",
        destination: "/library/:id",
        permanent: true,
      },
      {
        source: "/lists",
        destination: "/library",
        permanent: true,
      },
      {
        source: "/lists/:id",
        destination: "/library/:id",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: "https://us-assets.i.posthog.com/static/:path*",
      },
      {
        source: "/ingest/array/:path*",
        destination: "https://us-assets.i.posthog.com/array/:path*",
      },
      {
        source: "/ingest/:path*",
        destination: "https://us.i.posthog.com/:path*",
      },
    ];
  },
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
