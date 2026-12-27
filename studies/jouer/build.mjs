import { build } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
const out = new URL("../../build/jouer/", import.meta.url);
const bundle = await build({
  root,
  configFile: false,
  envDir: false,
  publicDir: false,
  build: {
    write: false,
    assetsInlineLimit: 1000000,
    rolldownOptions: { input: `${root}app.ts` },
  },
});
const js = bundle.output.find((x) => x.type === "chunk").code;
const css = bundle.output.find((x) => x.fileName.endsWith(".css")).source;
const html = await readFile(`${root}index.html`, "utf8");
await mkdir(out, { recursive: true });
for (const view of ["svg", "3d"])
  await writeFile(
    new URL(`${view}.html`, out),
    html
      .replace("</head>", () => `<style>${css}</style></head>`)
      .replace(
        /<script.*<\/script>/,
        () =>
          '<script type="module">' +
          js.replaceAll("</script", "<\\/script") +
          "</script>",
      ),
  );
