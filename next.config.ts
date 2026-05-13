import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  turbopack: {},
  serverExternalPackages: ["@myriaddreamin/typst-ts-web-compiler"],
};

export default nextConfig;
