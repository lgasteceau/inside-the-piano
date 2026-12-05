import { localePaths } from "../data/locales";

export const siteName = "Inside the Piano";
export const siteUrl = new URL(
  `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || "inside-the-piano.vercel.app"}`,
);
export const alternatePaths = { ...localePaths, "x-default": "/" };
