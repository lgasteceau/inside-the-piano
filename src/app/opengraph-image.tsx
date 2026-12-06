import { translations } from "../data/i18n";
import { defaultLocale } from "../data/locales";
import { socialImage } from "./social-image";

export const alt = translations[defaultLocale].imageAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return socialImage(defaultLocale, size);
}
