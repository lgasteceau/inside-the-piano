import { launch } from "../grand/browser.mjs";
import { preview } from "./serve.mjs";
import { mkdir, writeFile } from "node:fs/promises";
const { server, origin, manifest } = await preview();
try {
  const browser = await launch();
  try {
    const rows = [];
    for (const query of ["", "?mode=comprendre&visite=premiere"]) {
      const p = await browser.newPage({
        viewport: { width: 1280, height: 840 },
      });
      await p.goto(`${origin}/${query}`);
      await p.waitForSelector(
        query ? ".lab[data-welcome=true]" : ".lab[data-ready=true]",
      );
      await p.waitForTimeout(500);
      const files = await p.evaluate(() =>
        [
          ...performance.getEntriesByType("navigation"),
          ...performance.getEntriesByType("resource"),
        ].map((r) => [new URL(r.name).pathname, r.encodedBodySize]),
      );
      if (
        files.some(([name]) => name.includes("jouer") || name.endsWith(".m4a"))
      )
        throw Error("Chargement anticipé");
      rows.push({ query, bytes: files.reduce((s, [, b]) => s + b, 0), files });
      await p.close();
    }
    console.log(rows.map((r) => r.bytes));
    await mkdir(new URL("../../build/revue214/", import.meta.url), {
      recursive: true,
    });
    await writeFile(
      new URL(`../../build/revue214/${manifest.version}.json`, import.meta.url),
      JSON.stringify(rows, null, 2),
    );
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
