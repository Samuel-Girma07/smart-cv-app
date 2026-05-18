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
    "preview-chat-223a648d-fcf8-47ba-a507-e60d3e9a4055.space-z.ai",
    "127.0.0.1",
    "localhost",
  ],
};

export default nextConfig;
