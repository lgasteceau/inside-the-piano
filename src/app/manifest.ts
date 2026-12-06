import type { MetadataRoute } from "next";
import { translations } from "../data/i18n";
import { defaultLocale } from "../data/locales";
import { siteName } from "./site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: siteName,
    short_name: "Inside Piano",
    description: translations[defaultLocale].description,
    lang: defaultLocale,
    display: "standalone",
    background_color: "#f3f0e9",
    theme_color: "#f3f0e9",
    start_url: "/",
    scope: "/",
    icons: [
      { src: "/icon1", sizes: "192x192", type: "image/png" },
      { src: "/icon2", sizes: "512x512", type: "image/png" },
      { src: "/maskable-icon", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
