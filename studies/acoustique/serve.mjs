import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { catalogueId, entries, here, report, verified } from "./files.mjs";
import manifest from "./prises.json" with { type: "json" };

const types = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  woff2: "font/woff2",
  json: "application/json",
  flac: "audio/flac",
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
};
const host = "127.0.0.1";
export async function serve(port = 0, { httpCache = false } = {}) {
  const measures = JSON.parse(readFileSync(report, "utf8"));
  if (measures.catalogueId !== catalogueId)
    throw Error("Mesures périmées. Relancer mesurer.mjs.");
  const files = new Map();
  for (const name of [
    "index.html",
    "style.css",
    "app.mjs",
    "graph.mjs",
    "player.mjs",
  ]) {
    files.set(
      name === "index.html" ? "/" : `/${name}`,
      readFileSync(join(here, name)),
    );
  }
  for (const name of [
    "sans",
    "mono",
    "source-serif-4",
    "source-serif-4-italic",
  ]) {
    files.set(
      `/${name}.woff2`,
      readFileSync(join(here, `../../docs/piano-v2/fonts/${name}.woff2`)),
    );
  }
  const sounds = new Map(entries.map((e) => [`/prises/${e.filename}`, e]));
  files.set(
    "/mesures.json",
    Buffer.from(JSON.stringify({ ...measures, ...manifest })),
  );
  const compressed = new Map(
    [...files]
      .filter(([path]) => !path.endsWith("woff2"))
      .map(([p, b]) => [p, gzipSync(b)]),
  );
  const server = createServer((req, res) => {
    const hostname = `${host}:${server.address().port}`;
    const security = {
      "Content-Security-Policy":
        "default-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "no-store",
    };
    const reject = (status) => res.writeHead(status, security).end();
    if (
      req.headers.host !== hostname ||
      (req.headers.origin && req.headers.origin !== `http://${hostname}`) ||
      (req.headers["sec-fetch-site"] &&
        !["none", "same-origin"].includes(req.headers["sec-fetch-site"]) &&
        req.url !== "/" &&
        !req.url?.startsWith("/?"))
    )
      return reject(403);
    if (req.method !== "GET" && req.method !== "HEAD") return reject(405);
    const path = req.url.split("?")[0];
    const sound = sounds.get(path);
    let bytes = files.get(path);
    if (sound) {
      try {
        bytes = verified(sound);
      } catch {
        return reject(409);
      }
      if (httpCache) security["Cache-Control"] = "private, max-age=60";
    }
    if (!bytes) return reject(404);
    const gzip =
      compressed.has(path) &&
      /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
    if (gzip) bytes = compressed.get(path);
    res.writeHead(200, {
      ...security,
      "Content-Type": types[path === "/" ? "html" : path.split(".").at(-1)],
      "Content-Length": bytes.length,
      ...(gzip ? { "Content-Encoding": "gzip", Vary: "Accept-Encoding" } : {}),
    });
    res.end(req.method === "HEAD" ? undefined : bytes);
  });
  server.listen(port, host);
  await once(server, "listening");
  return {
    server,
    origin: `http://${host}:${server.address().port}/`,
  };
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { server, origin } = await serve(
    Number(process.env.ACOUSTIQUE_PORT || 5721),
  );
  console.log(`Inside the Piano · V2.10.1 · ${origin}  (Ctrl+C pour quitter)`);
  for (const sig of ["SIGINT", "SIGTERM"])
    process.once(sig, () => {
      server.close();
      server.closeAllConnections();
    });
}
