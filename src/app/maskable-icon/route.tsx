import { pianoIcon } from "../pianoIcon";

export const dynamic = "force-static";

export function GET() {
  // Keep the entire mark inside the central 80% diameter safe circle.
  return pianoIcon({ width: 512, height: 512 }, 112);
}
