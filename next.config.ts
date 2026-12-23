import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      // The listening room may be embedded on any website.
      { source: "/", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors *" }] },
      // The admin page may never be embedded.
      {
        source: "/admin",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Robots-Tag", value: "noindex" },
        ],
      },
    ];
  },
};

export default config;
