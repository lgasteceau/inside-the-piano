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
  constructor(params, cursor) {
    this.cursor = cursor;
    const screen = params.get("vue");
    this.screen = Object.hasOwn(layouts, screen) ? screen : "programme";
    this.library =
      params.get("jeu") === "repertoire" || (!params.has("jeu") && !!screen);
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

  enter(screen) {
    if (
      !this.library ||
      screen === this.screen ||
      !Object.hasOwn(layouts, screen)
    )
      return false;
    this.screen = screen;
    if (this.landing) this.cursor.pause();

    return true;
  }
  switchActivity(library) {
    if (!library) this.cursor.pause();
    this.library = library;
  }
  get query() {
    return {
      vue: this.landing ? null : this.screen,
      jeu: this.library ? "repertoire" : "libre",
      ...this.cursor.query,
    };
  }
}
