import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  serverExternalPackages: [
    "@zilliz/milvus2-sdk-node",
    "pdfjs-dist",
    "mammoth",
    "assemblyai",
    "@aws-sdk/client-s3",
  ],
  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
