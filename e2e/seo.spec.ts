import { expect, test } from "@playwright/test";

const english = {
  lang: "en",
  title: "Inside the Piano — Piano Mechanics Lab",
  description: "Explore grand and upright piano actions in 3D, from the movement of a key to the vibration of a string.",
  chapter: "From key to hammer",
  ogLocale: "en_US",
  alt: "Inside the Piano. From touch to vibration. A diagram of grand piano action showing the motion from the key to the wippen, then to the hammer and strings.",
};
const pages = [
  { path: "/", imagePath: /^\/opengraph-image$/, ...english },
  { path: "/en", imagePath: /^\/en\/opengraph-image(?:-[a-z0-9]+)?$/, ...english },
  {
    path: "/fr",
    imagePath: /^\/fr\/opengraph-image(?:-[a-z0-9]+)?$/,
    lang: "fr",
    title: "Inside the Piano — Laboratoire mécanique",
    description: "Explorez en 3D la mécanique du piano à queue et du piano droit, du geste à la vibration.",
    chapter: "L’impulsion",
    ogLocale: "fr_FR",
    alt: "Inside the Piano. Du geste à la vibration. Schéma du piano à queue montrant la transmission de la touche au chevalet de mécanique, puis au marteau et aux cordes.",
  },
];

for (const { path, imagePath, lang, title, description, chapter, ogLocale, alt } of pages) {
  test(`sert le HTML et la vignette sur ${path}`, { tag: "@desktop" }, async ({ request }) => {
    const response = await request.get(path, { headers: { "User-Agent": "Twitterbot/1.0" } });
    await expect(response).toBeOK();
    const html = await response.text();
    const head = html.match(/<head>([\s\S]*?)<\/head>/)?.[1];
    expect(head?.match(/<title>/g)).toHaveLength(1);
    expect(head?.match(/<meta name="description"/g)).toHaveLength(1);
    expect(head).toContain(`<title>${title}</title>`);
    expect(head).toContain(`<meta name="description" content="${description}"/>`);
    expect(html).toContain(`<html lang="${lang}"`);
    expect(html).toContain(`<h2>${chapter}</h2>`);
    expect(head).toMatch(/rel="alternate" hrefLang="fr" href="https:\/\/[^"]+\/fr"/);
    expect(head).toMatch(/rel="alternate" hrefLang="en" href="https:\/\/[^"]+\/en"/);
    const defaultAlternate = head?.match(/rel="alternate" hrefLang="x-default" href="([^"]+)"/)?.[1];
    expect(defaultAlternate && new URL(defaultAlternate).pathname).toBe("/");
    const canonical = head?.match(/rel="canonical" href="([^"]+)"/)?.[1];
    expect(canonical && new URL(canonical).pathname).toBe(`/${lang}`);
    expect(head).toContain(`property="og:locale" content="${ogLocale}"`);
    expect(head).toContain(`property="og:image:alt" content="${alt}"`);
    expect(head).toContain(`name="twitter:image:alt" content="${alt}"`);
    expect(head).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('"@type":["LearningResource","WebApplication"]');

    const image = head?.match(/property="og:image" content="([^"]+)"/)?.[1];
    if (!image) throw new Error(`Missing Open Graph image on ${path}`);
    const imageUrl = new URL(image);
    expect(imageUrl.pathname).toMatch(imagePath);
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

  const { description, icons, lang } = await manifest.json();
  expect(lang).toBe("en");
  expect(description).toBe(english.description);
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
