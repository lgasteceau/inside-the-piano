// In-memory preview derived from V2.16-A. Both sides use the same silent piano.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, relative, resolve } from "node:path";
import { build } from "vite";

const here = import.meta.dirname;
const repo = resolve(here, "../../..");
const studio = resolve(repo, "studies/jouer-studio");
const witness = resolve(here, "../v216a");
const frozen = "af41dcb7c20f0c1c68723262351e178818258df7";
const base = resolve(repo, "build/piano-v2142");
const ref = "69ceb1e";
const sha = (data) => createHash("sha256").update(data).digest("hex");
const source = (file, encoding = "utf8") =>
  execFileSync(
    "git",
    [
      "--no-optional-locks",
      "show",
      `${file.startsWith(`${witness}/`) ? frozen : ref}:${relative(repo, file)}`,
    ],
    { cwd: repo, encoding },
  );

function patch(code, target, replacement) {
  if (code.split(target).length !== 2)
    throw Error(`Raccord à revoir · ${target}`);
  return code.replace(target, () => replacement);
}

// Use the original silent studio with the V2.14.2 register, cameras and
// CSS. The isolated pose is a still illustration, independent of the ruler.
function adapt(code, id, original) {
  if (id === `${studio}/scene.ts`) {
    code = patch(
      code,
      'let view: View = "c";',
      'let view: View = document.body.classList.contains("reading") ? "e" : "c";',
    );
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
  if (id === `${studio}/guides.ts`) {
    return patch(
      code,
      "badge(keys[i].name, xy,",
      'badge(document.body.classList.contains("reading") ? "Touche · Do4" : keys[i].name, xy,',
    );
  }
  if (id !== `${studio}/app.ts`) return code;
  code = patch(
    code,
    'const test = params.has("measure");',
    "const test = false;",
  );
  code = patch(
    code,
    "view.draw(poses);",
    "illustrate(poses);view.draw(poses);",
  );
  code = patch(
    code,
    "function play(owner: string, n: number, eventTime = now()) {",
    'function play(owner: string, n: number, eventTime = now()) { if(document.body.classList.contains("reading"))return;',
  );
  code = patch(
    code,
    "window.onkeydown = (e) => {",
    'window.onkeydown = (e) => { if(document.body.classList.contains("reading"))return;',
  );
  code = patch(
    code,
    'select("3d");\nnew ResizeObserver(resize).observe(board);',
    `
    installRegister();
    select("3d");
    const sizes=new ResizeObserver(resize);
    sizes.observe(board);
    mount({stop,piano,resize,wake,windowAt,select});
    window.addEventListener("pagehide",e=>{
      if(e.persisted)return;
      sizes.disconnect();
      cancelAnimationFrame(frame);
      view.dispose();
    });`,
  );
  return `${code}
    import "../piano-v2/play.css";
    import {installRegister} from "../piano-v2/play-register";
    import {mount,illustrate} from "../piano-v2/${original ? "v216a" : "v216b"}/study.mjs";
    import "../piano-v2/v216a/study.css";
    ${original ? "" : 'import "../piano-v2/v216b/hybrid.css";'}`;
}

async function studioDocument(original = false) {
  const bundle = await build({
    root: studio,
    cacheDir: `${here}/.cache`,
    configFile: false,
    envDir: false,
    publicDir: false,
    logLevel: "error",
    plugins: [
      {
        name: "v216b-silent",
        enforce: "pre",
        load(id) {
          if (id.startsWith(`${witness}/`)) {
            // Resolve every witness dependency at its approved revision.
            if (id !== `${witness}/study.css`) return source(id);
            return source(id).replace(
              /@import "\.\/(controls|layouts)\.css";/g,
              (_, name) => source(`${witness}/${name}.css`),
            );
          }
          if (
            id.startsWith(`${repo}/`) &&
            !id.startsWith(`${here}/`) &&
            !id.includes("/node_modules/") &&
            /\.(ts|css)$/.test(id)
          )
            return adapt(source(id), id, original);
        },
      },
    ],
    build: {
      write: false,
      assetsInlineLimit: 1000000,
      rolldownOptions: { input: `${studio}/app.ts` },
    },
  });
  const css = bundle.output.find((f) => f.fileName.endsWith(".css")).source;
  const js = bundle.output.find((f) => f.type === "chunk").code;
  let html = source(`${studio}/index.html`);
  html = patch(
    html,
    "</head>",
    `<meta name="robots" content="noindex,nofollow"><style>${css}</style></head>`,
  );
  html = patch(
    html,
    "<body>",
    `<body><script>
    document.documentElement.classList.add("embedded");
    if(new URLSearchParams(parent.location.search).get("${original ? "jeu" : "rep-jeu"}")!=="libre") document.body.classList.add("reading");
  </script>`,
  );
  html = patch(
    html,
    '<span class="quiet">Sans son</span>',
    '<span id="sound" hidden>Étude sans son</span>',
  );
  html = patch(
    html,
    "<h1>Inside the Piano <em>Jouer</em></h1>",
    "<h1>88 touches</h1>",
  );
  return patch(
    html,
    '<script type="module" src="./app.ts"></script>',
    `<script type="module">${js.replaceAll("</script", "<\\/script")}</script>`,
  );
}

function shell() {
  const { version, id, files } = JSON.parse(
    readFileSync(`${base}/preproduction.json`),
  );
  if (
    version !== "2.14.2" ||
    id !== "5ba00ad60f5d7b9a" ||
    sha(JSON.stringify(files)).slice(0, 16) !== id
  )
    throw Error("Témoin local V2.14.2 requis.");
  const output = new Map();
  for (const [name, hash] of Object.entries(files)) {
    if (
      name !== "index.html" &&
      !/^assets\/[\w-]+\.(woff2|js|css|webp)$/.test(name)
    )
      continue;
    const bytes = readFileSync(`${base}/${name}`);
    if (sha(bytes) !== hash)
      throw Error(`Fichier témoin non conforme · ${name}`);
    output.set(`/${name}`, bytes);
  }
  const header = source(`${witness}/host.html`);
  output.set(
    "/",
    patch(output.get("/index.html").toString(), "<head>", `<head>${header}`),
  );
  output.delete("/index.html");
  return output;
}
const mime = {
  ".html": "text/html; charset=utf-8",
  ".woff2": "font/woff2",
  ".css": "text/css",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".js": "text/javascript",
};
export async function preview(port = 0) {
  const files = shell();
  files.set("/jouer.html", await studioDocument());
  files.set("/temoin/", files.get("/"));
  files.set("/temoin/jouer.html", await studioDocument(true));
  const server = createServer((req, res) => {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; connect-src 'none'; media-src 'none'; object-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; frame-ancestors 'self'",
    );
    if (req.headers.host !== `127.0.0.1:${req.socket.localPort}`)
      return res.writeHead(403).end();
    if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405).end();
    const name = req.url
      .split("?")[0]
      .replace(/^\/temoin\/assets\//, "/assets/");
    if (name === "/temoin/comparatif.html")
      return res.writeHead(302, { Location: "/comparatif.html" }).end();
    let body = files.get(name);
    if (
      !body &&
      /^\/temoin\/review\/[abc]-(bureau|mobile|paysage)-(contemplation|analyse)\.webp$/.test(
        name,
      )
    ) {
      body = source(witness + name.slice("/temoin".length), null);
      files.set(name, body);
    }
    if (
      name === "/comparatif.html" ||
      /^\/review\/((ordinateur|mobile|paysage)\.jpg|(programme|contemplation|analyse|immersion|fiche)-(bureau|mobile|paysage)\.webp)$/.test(
        name,
      )
    ) {
      try {
        body = readFileSync(here + name);
      } catch {
        /* no review image yet */
      }
    }
    if (!body) return res.writeHead(404).end();
    res.writeHead(200, {
      "Content-Type": mime[extname(name) || ".html"],
      "Content-Length": Buffer.byteLength(body),
    });
    res.end(req.method === "HEAD" ? undefined : body);
  });
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  return { server, origin: `http://127.0.0.1:${server.address().port}` };
}
if (process.argv[1] === import.meta.filename) {
  const { origin } = await preview(Number(process.argv[2] || 5762));
  console.log(
    `Inside the Piano V2.16-B · ${origin}/ · ${origin}/comparatif.html · Ctrl+C pour fermer`,
  );
}
