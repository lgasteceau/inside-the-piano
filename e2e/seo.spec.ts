import { expect, test } from "@playwright/test";

const locales = [
  { path: "/", lang: "fr", title: "Inside the Piano — Laboratoire mécanique", chapter: "L’impulsion" },
  { path: "/fr", lang: "fr", title: "Inside the Piano — Laboratoire mécanique", chapter: "L’impulsion" },
  { path: "/en", lang: "en", title: "Inside the Piano — Piano Mechanics Lab", chapter: "From key to hammer" },
];

for (const { path, lang, title, chapter } of locales) {
  test(`sert le HTML et la vignette sur ${path}`, { tag: "@desktop" }, async ({ request }) => {
    const response = await request.get(path, { headers: { "User-Agent": "Twitterbot/1.0" } });
    await expect(response).toBeOK();
    const html = await response.text();
    const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1];
    expect(head).toContain(`<title>${title}</title>`);
    expect(html).toContain(`<html lang="${lang}"`);
    expect(html).toContain(`<h2>${chapter}</h2>`);
    expect(head).toMatch(/rel="alternate" hrefLang="fr" href="https:\/\/[^"]+\/fr"/);
    expect(head).toMatch(/rel="alternate" hrefLang="en" href="https:\/\/[^"]+\/en"/);
    expect(head).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('"@type":["LearningResource","WebApplication"]');

    const image = head?.match(/property="og:image" content="([^"]+)"/)?.[1];
    expect(image).toBeTruthy();
    const imageUrl = new URL(image!);
    expect(imageUrl.pathname).toMatch(lang === "fr" ? /^\/opengraph-image$/ : /^\/en\/opengraph-image(?:-[a-z0-9]+)?$/);
    expect(head).toContain(`name="twitter:image" content="${image}"`);
    const asset = await request.get(imageUrl.pathname + imageUrl.search);
    await expect(asset).toBeOK();
    expect(asset.headers()["content-type"]).toContain("image/png");
    const bytes = await asset.body();
    expect(bytes.readUInt32BE(16)).toBe(1200);
    expect(bytes.readUInt32BE(20)).toBe(630);
  });
}

test("publie les icônes, le manifeste et les directives d’indexation", { tag: "@desktop" }, async ({ request }) => {
  const [robots, sitemap, manifest, favicon, svg, apple] = await Promise.all(
    ["/robots.txt", "/sitemap.xml", "/manifest.webmanifest", "/favicon.ico", "/icon.svg", "/apple-icon"]
      .map((url) => request.get(url)),
  );
  for (const response of [robots, sitemap, manifest, favicon, svg, apple]) await expect(response).toBeOK();
  expect(await robots.text()).toMatch(/Sitemap: https:\/\/[^\s]+\/sitemap.xml/);
  expect(await sitemap.text()).toMatch(/<loc>https:\/\/[^<]+\/en<\/loc>/);
  expect(await sitemap.text()).toContain('hreflang="fr"');
  expect(favicon.headers()["content-type"]).toContain("image/x-icon");
  expect(svg.headers()["content-type"]).toContain("image/svg+xml");
  const appleBytes = await apple.body();
  expect(appleBytes.readUInt32BE(16)).toBe(180);
  expect(appleBytes.readUInt32BE(20)).toBe(180);

  const { icons } = await manifest.json();
  expect(icons).toEqual(expect.arrayContaining([
    expect.objectContaining({ sizes: "192x192" }),
    expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
  ]));
  for (const { src, sizes } of icons) {
    const icon = await request.get(src);
    await expect(icon).toBeOK();
    const bytes = await icon.body();
    expect(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`).toBe(sizes);
  }
});
