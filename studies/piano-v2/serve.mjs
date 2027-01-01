import { playSample } from "./play-private.mjs";
import { createServer } from "node:http";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { readArtifact } from "./artifact.mjs";
import release from "./release.json" with { type: "json" };

const mime = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  woff2: "font/woff2",
  webp: "image/webp",
  mp3: "audio/mpeg",
  txt: "text/plain; charset=utf-8",
  json: "application/json",
};

export async function preview(port = 0, reference = false) {
  const { files, manifest } = await readArtifact(reference);
  const host = "127.0.0.1";
  const server = createServer((req, res) => {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    if (req.headers.host !== `${host}:${req.socket.localPort}`)
      return res.writeHead(403).end();
    if (!["GET", "HEAD"].includes(req.method))
      return res.writeHead(405, { Allow: "GET, HEAD" }).end();
    const name = req.url.split("?")[0].slice(1) || "index.html";
    if (name.startsWith("jouer/"))
      return void playSample(name, res, req.method === "HEAD");
    const data = files.get(name);
    if (!data) return res.writeHead(404).end();
    let start = 0,
      end = data.length - 1;
    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (match) {
        start = match[1]
          ? Number(match[1])
          : Math.max(data.length - Number(match[2]), 0);
        if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
      }
      if (!match || start > end)
        return res
          .writeHead(416, { "Content-Range": `bytes */${data.length}` })
          .end();
      res.setHeader("Content-Range", `bytes ${start}-${end}/${data.length}`);
    }
    res.writeHead(range ? 206 : 200, {
      "Content-Type": mime[name.split(".").at(-1)],
      "Content-Length": end - start + 1,
      "Accept-Ranges": "bytes",
    });
    res.end(req.method === "HEAD" ? undefined : data.subarray(start, end + 1));
  });
  server.listen(port, host);
  await once(server, "listening");
  return {
    server,
    manifest,
    origin: `http://${host}:${server.address().port}`,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const reference =
    process.argv[2] === "--v2142"
      ? "2.14.2"
      : process.argv[2] === "--v2141"
        ? "2.14.1"
        : process.argv[2] === "--reference";
  const { origin, manifest } = await preview(
    reference === "2.14.2"
      ? 5720
      : reference === "2.14.1"
        ? 5719
        : reference
          ? 5718
          : Number(process.argv[2] ?? release.port),
    reference,
  );
  console.log(
    `Préproduction locale V${manifest.version} · ${manifest.id} · ${origin}/`,
  );
}
