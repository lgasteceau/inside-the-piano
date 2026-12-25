// Local review only. Serve exactly the board and its nine renders.
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

const host = "127.0.0.1",
  port = 5705;
const files = new Map();
for (const name of [
  "index.html",
  ...["ouvert", "ferme", "clavier"].flatMap((view) =>
    ["A", "B", "C"].map((look) => `${view}-${look}.webp`),
  ),
]) {
  files.set(`/${name}`, await readFile(new URL(name, import.meta.url)));
}
createServer((req, res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const path = req.url === "/" ? "/index.html" : req.url;
  const data = files.get(path);
  if (
    !data ||
    req.headers.host !== `${host}:${port}` ||
    !["GET", "HEAD"].includes(req.method)
  ) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader(
    "Content-Type",
    path.endsWith(".webp") ? "image/webp" : "text/html; charset=utf-8",
  );
  res.setHeader("Content-Length", data.length);
  res.end(data);
}).listen(port, host, () =>
  console.log(`Planche V2.8.1 · http://${host}:${port}/`),
);
