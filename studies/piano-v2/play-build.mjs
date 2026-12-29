import { build } from "vite";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../jouer-studio/", import.meta.url));
function patch(source, before, after) {
  if (source.split(before).length !== 2)
    throw Error(`Point de raccord à vérifier ${before}`);
  return source.replace(before, () => after);
}
// Adapt the validated studies only in this isolated browser entry.
function transform(source, id) {
  if (id.endsWith("/clavier88/bank.ts")) {
    const start = source.indexOf("// A classic script"),
      end = source.indexOf("export class Bank");
    if (start < 0 || end <= start) throw Error("Chargeur de prises à vérifier");
    return `${source.slice(0, start)}import {decode} from "../piano-v2/play-fetch";\n${source.slice(end)}`;
  }
  if (id === `${root}scene.ts`) {
    let code = patch(
      source,
      "function change(next: View)",
      "const transition=travel(camera,controls,controller.wake); function change(next: View)",
    );
    code = patch(
      code,
      "b.onclick = () => change(b.id as View);",
      "b.onclick = () => transition.move(()=>change(b.id as View));",
    );
    code = patch(
      code,
      "labels3d.dispose();",
      "transition.cancel();labels3d.dispose();",
    );
    code = patch(code, "gl.dispose();", "gl.dispose();gl.forceContextLoss();");
    return `import {travel} from "../piano-v2/play-camera";\n${code}`;
  }
  if (id !== `${root}app.ts`) return;
  let code = patch(
    source,
    "const piano = new Piano([0, 12, 24].includes(requested) ? requested : 0);",
    "const piano = new PlayEngine(refresh);",
  );
  code = patch(
    code,
    'const test = params.has("measure");',
    "const test = false;",
  );
  code = patch(
    code,
    "const done = now();",
    "const done = now(); piano.observe(done);",
  );
  code = patch(
    code,
    'select("3d");\nnew ResizeObserver',
    'piano.bind(stop);\nselect("3d");\nnew ResizeObserver',
  );
  code = patch(
    code,
    "new ResizeObserver(resize).observe(board);",
    `
    const sizeObserver=new ResizeObserver(resize);
    sizeObserver.observe(board);
    window.addEventListener("pagehide",e=>{
      if(e.persisted)return;
      sizeObserver.disconnect();
      cancelAnimationFrame(frame);
      view.dispose();
    });
  `,
  );
  code = code.replaceAll(
    "reduced.matches",
    '(reduced.matches||params.has("fixe"))',
  );
  return `${code}\nimport {PlayEngine} from "../piano-v2/play-engine";import "../piano-v2/play.css";import {installRegister} from "../piano-v2/play-register";installRegister();`;
}
export async function buildPlay() {
  const bundle = await build({
    root,
    configFile: false,
    envDir: false,
    publicDir: false,
    plugins: [{ name: "play", enforce: "pre", transform }],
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
    "<h1>Inside the Piano <em>Jouer</em></h1>",
    "<h1>88 touches</h1>",
  );
  html = patch(
    html,
    '<span class="quiet">Sans son</span>',
    '<button type="button" id="sound" aria-pressed="false">Activer le son</button><span id="audio-state" role="status"></span>',
  );
  html = patch(
    html,
    '<p id="mapping"></p>',
    '<p id="mapping"></p><p>Yamaha C5 · 30 prises et 58 notes transposées. Aigu ajusté. Salamander Grand Piano V3, Alexander Holm, édition de kinwie, CC BY 3.0.</p>',
  );
  html = patch(
    html,
    "</head>",
    `<script>if(self!==top)document.documentElement.classList.add("embedded")</script><meta name="robots" content="noindex,nofollow"><style>${css}</style></head>`,
  );
  return patch(
    html,
    '<script type="module" src="./app.ts"></script>',
    `<script type="module">${js.replaceAll("</script", "<\\/script")}</script>`,
  );
}
