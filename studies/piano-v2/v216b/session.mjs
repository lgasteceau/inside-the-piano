// A single visual clock, deliberately independent of the piano and any score.
import { Cursor } from "../v216a/cursor.mjs";

// The parent already interprets measure, speed, view and detail as lesson links.
// Keep every study field private to Jouer, even after reloading a copied URL.
const prefix = "rep-";
export function readSettings(url) {
  const settings = new URLSearchParams();
  for (const [key, value] of url.searchParams) {
    if (key.startsWith(prefix)) settings.set(key.slice(prefix.length), value);
  }
  return settings;
}
export function writeSettings(url, settings) {
  for (const [key, value] of Object.entries(settings)) {
    if (value === null) url.searchParams.delete(prefix + key);
    else url.searchParams.set(prefix + key, value);
  }
  return url;
}

export const layouts = {
  programme: "programme",
  contemplation: "scene",
  analyse: "table",
};

export class Session {
  constructor(params = new URLSearchParams()) {
    this.cursor = Cursor.fromParams(params);
    const screen = params.get("vue");
    this.screen = Object.hasOwn(layouts, screen) ? screen : "programme";
    this.library = params.get("jeu") !== "libre";
  }
  get analysis() {
    return this.screen === "analyse";
  }
  get landing() {
    return this.screen === "programme";
  }
  get variant() {
    return layouts[this.screen];
  }

  enter(screen, now) {
    if (
      !this.library ||
      screen === this.screen ||
      !Object.hasOwn(layouts, screen)
    )
      return false;
    this.screen = screen;
    if (this.landing) this.cursor.pause(now);
    else this.cursor.tick(now);
    return true;
  }
  switchActivity(library, now) {
    if (!library) this.cursor.pause(now);
    this.library = library;
  }
  get query() {
    return {
      vue: this.landing ? null : this.screen,
      jeu: this.library ? null : "libre",
      ...this.cursor.query,
    };
  }
}
