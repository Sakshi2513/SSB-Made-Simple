import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The free files moved into Study Material; old links keep working.
  async redirects() {
    return [
      { source: "/downloads", destination: "/study-material#free", permanent: true },
      // Dashboard and Library are now tabs of My Profile.
      { source: "/dashboard", destination: "/profile", permanent: false },
      { source: "/library", destination: "/profile/library", permanent: false },
    ];
  },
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
