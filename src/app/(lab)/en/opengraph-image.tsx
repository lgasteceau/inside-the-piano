import { translations } from "../../../data/i18n";
import { socialImage } from "../../social-image";

export const alt = translations.en.imageAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return socialImage("en", size);
}
