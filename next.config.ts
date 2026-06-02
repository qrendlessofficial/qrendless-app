import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  allowedDevOrigins: [
    "preview-chat-73718452-1d9a-4a05-98cc-24e5d01d333c.space-z.ai",
    ".space-z.ai",
  ],
};

export default nextConfig;
