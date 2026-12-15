import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Logo / menu photo uploads go through server actions (max 3 MB each).
    serverActions: { bodySizeLimit: "4mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
