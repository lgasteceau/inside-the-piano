import type { Nav } from "./visit";

// A stop is a location in the instrument, never a delay after impact.
// The published survey is a separate, silent reading of the same lesson.
export const sites = ["cordes", "chevalet", "table", "air"] as const;
export type Site = (typeof sites)[number];
export type Survey = "micros" | "frappes";

export function radiationFrom(q: URLSearchParams) {
  const table = q.get("parcours") === "apres" && q.get("etape") === "table";
  const view = q.get("mesure");
  const radiation: Site =
    (table ? sites.find((site) => site === q.get("rayonnement")) : null) ??
    "air";
  const survey: Survey | null =
    table &&
    q.get("plan") !== "detail" &&
    (view === "micros" || view === "frappes")
      ? view
      : null;
  return { radiation, survey };
}

export const inSection = (n: Nav) =>
  n.mode === "comprendre" &&
  n.after === "table" &&
  (n.reading === "coupe" || n.fallback);
export const measuring = (n: Nav) => inSection(n) && !!n.survey;
