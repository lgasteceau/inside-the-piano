import { playSample } from "../play-private.mjs";
import { build } from "vite";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { resolve, relative } from "node:path";

const port = Number(process.env.PIANO_V2155_PORT || 5755);
const here = import.meta.dirname,
  repo = resolve(here, "../../..");
const root = resolve(repo, "studies/jouer-studio");
const read = (file) =>
  execFileSync("git", ["show", "07ebc67:" + relative(repo, file)], {
    cwd: repo,
    encoding: "utf8",
  });
function patch(code, before, after) {
  if (code.split(before).length !== 2)
    throw Error("Raccord à revoir " + before);
  return code.replace(before, () => after);
}
function adapt(code, id) {
  if (id === root + "/scene.ts") {
    code = patch(code, 'let view: View = "c"', 'let view: View = "d"');
    code = patch(
      code,
      "function change(next: View)",
      "const transition=travel(camera,controls,controller.wake); function change(next: View)",
    );
    code = patch(
      code,
      "b.onclick = () => change(b.id as View);",
      "b.onclick = () => transition.move(()=>change(b.id as View));",
    );
    return (
      'import {travel} from "../piano-v2/play-camera";\n' +
      patch(
        code,
        "labels3d.dispose();",
        "transition.cancel();labels3d.dispose();",
      )
    );
  }
  if (id.endsWith("/clavier88/bank.ts")) {
    return (
      code.slice(0, code.indexOf("// A classic script")) +
      'import {decode} from "../piano-v2/play-fetch";\n' +
      code
        .slice(code.indexOf("export class Bank"))
        .replace("!this.used(old)", "!this.used(old) && !this.pinned?.has(old)")
        .replace(
          "?? list[0]",
          '?? (()=>{throw Error("Fenêtre PCM saturée")})()',
        )
    );
  }
  if (id.endsWith("/piano-v2/play-engine.ts"))
    return patch(
      code,
      'await this.bank.load(ctx, 60, "m4a");',
      'if (!document.body.classList.contains("reading")) await this.bank.load(ctx,60,"m4a");',
    );
  if (id !== root + "/app.ts") return code;
  code = patch(
    code,
    "const piano = new Piano([0, 12, 24].includes(requested) ? requested : 0);",
    "const piano = new PlayEngine(refresh);",
  );
  code = patch(
    code,
    "const done = now();",
    "const done = now(); piano.observe(done);",
  );
  code = patch(
    code,
    'const test = params.has("measure");',
    "const test = false;",
  );
  code = patch(
    code,
    "frame = 0;\n  const t = now();",
    "frame = 0;\n  if(reader.active) return reader.draw();\n  const t = now();",
  );
  for (const name of ["play", "release", "pedal"]) {
    const signature = code.match(
      new RegExp("function " + name + "\\([^)]*(?:\\(\\))?\\) \\{"),
    )[0];
    code = patch(code, signature, signature + " if(reader.active) return;");
  }
  code = patch(code, "window.onblur = stop;", "window.onblur = interrupt;");
  code = patch(
    code,
    "if (document.hidden) stop();",
    "if (document.hidden) interrupt();",
  );
  code = patch(code, "pointers.clear();", "reader.close(); pointers.clear();");
  code = patch(
    code,
    "if (event.target !== stage.firstElementChild) return;",
    "if (event.target !== stage.firstElementChild) return; interrupt();",
  );
  code = patch(
    code,
    'select("3d");\nnew ResizeObserver',
    `
    const reader = mount({piano,wake,refresh,stop,resize,draw: poses=>view.draw(poses)});
    function interrupt(){ if(reader.active) reader.pause(); else stop(); }
    select("3d");
    piano.bind(stop); reader.open();
    new ResizeObserver`,
  );
  return (
    code +
    '\nimport {PlayEngine} from "../piano-v2/play-engine";import "../piano-v2/play.css";import {mount} from "../piano-v2/v2155/reader.mjs";import "../piano-v2/v2152/reader.css";import "../piano-v2/v2154b/audio.css";'
  );
}
async function bundle() {
  const result = await build({
    root,
    configFile: false,
    envDir: false,
    publicDir: false,
    logLevel: "error",
    cacheDir: here + "/.cache",
    plugins: [
      {
        name: "reference",
        enforce: "pre",
        load(id) {
          if (
            process.argv.includes("--witness") &&
            id === resolve(here, "acoustic.mjs")
          )
            return execFileSync(
              "git",
              ["show", "2a36f42:studies/piano-v2/v2154b/acoustic.mjs"],
              { cwd: repo, encoding: "utf8" },
            );
          if (id.includes("/piano-v2/v2154b/"))
            return execFileSync(
              "git",
              ["show", "2a36f42:" + relative(repo, id)],
              { cwd: repo, encoding: "utf8" },
            );
          if (id.includes("/piano-v2/v2152/"))
            return execFileSync(
              "git",
              ["show", "ac501f1:" + relative(repo, id)],
              { cwd: repo, encoding: "utf8" },
            );
          if (
            id.startsWith(repo + "/") &&
            !id.startsWith(here + "/") &&
            !id.includes("/node_modules/") &&
            /\.(ts|css)$/.test(id)
          )
            return adapt(read(id), id);
        },
      },
    ],
    build: {
      write: false,
      assetsInlineLimit: 1000000,
      rolldownOptions: { input: root + "/app.ts" },
    },
  });
  const js = result.output.find((x) => x.type === "chunk").code;
  const css = result.output.find((x) => x.fileName.endsWith(".css")).source;
  let html = patch(
    read(root + "/index.html"),
    "</head>",
    `<meta name="robots" content="noindex"><style>${css}</style></head>`,
  );
  html = patch(
    html,
    '<span class="quiet">Sans son</span>',
    '<button id="sound" hidden>Activer le son</button><span id="audio-state" role="status"></span><button id="mute">Avec son</button>',
  );
  html = patch(
    html,
    "<h1>Inside the Piano <em>Jouer</em></h1>",
    '<div class="modes"><h1>Jouer</h1><button id="free">Jeu libre</button><button id="library">Répertoire</button></div>',
  );
  html = patch(
    html,
    '<div class="dock">',
    readFileSync(here + "/controls.html", "utf8") + '<div class="dock">',
  );
  html = patch(
    html,
    '<p id="mapping"></p>',
    '<p id="mapping"></p><p id="lab-credit">Salamander Grand Piano V3 · Alexander Holm · édition de kinwie · CC BY 3.0 · prises AAC locales.</p>',
  );
  return patch(
    html,
    '<script type="module" src="./app.ts"></script>',
    `<script type="module">${js.replaceAll("</script", "<\\/script")}</script>`,
  );
}
let html = await bundle();
createServer(async (req, res) => {
  if (/^\/jouer\/\d{2,3}\.m4a$/.test(req.url)) {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    return playSample(req.url.slice(1), res, req.method === "HEAD");
  }
  if (req.url !== "/") {
    res.writeHead(404).end();
    return;
  }
  try {
    if (process.argv.includes("--watch")) html = await bundle();
    res
      .writeHead(200, {
        "content-type": "text/html;charset=utf-8",
        "cache-control": "no-store",
        "content-security-policy": "connect-src 'self'; media-src 'none'",
      })
      .end(html);
  } catch (e) {
    console.error(e);
    res.writeHead(500).end();
  }
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/`));
