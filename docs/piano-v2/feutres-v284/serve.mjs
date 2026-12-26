// Serve only this comparison. Photographs stay at their publishers.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";
import { views } from "./views.mjs";

const host = "127.0.0.1",
  port = 5711;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".webp": "image/webp",
};
const files = new Map(
  [
    "index.html",
    "board.css",
    "board.mjs",
    "views.mjs",
    ...views.flatMap(({ id }) =>
      ["A", "B", "C"].map((version) => `${id}-${version}.webp`),
    ),
  ].map((name) => [`/${name}`, new URL(name, import.meta.url)]),
);
files.set("/base.css", new URL("../interieur-v282/board.css", import.meta.url));
files.set(
  "/comparison.css",
  new URL("../cordage-v283/board.css", import.meta.url),
);
const providers = [...new Set(views.map((v) => new URL(v.photo).origin))];
createServer(async (req, res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader(
    "Content-Security-Policy",
    `default-src 'self'; img-src 'self' data: ${providers.join(" ")}; frame-ancestors 'none'; base-uri 'none'`,
  );
  const path = req.url === "/" ? "/index.html" : req.url;
  const file = files.get(path);
  if (
    !file ||
    req.headers.host !== `${host}:${port}` ||
    !["GET", "HEAD"].includes(req.method)
  ) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.setHeader("Content-Type", types[extname(path)]);
    res.setHeader("Content-Length", body.length);
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, host, () =>
  console.log(`Comparaison V2.8.4 · http://${host}:${port}/`),
);
