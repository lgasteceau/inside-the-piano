import { phaseFrom } from "./course";
import { stops } from "./trail";
import type { Visit } from "./visit";

const params = new URLSearchParams(location.search);
const requested = params.get("selecteur");
export const variant =
  requested === "d2" || requested === "d3" ? requested : "d1";
export const six = params.get("simulation") === "6";
const key = `inside-piano.discovery.d2.${six ? 6 : 3}`;
const keys = ["parcours", "etape", "plan", "detail", "phase", "vitesse"];
const direct = [...keys, "cadre", "grand", "temoin", "capture"].some((k) =>
  params.has(k),
);
const replay = params.get("visite") === "premiere";
function recall() {
  try {
    return new URLSearchParams(localStorage.getItem(key) ?? "");
  } catch {
    return new URLSearchParams();
  }
}
export const initial = new URLSearchParams(params);
const saved = recall();
export const welcome =
  variant === "d2" && !direct && (replay || !saved.has("parcours"));
if (
  variant === "d2" &&
  !direct &&
  !welcome &&
  params.get("mode") === "comprendre"
) {
  for (const k of keys) {
    const value = saved.get(k);
    if (value) initial.set(k, value);
  }
}
export function lesson(v: Visit) {
  return v.nav.sustain ? "pedale" : v.nav.after ? "apres" : "geste";
}
export function remember(v: Visit) {
  if (variant !== "d2" || v.nav.mode !== "comprendre" || v.clock.live) return;
  const q = v.query(),
    data = new URLSearchParams();
  for (const k of keys) {
    const value = q.get(k);
    if (value) data.set(k, value);
  }
  data.set("parcours", lesson(v));
  try {
    localStorage.setItem(key, data.toString());
  } catch {
    /* Storage is optional. */
  }
}
export function studyQuery(v: Visit, landing: boolean, camera = false) {
  const q = landing
    ? new URLSearchParams("mode=comprendre&visite=premiere")
    : v.query(camera);
  q.set("selecteur", variant);
  if (six) q.set("simulation", "6");
  if (!landing && v.nav.mode === "comprendre") q.set("parcours", lesson(v));
  return q;
}
export function resume(v: Visit) {
  const q = recall();
  if (q.get("parcours") === "pedale") v.choosePedal();
  else {
    v.toggle("comprendre");
    if (q.get("parcours") === "apres")
      v.follow(stops.find((k) => k === q.get("etape")) ?? "marteau");
    if (q.has("phase")) void v.clock.seek(phaseFrom(q.get("phase")));
  }
}
