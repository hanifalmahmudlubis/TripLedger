import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        // Link undangan adalah rahasia; jangan sampai terkirim ke situs lain sebagai referrer.
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    },
  ],
};

export default config;
