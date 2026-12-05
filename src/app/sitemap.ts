import type { MetadataRoute } from "next";
import { localePaths } from "../data/locales";
import { alternatePaths, siteUrl } from "./site";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    Object.entries(alternatePaths).map(([locale, path]) => [locale, new URL(path, siteUrl).href]),
  );
  return Object.values(localePaths).map((path) => ({
    url: new URL(path, siteUrl).href,
    alternates: { languages },
  }));
}
