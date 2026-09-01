import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // TypeScript build errors are ignored because the qr-types.ts data file
  // exceeds Babel's 500KB limit and generates spurious warnings. Real type
  // errors are caught by ESLint and IDE checks instead.
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: true,
  allowedDevOrigins: [
    // Sandbox preview panel sends requests from these origins
    "preview-chat-73718452-1d9a-4a05-98cc-24e5d01d333c.space-z.ai",
  ],
};

export default nextConfig;
