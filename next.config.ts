import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  turbopack: {},
  serverExternalPackages: [
    "@myriaddreamin/typst-ts-web-compiler",
    "z-ai-web-dev-sdk",
  ],
  allowedDevOrigins: [
    ".space-z.ai",
  ],
};

export default nextConfig;
