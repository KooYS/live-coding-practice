import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sandpack 2.20 loses its bundler connection when effects run twice in dev.
  reactStrictMode: false,
  cacheComponents: true,
  partialPrefetching: true,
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
