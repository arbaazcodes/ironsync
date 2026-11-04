import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep the local preview's chunks separate from production compilation.
  distDir: process.env.NODE_ENV === "development" ? (process.env.IRONSYNC_DEV_DIST_DIR || ".next-dev") : ".next",
  devIndicators: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;

