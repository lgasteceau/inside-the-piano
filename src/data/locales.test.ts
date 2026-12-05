import { expect, it } from "vitest";
import { browserLocale } from "./locales";

it.each([
  { languages: ["en-GB", "fr-FR"], locale: "en" },
  { languages: ["de-DE", "fr-CA", "en"], locale: "fr" },
  { languages: ["es-ES", "EN-us"], locale: "en" },
  { languages: ["es-ES"], locale: "fr" },
  { languages: [], locale: "fr" },
])("sélectionne $locale parmi $languages", ({ languages, locale }) => {
  expect(browserLocale(languages)).toBe(locale);
});
