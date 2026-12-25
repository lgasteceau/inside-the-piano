import { build } from "vite";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
await build({
  root,
  configFile: false,
  publicDir: false,
  build: { outDir: "../../build/reprise", emptyOutDir: false },
});
