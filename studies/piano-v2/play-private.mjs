import { readFile } from "node:fs/promises";
import manifest from "../clavier88/prises.json" with { type: "json" };
import { digest } from "./artifact.mjs";

// Keep the bank outside the portable artifact. Serve only the pinned AAC bytes.
const local = new Map(manifest.roots.map((r) => [`jouer/${r.midi}.m4a`, r]));
export async function playSample(name, res, head) {
  const root = local.get(name);
  if (!root) return res.writeHead(404).end();
  try {
    const packet = await readFile(
      new URL(
        `../../build/clavier88/notes/${root.midi}-m4a.js`,
        import.meta.url,
      ),
      "utf8",
    );
    const data = Buffer.from(packet.split('"')[1], "base64");
    if (data.length !== root.m4a.bytes || digest(data) !== root.m4a.sha256)
      throw Error();
    res.writeHead(200, {
      "Content-Type": "audio/mp4",
      "Content-Length": data.length,
    });
    res.end(head ? undefined : data);
  } catch {
    res.writeHead(404).end();
  }
}
