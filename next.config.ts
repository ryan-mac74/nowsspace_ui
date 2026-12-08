import type { NextConfig } from "next";
import { hosts } from "./app/core/config";

const nextConfig: NextConfig = {
  allowedDevOrigins: Array.from(
    new Set([...hosts, "*.trycloudflare.com"])
  ),

  async headers() {
    return [
      {
        // Never cache the service worker script, so new versions are picked up
        source: "/custom-sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
