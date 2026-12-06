export type Locale = "fr" | "en";
export const defaultLocale: Locale = "en";
export const localeNames = { fr: "Français", en: "English" } as const;
export const localePaths = { fr: "/fr", en: "/en" } as const;
export const localeHeader = "x-piano-locale";

export function browserLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const primary = language.toLowerCase().split("-")[0];
    if (primary === "fr" || primary === "en") return primary;
  }
  return defaultLocale;
}
