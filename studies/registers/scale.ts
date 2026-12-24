// Stulov (2008), table 1. Millimetres, grams per metre and newtons per string.
// The two individual winding diameters for A0 are NOT specified.
export const notes = [
  {
    id: "A0",
    name: "La0",
    midi: 21,
    count: 1,
    length: 1239.2,
    core: 1.5,
    wrap: 3.7,
    mass: 290.6,
    tension: 1350,
    kind: "Double filage",
    why: "Deux couches de cuivre alourdissent la corde. Pour le même grave, un fil de 5 g/m sous cette tension devrait mesurer 9,45 m dans le modèle idéal.",
  },
  {
    id: "C3",
    name: "Do3",
    midi: 48,
    count: 2,
    length: 1007.4,
    core: 0.975,
    wrap: 0.2,
    mass: 10.8,
    tension: 747,
    kind: "Filage simple",
    why: "Chaque âme en acier porte une couche de cuivre. Ces deux cordes visent la même note, même si elles s’appuient déjà sur le chevalet des aigus.",
  },
  {
    id: "A5",
    name: "La5",
    midi: 81,
    count: 3,
    length: 208.3,
    core: 0.9,
    wrap: 0,
    mass: 5,
    tension: 672,
    kind: "Acier nu",
    why: "Un marteau frappe trois fils d’acier à l’unisson. Leur nombre change le timbre, sans tripler la fréquence. La longueur vibrante ne dépasse guère 20 cm.",
  },
] as const;
export type Note = (typeof notes)[number];
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const ideal = (mass: number) =>
  Math.sqrt((672 * 1000) / mass) / (2 * 0.2083);
export const fmt = (n: number, digits = 1) =>
  n.toLocaleString("fr-FR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
export function wave(midi: number, x: number, seconds: number) {
  if (x <= 0 || x >= 1 || seconds <= 0 || seconds >= 8) return 0;
  return (
    Math.sin(Math.PI * x) *
    Math.sin(2 * Math.PI * cycles(hz(midi), seconds)) *
    Math.min(1, seconds * 6, (8 - seconds) * 4)
  );
}
export function pair(pin: Note | null, active: Note, flip: boolean) {
  const both = pin && pin !== active ? [pin, active] : [active];
  return flip ? both.reverse() : both;
}
export const cycles = (frequency: number, seconds: number) =>
  (frequency * seconds) / 220;
export function profile(frequency: number, seconds: number) {
  const displacement = 24 * Math.cos(2 * Math.PI * cycles(frequency, seconds));
  return Array.from(
    { length: 81 },
    (_, i) =>
      (i ? "L" : "M") +
      (10 + i * 5) +
      " " +
      (32 - displacement * Math.sin((Math.PI * i) / 80)).toFixed(2),
  ).join("");
}
