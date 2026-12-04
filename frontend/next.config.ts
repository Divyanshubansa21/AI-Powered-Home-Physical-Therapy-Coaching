import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const backend = "http://127.0.0.1:8000";
    return [
      { source: "/api/live-metrics", destination: backend + "/live-metrics" },
      { source: "/api/sessions", destination: backend + "/sessions/" },
      { source: "/api/workout/:exercise", destination: backend + "/workout/:exercise" },
    ];
  },
};

export default nextConfig;
