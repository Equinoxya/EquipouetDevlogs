import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The sign-in page used to be for beta testers only. Links in old emails still work.
  async redirects() {
    return [
      { source: "/beta/login", destination: "/login", permanent: true },
      { source: "/beta/login/confirm", destination: "/login/confirm", permanent: true },
      // The admin used to have its own sign-in page.
      { source: "/equipouet/login", destination: "/login", permanent: true },
    ];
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
