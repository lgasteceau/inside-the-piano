import { chromium } from "playwright";
// Profil Playwright temporaire. Pas d'accès au profil personnel ni à la sortie sonore du Mac.
export const launch = () =>
  chromium.launch({
    channel: "chrome",
    headless: true,
    args: [
      "--mute-audio",
      "--disable-background-networking",
      "--disable-sync",
      "--no-first-run",
    ],
  });
