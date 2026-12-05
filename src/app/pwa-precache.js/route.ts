import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import samples from "../../../public/piano-samples.json";
import { localePaths } from "../../data/locales";
import manifest from "../manifest";

export const dynamic = "force-static";

async function staticAssets(directory: string, url: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const paths = await Promise.all(entries.map((entry) => {
    const path = `${url}/${encodeURIComponent(entry.name)}`;
    if (entry.isDirectory()) return staticAssets(join(directory, entry.name), path);
    return entry.name.endsWith(".map") ? [] : [path];
  }));
  return paths.flat();
}

export async function GET() {
  // Include lazy bundles such as the 3D canvas and Tone, even before either has been opened.
  const chunks = await staticAssets(join(process.cwd(), ".next/static"), "/_next/static");

  const precache = {
    version: randomUUID(),
    pages: ["/", ...Object.values(localePaths)],
    assets: [
      ...chunks.sort(),
      "/manifest.webmanifest", "/piano-samples.json", "/favicon.ico", "/icon.svg", "/apple-icon",
      ...(manifest().icons ?? []).map(({ src }) => src),
      ...Object.values(samples.urls).map((file) => samples.baseUrl + file),
    ],
  };

  return new Response(`self.pianoPrecache = ${JSON.stringify(precache)};\n`, {
    headers: { "Content-Type": "application/javascript; charset=utf-8" },
  });
}
