import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

// Bundle only the two reference scenes. The camera, controls and WebGL canvas
// are deliberately owned once by the study and survive every A/B/C switch.
const root = fileURLToPath(new URL(".", import.meta.url));
const anatomy = resolve(root, "../../src/components/anatomy");
const poc = join(
  process.env.PIANO_POC ||
    join(homedir(), "Projects/inside-the-piano-photo-poc"),
  "src/components/anatomy",
);
const sources = {
  "study:current": join(anatomy, "AnatomyCanvas.tsx"),
  "study:first": join(poc, "Studio.tsx"),
  "study:finish": join(poc, "finish.tsx"),
};
const modules = new Map(
  Object.entries(sources).map(([id, path]) => [
    join(anatomy, `${id.slice(6)}.virtual.tsx`),
    path,
  ]),
);
await build({
  configFile: false,
  root,
  publicDir: false,
  plugins: [
    {
      name: "reference-scenes",
      enforce: "pre",
      resolveId(id, importer) {
        if (id === "./finish" && modules.has(importer)) id = "study:finish";
        if (Object.hasOwn(sources, id))
          return join(anatomy, `${id.slice(6)}.virtual.tsx`);
      },
      load(id) {
        const path = modules.get(id);
        if (!path) return;
        const code = readFileSync(path, "utf8");
        if (path === sources["study:finish"]) return code;
        const start = code.indexOf("export function AnatomyCanvas(");
        const content = code
          .slice(start)
          .match(/<Canvas\s[^>]*>\s*([\s\S]*?)<Camera\s/);
        if (start < 0 || !content?.[1].includes("<Model"))
          throw Error("Check reference Canvas structure");
        // Workshop view only: lift off the cover, prop and hinged music desk
        // together. The standard open and closed scenes are unmodified.
        if (!code.slice(0, start).includes("const geometry = pieces[part];"))
          throw Error("Check reference geometry filter");
        const base = code.slice(0, start).replace(
          "const geometry = pieces[part];",
          `
          if(model.exposed&&(part==="cover"||part==="prop"))return null;
          const geometry=model.exposed&&part==="shell"
           ?pieces[part]?.filter(p=>p.joint?.pivot[1]!==.945):pieces[part];`,
        );
        return `${base}export function Reference({model}) {const onSelect = undefined;return <>${content[1]
          // Keep both contact maps mounted. Re-rendering ContactShadows already
          // resets its finite frame counter on a change of presentation.
          .replace("key={'soft'+model.amount}", 'key="soft"')
          .replace("key={model.amount}", 'key="contact"')}</>}`;
      },
    },
  ],
  build: {
    outDir: resolve(
      process.env.GRAND_DIST || resolve(root, "../../build/grand"),
    ),
    emptyOutDir: false,
    assetsInlineLimit: 0,
  },
});
