import { fileURLToPath } from "node:url";
process.env.PIANO_DIST = fileURLToPath(
  new URL("../../build/registers", import.meta.url),
);
process.argv[2] ??= "5690";
await import("../piano-v2/serve.mjs");
