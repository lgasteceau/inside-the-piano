import { createReadStream } from "node:fs";
import { lstat } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const port = Number(process.argv[2] || 5692);
const folder = resolve(
  process.env.PIANO_DIST ||
    fileURLToPath(new URL("../../build/piano-v252/", import.meta.url)),
);
const review = resolve(process.env.PIANO_REVIEW || resolve(folder, "review"));
const mime = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  woff2: "font/woff2",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  webm: "video/webm",
  mp3: "audio/mpeg",
  txt: "text/plain; charset=utf-8",
};

createServer(async (req, res) => {
  const file = req.url.split("?")[0].slice(1) || "index.html";
  const plate = /^review\/[\w-]+\.(html|css|js|jpg|webp|png|webm)$/.test(file);
  const sound = /^audio\/salamander\/(?:[A-G]s?[3-5]\.mp3|credits\.txt)$/.test(
    file,
  );
  const credit = /^credits\/[\w-]+\.txt$/.test(file);
  const asset = /^assets\/[\w-]+\.(css|js|woff2|png|jpg|webp)$/.test(file);
  if (
    !["GET", "HEAD"].includes(req.method) ||
    req.headers.host !== `127.0.0.1:${port}` ||
    !(plate || sound || credit || asset || file === "index.html")
  ) {
    res.writeHead(403).end();
    return;
  }
  try {
    const path = plate ? resolve(review, file.slice(7)) : resolve(folder, file);
    const info = await lstat(path);
    if (!info.isFile()) throw Error("Not a file");
    let start = 0,
      end = info.size - 1;
    const range = req.headers.range;
    if (range) {
      const parts = range.match(/^bytes=(\d+)-(\d*)$/);
      if (parts) {
        start = Number(parts[1]);
        if (parts[2]) end = Math.min(end, Number(parts[2]));
      }
      if (!parts || start > end) {
        res.writeHead(416, { "Content-Range": `bytes */${info.size}` }).end();
        return;
      }
      res.setHeader("Content-Range", `bytes ${start}-${end}/${info.size}`);
    }
    res.writeHead(range ? 206 : 200, {
      "Content-Type": mime[file.split(".").at(-1)],
      "Content-Length": end - start + 1,
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    });
    if (req.method === "HEAD") return res.end();
    const stream = createReadStream(path, { start, end });
    stream.on("error", () => res.destroy());
    res.on("close", () => stream.destroy());
    stream.pipe(res);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/`));
