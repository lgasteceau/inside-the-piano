import { fileURLToPath } from "node:url";

/** @type {import("next").NextConfig} */
const root = fileURLToPath(new URL(".", import.meta.url));

const nextConfig = {
  outputFileTracingRoot: root,
  turbopack: {
    root,
  },
};

export default nextConfig;
