import { pianoIcon } from "./pianoIcon";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function AppIcon() {
  return pianoIcon(size);
}
