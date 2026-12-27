import { build } from "vite";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
const a = fileURLToPath(new URL("../jouer/", import.meta.url));
const out = new URL("../../build/jouer-d/", import.meta.url);
// Reuse the complete controller and clock from the approved witness, in memory.
// Its two adapters are scoped to this build. No change to the A/B entry or files.
const adapter = {
  name: "jouer-d",
  enforce: "pre",
  resolveId(source, importer) {
    if (importer === `${a}app.ts` && source === "./render")
      return `${root}scene.ts`;
  },
  transform(source, id) {
    if (id !== `${a}app.ts`) return;
    return `${source}\nimport {connect} from "../jouer-d/scene";connect({piano,play,release,wake});`;
  },
};
const bundle = await build({
  root,
  configFile: false,
  plugins: [adapter],
  envDir: false,
  publicDir: false,
  build: {
    write: false,
    assetsInlineLimit: 1000000,
    rolldownOptions: { input: `${a}app.ts` },
  },
});
const js = bundle.output.find((x) => x.type === "chunk").code;
const css = bundle.output.find((x) => x.fileName.endsWith(".css")).source;
const html = await readFile(`${a}index.html`, "utf8");
await mkdir(out, { recursive: true });
for (const view of ["c", "d", "e"])
  await writeFile(
    new URL(`${view}-3d.html`, out),
    html
      .replace("</head>", () => `<style>${css}</style></head>`)
      .replace(
        /<script.*<\/script>/,
        () =>
          `<script type="module">${js.replaceAll("</script", "<\\/script")}</script>`,
      ),
  );
