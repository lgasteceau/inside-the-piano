import { describe, expect, it } from "vitest";
import { scalePlan } from "../grand-d/layout";
import {
  courseQuery,
  currentCourse,
  entry,
  resume,
  courses,
} from "./discovery";
import { examples, softFrom, type SoftPose } from "./soft-state";
import { contactMap, halfStrip, travel } from "./una-corda";
import { Visit } from "./visit";

const route = "mode=comprendre&parcours=pedale&cote=gauche";
const params = (s: string) => new URLSearchParams(s);
const pedal = (s = "") => new Visit(params(route + s));

describe("Pédale douce · coupe de face", () => {
  it.each([
    ["A0", [0], [0]],
    ["C3", [-1.65, 1.65], [-1.65, 1.65]],
    ["C4", [-3.3, 0, 3.3], [0, 3.3]],
    ["A5", [-3.3, 0, 3.3], [0, 3.3]],
  ] as const)(
    "garde les fils du %s fixes et change de zone sur le feutre",
    (key, normal, shifted) => {
      const pose: SoftPose = { key, down: false, instant: "frappe" };
      const up = contactMap(pose),
        down = contactMap({ ...pose, down: true });
      expect(up.wires.map((w) => w.x)).toEqual(normal);
      expect(down.wires.map((w) => w.x)).toEqual(normal);
      expect(up.count).toBe(normal.length);
      expect(down.wires.filter((w) => w.touching).map((w) => w.x)).toEqual(
        shifted,
      );
      expect(down.count).toBe(shifted.length);
      expect(down.offset - up.offset).toBeCloseTo(1.65);
      for (const wire of down.wires.filter((w) => w.touching)) {
        expect(wire.onFelt).toBeCloseTo(wire.x - travel);
        for (const mark of up.wires)
          expect(Math.abs(mark.onFelt - wire.onFelt)).toBeGreaterThan(1.6);
      }
      for (const instant of ["repos", "rebond"] as const) {
        const other = contactMap({ ...pose, down: true, instant });
        expect(other.atStrike).toBe(shifted.length);
        expect(other.count).toBe(0);
      }
    },
  );
  it("laisse une marge à chaque bord de la bande, même pour les fils obliques et les voisins du modèle D", () => {
    const plan = scalePlan();
    for (const note of examples) {
      const n = note.midi - 21;
      for (const down of [true, false]) {
        const view = contactMap({ key: note.id, down, instant: "frappe" });
        for (const wire of view.wires) {
          const margin = halfStrip - Math.abs(wire.onFelt);
          if (wire.touching) expect(margin - view.rx).toBeGreaterThan(0.1);
          else expect(margin + view.rx).toBeLessThan(-0.1);
        }
        for (const other of [plan[n - 1], plan[n + 1]].filter(Boolean))
          for (const { dx } of other.voices)
            expect(
              Math.abs(other.x + dx - plan[n].x - view.offset) -
                other.r * Math.hypot(1, other.slope),
            ).toBeGreaterThan(5);
      }
    }
  });
});
describe("Pédales · partage, reprises et retours", () => {
  it("n’interprète aucun ancien lien comme une demande de pédale douce", () => {
    for (const s of [
      "mode=comprendre&parcours=pedale",
      "mode=comprendre&parcours=geste&cote=gauche",
      "mode=comprendre&parcours=pedale&cote=x",
    ])
      expect(new Visit(params(s)).nav.pedalView).toBe("forte");
    expect(
      softFrom(params("touche=F9&instant=toString&decalage=inconnu")),
    ).toEqual({ key: "C4", instant: "frappe", down: true });
  });
  it("restaure la pose, jamais une commande Do4 ni le plein écran", () => {
    const v = pedal("&grand=1&son=0&phase=tenue&plan=piano");
    expect(v.nav.full).toBe(false);
    for (const { id: key } of examples)
      for (const instant of ["repos", "frappe", "rebond"] as const)
        for (const down of [true, false]) {
          const pose = { key, down, instant };
          v.editShift(pose);
          const q = courseQuery(v, false, true);
          expect(q.has("plan") || q.has("phase") || q.has("cadre")).toBe(false);
          expect(q.get("son")).toBe("0");
          const via = new Visit(params(""));
          resume(via, q);
          for (const x of [
            new Visit(q),
            via,
            new Visit(entry(params("mode=comprendre"), q).q),
          ]) {
            expect(x.nav.pedalView).toBe("soft");
            expect(x.nav.shift).toEqual(pose);
            expect(x.clock.p).toBe(0);
            expect(x.clock.sounding || x.clock.pedal || x.clock.live).toBe(
              false,
            );
          }
        }
  });
  it("retrouve le même plan de la pédale forte, sans pied, sans touche ni note", () => {
    const v = new Visit(params("mode=comprendre&parcours=pedale&plan=piano"));
    v.clock.setPedal(true);
    v.choosePedal("soft");
    expect(v.clock.pedal).toBe(false);
    v.editShift({ key: "C3", instant: "rebond" });
    v.toggle("anatomie");
    v.editShift({ key: "A0" });
    v.toggle("comprendre");
    expect(v.nav.shift.key).toBe("C3");
    v.choosePedal();
    expect(courseQuery(v, false).get("plan")).toBe("piano");
    expect(courseQuery(v, false).has("cote")).toBe(false);
    v.choosePedal("soft");
    expect(v.nav.shift).toMatchObject({ key: "C3", instant: "rebond" });
    for (const c of courses) {
      v.choosePedal("soft");
      c.open(v);
      expect(currentCourse(v)).toBe(c);
      expect(v.nav.pedalView).toBe(c.id === "pedale" ? "soft" : "forte");
      expect(v.clock.pedal || v.clock.sounding || v.clock.live).toBe(false);
    }
  });
});
