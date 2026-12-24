import { notes, type Note } from "./scale";
export const modes = ["longueurs", "macro", "experience", "piano"];
export const registerFields = [
  "registre",
  "note",
  "masse",
  "inclinaison",
  "loupe",
  "epingle",
  "ordre",
];
export function registersFrom(q: URLSearchParams) {
  const note = (key: string) => notes.find((n) => n.id === q.get(key));
  const angle = Number(q.get("inclinaison")),
    mass = Number(q.get("masse"));
  const view = Math.max(
    0,
    modes.indexOf(q.get("registre") ?? q.get("vue") ?? ""),
  );
  return {
    view,
    active: note("note") ?? notes[0],
    mass: [5, 10, 20].includes(mass) ? mass : 5,
    angle:
      q.has("inclinaison") &&
      Number.isInteger(angle) &&
      angle >= 0 &&
      angle <= 90
        ? angle
        : 14,
    zoom: view === 1 && q.get("loupe") === "1",
    pin: (note("epingle") ?? null) as Note | null,
    flip: q.get("ordre") === "inverse",
  };
}
export type Registers = ReturnType<typeof registersFrom>;
export function writeRegisters(q: URLSearchParams, s: Registers) {
  q.set("parcours", "registres");
  q.set("registre", modes[s.view]);
  q.set("note", s.active.id);
  if (s.angle !== 14) q.set("inclinaison", String(s.angle));
  if (s.zoom) q.set("loupe", "1");
  if (s.mass !== 5) q.set("masse", String(s.mass));
  if (s.pin) {
    q.set("epingle", s.pin.id);
    if (s.flip) q.set("ordre", "inverse");
  }
}
