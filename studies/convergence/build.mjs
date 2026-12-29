import { build } from "vite";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const out = new URL("../../build/convergence/", import.meta.url);
const root = fileURLToPath(new URL("../jouer-studio/", import.meta.url));
const { entries, verified } = await import(
  new URL("sources/2101/studies/acoustique/files.mjs", out).href
);
const clips = {};
for (const entry of entries) {
  if (entry.kind === "mp3") continue;
  clips[entry.id] = verified(entry).toString("base64");
}
if (Object.keys(clips).length !== 8) throw Error("Lot incomplet");
function patch(source, before, after) {
  if (source.split(before).length !== 2) throw Error(before);
  return source.replace(before, () => after);
}
// Adapt the frozen studio entry point only in the bundler's memory.
const bundle = await build({
  root,
  configFile: false,
  envDir: false,
  publicDir: false,
  plugins: [
    {
      name: "convergence",
      enforce: "pre",
      transform(source, id) {
        if (id !== `${root}app.ts`) return;
        let code = patch(
          source,
          "const piano = new Piano([0, 12, 24].includes(requested) ? requested : 0);",
          "const piano = new LocalPiano(params);",
        );
        code = patch(
          code,
          "const done = now();",
          "const done = now(); piano.observe(poses,done);",
        );
        code = patch(
          code,
          "frame = requestAnimationFrame(paint);",
          "frame = piano.frame(paint);",
        );
        code = patch(
          code,
          'select("3d");\nnew ResizeObserver',
          'piano.bind(stop, play, release, n=>windowAt(Math.floor(key(n).x-count/2),n));\nselect("3d");\nnew ResizeObserver',
        );
        return `import {LocalPiano} from "../convergence/local";\n${code}`;
      },
    },
  ],
  build: {
    write: false,
    assetsInlineLimit: 1000000,
    rolldownOptions: { input: `${root}app.ts` },
  },
});
const js = bundle.output.find((x) => x.type === "chunk").code;
const css = bundle.output.find((x) => x.fileName?.endsWith(".css")).source;
let html = await readFile(`${root}index.html`, "utf8");
html = patch(
  html,
  '<span class="quiet">Sans son</span>',
  '<span class="quiet">Yamaha C5 · v8</span>',
);
html = patch(
  html,
  "</header>",
  `</header>${await readFile(new URL("panel.html", import.meta.url), "utf8")}`,
);
html = patch(html, "</head>", `<style>${css}</style></head>`);
html = patch(
  html,
  '<script type="module" src="./app.ts"></script>',
  `<script type="application/json" id="clips">${JSON.stringify(clips)}</script><script type="module">${js.replaceAll("</script", "<\\/script")}</script>`,
);
await mkdir(out, { recursive: true, mode: 0o700 });
await writeFile(new URL("jouer.html", out), html, { mode: 0o600 });
