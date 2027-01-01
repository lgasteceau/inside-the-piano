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
    source = patch(
      source,
      "!this.used(old)) ?? list[0]",
      '!this.used(old) && !this.pinned?.has(old)) ?? (this.pinned?.size ? (()=>{throw Error("Fenêtre PCM saturée")})() : list[0])',
    );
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
    // A tall viewport must fit the width of the whole open grand.
    code = patch(
      code,
      "Math.max(2.03, camera.aspect * (w < 650 ? 2.75 : 2.16))",
      "Math.max(2.03, camera.aspect * (document.body.classList.contains('reading') ? 2.30 : w < 650 ? 2.75 : 2.16))",
    );
    code = patch(
      code,
      "w < 780 && h > 255",
      "w < 780 && (h > 255 || (w < 540 && h > 160 && document.body.classList.contains('reading')))",
    );
    code = patch(
      code,
      "? 0.51",
      "? document.body.classList.contains('reading') ? Math.max(0.51, camera.aspect * 0.39) : 0.51",
    );
    return `import {travel} from "../piano-v2/play-camera";\n${code}`;
  }
  if (id !== `${root}app.ts`) return;
  let code = patch(
    source,
    "const piano = new Piano([0, 12, 24].includes(requested) ? requested : 0);",
    "let reader; const piano = new PlayEngine(refresh);",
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
    'piano.bind(()=>{reader?.pause();stop()});\nselect("3d");\nnew ResizeObserver',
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
  code = patch(
    code,
    "frame = 0;\n  const t = now();",
    "frame = 0; if(reader?.active) return reader.draw(); const t = now();",
  );
  for (const name of ["play", "release", "pedal"]) {
    const signature = code.match(
      new RegExp(`function ${name}\\([^\\n]+\\) [{]`),
    )?.[0];
    if (!signature) throw Error(name);
    code = patch(code, signature, signature + " if(reader?.active)return;");
  }
  code = patch(
    code,
    "window.onkeydown = (e) => {",
    "window.onkeydown = (e) => { if(reader?.active)return;",
  );

  code = patch(
    code,
    "window.onblur = stop;",
    "window.onblur = ()=>reader?.active ? reader.pause() : stop();",
  );
  code = patch(
    code,
    "if (document.hidden) stop();",
    "if (document.hidden) window.onblur();",
  );
  code = code.replaceAll(
    "reduced.matches",
    '(reduced.matches||params.has("fixe"))',
  );
  return `${code}\nimport {PlayEngine} from "../piano-v2/play-engine";import "../piano-v2/play.css";import {installRegister} from "../piano-v2/play-register";installRegister();
  import {mount} from "../piano-v2/repertoire/study.mjs";
  reader=mount({piano,stop,resize,wake,refresh,windowAt,select,
    render:poses=>view.draw(poses),reduced:()=>reduced.matches||params.has("fixe")});
  `;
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
