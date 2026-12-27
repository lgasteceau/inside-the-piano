import { build } from "vite";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const out = new URL("../../build/clavier88/", import.meta.url);
const root = fileURLToPath(new URL("../jouer-studio/", import.meta.url));
import manifest from "./prises.json" with { type: "json" };
import { createHash } from "node:crypto";
for (const root of manifest.roots)
  for (const kind of ["flac", "m4a"]) {
    const js = await readFile(
      new URL(`notes/${root.midi}-${kind}.js`, out),
      "utf8",
    );
    const b64 = js.match(
      /^document\.currentScript\.packet="([A-Za-z0-9+/=]+)";$/,
    )?.[1];
    if (
      !b64 ||
      createHash("sha256").update(Buffer.from(b64, "base64")).digest("hex") !==
        root[kind].sha256
    )
      throw Error(root.path);
  }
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
      name: "clavier88",
      enforce: "pre",
      transform(source, id) {
        if (id !== `${root}app.ts`) return;
        let code = patch(
          source,
          "const piano = new Piano([0, 12, 24].includes(requested) ? requested : 0);",
          "const piano = new LocalPiano(params,refresh);",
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
        return `import {LocalPiano} from "../clavier88/local";\n${code}`;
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
  `<script type="module">${js.replaceAll("</script", "<\\/script")}</script>`,
);
await mkdir(out, { recursive: true, mode: 0o700 });
await writeFile(new URL("jouer.html", out), html, { mode: 0o600 });
