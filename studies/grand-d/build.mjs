import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));
// C is imported verbatim from the frozen study. There is no dependency
// on a running service, a vendor image or a writable production directory.
await build({
  configFile: false,
  root,
  publicDir: false,
  build: {
    outDir: resolve(
      process.env.GRAND_DIST || resolve(root, "../../build/grand-d"),
    ),
    emptyOutDir: false,
    assetsInlineLimit: 0,
  },
});
