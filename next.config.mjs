import { fileURLToPath } from "node:url";

/** @type {import("next").NextConfig} */
const root = fileURLToPath(new URL(".", import.meta.url));

const nextConfig = {
  outputFileTracingRoot: root,
  async headers() {
    return [{
      source: "/:workerFile(sw.js|pwa-precache.js)",
      headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
    }];
  },
  turbopack: {
    root,
  },
};

export default nextConfig;
