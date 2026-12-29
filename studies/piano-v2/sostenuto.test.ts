import { describe, expect, it } from "vitest";
import { noteHasDamper, stringCount } from "../../src/types/piano";
import {
  courseQuery,
  courses,
  currentCourse,
  entry,
  resume,
} from "./discovery";
import {
  changePose,
  damperAt,
  sampleKeys,
  sostenutoFrom,
  writeSostenuto,
  type SostenutoAction,
  type SostenutoPose,
} from "./sostenuto-state";
import { Visit } from "./visit";

const route = "mode=comprendre&parcours=pedale&cote=centre";
const params = (s = "") => new URLSearchParams(route + s);
const rest = sostenutoFrom(params());
const play = (...actions: SostenutoAction[]) =>
  actions.reduce(changePose, rest);

describe("Sostenuto · l’ordre des gestes", () => {
  it("isole trois notes équipées et une note de l’extrême aigu sur le plan de la visite", () => {
    expect(sampleKeys.map(noteHasDamper)).toEqual([true, true, true, false]);
    expect(sampleKeys.map(stringCount)).toEqual([3, 3, 3, 3]);
  });
  it("distingue le pied levé du pied posé avant toute note", () => {
    expect(rest.caught).toBeNull();
    expect(play("pedal").caught).toEqual([]);
    const p = play("pedal", 60, 60);
    expect(p).toEqual({ fingers: [], caught: [], returned: [60] });
    expect(damperAt(p, 60)).toBe("rest");
    expect(damperAt(p, 60, true)).toBe("collective");
    expect(play(60, 60, "pedal").caught).toEqual([]);
  });
  it("retient plusieurs notes, laisse retomber la suivante et tolère les frappes répétées", () => {
    const p = play(64, 60, "pedal", "release", 67, 67, 60, 60);
    expect(p.caught).toEqual([60, 64]);
    expect(p.returned).toEqual([67]);
    expect(sampleKeys.map((k) => damperAt(p, k))).toEqual([
      "caught",
      "caught",
      "rest",
      "absent",
    ]);
    expect(sampleKeys.map((k) => damperAt(p, k, true))).toEqual([
      "collective",
      "collective",
      "collective",
      "absent",
    ]);
    expect(changePose(p, "pedal")).toEqual(rest);
  });
  it("en relevant le pied, garde les étouffoirs de toutes les touches encore enfoncées", () => {
    const p = play(60, 64, "pedal", 60, 67, "pedal");
    expect(p).toEqual({ fingers: [64, 67], caught: null, returned: [] });
    expect(sampleKeys.map((k) => damperAt(p, k))).toEqual([
      "rest",
      "finger",
      "finger",
      "absent",
    ]);
    expect(changePose(p, "pedal").caught).toEqual([64, 67]);
    expect(changePose(p, "release")).toEqual(rest);
  });
  it("laisse le Do7 hors des deux levées dans les deux ordres", () => {
    for (const p of [
      play(96, "pedal"),
      play("pedal", 96),
      play(96, 60, "pedal", "release"),
    ]) {
      expect(p.caught).not.toContain(96);
      expect(p.returned).not.toContain(96);
      expect(damperAt(p, 96)).toBe("absent");
      expect(damperAt(p, 96, true)).toBe("absent");
    }
  });
  it("vérifie toutes les transitions atteignables et le retour à zéro depuis chacune", () => {
    const actions: SostenutoAction[] = [
      ...sampleKeys,
      "pedal",
      "release",
      "reset",
    ];
    const states = new Map<string, SostenutoPose>();
    const add = (pose: SostenutoPose) => states.set(JSON.stringify(pose), pose);
    add(rest);
    for (const p of states.values()) {
      const q = params();
      writeSostenuto(q, p);
      expect(sostenutoFrom(q)).toEqual(p);
      expect(changePose(p, "reset")).toEqual(rest);
      for (const action of actions) {
        const next = changePose(p, action);
        if (action === "pedal") {
          expect(next.fingers).toEqual(p.fingers);
          expect(next.caught).toEqual(
            p.caught === null ? p.fingers.filter(noteHasDamper) : null,
          );
          expect(next.returned).toEqual([]);
        } else if (action !== "reset") {
          expect(next.caught).toEqual(p.caught);
          expect(next.fingers).toEqual(
            action === "release"
              ? []
              : sampleKeys.filter((k) =>
                  k === action ? !p.fingers.includes(k) : p.fingers.includes(k),
                ),
          );
        }
        for (const k of sampleKeys) {
          const equipped = noteHasDamper(k);
          const held = next.fingers.includes(k);
          const caught = next.caught?.includes(k);
          const state = damperAt(next, k);
          const forte = damperAt(next, k, true);
          expect(state === "finger" || state === "caught").toBe(
            equipped && (held || !!caught),
          );
          expect(forte === "finger" || forte === "collective").toBe(
            equipped && (held || next.caught !== null),
          );
          if (next.returned.includes(k)) {
            expect(state).toBe("rest");
            expect(forte).toBe("collective");
          }
        }
        add(next);
      }
    }
    // Foot up: 16 sets of fingers. Foot down: 5 states per fitted note
    // (idle, finger, caught with or without finger, returned) and 2 for C7.
    expect(states.size).toBe(16 + 5 ** 3 * 2);
  });
});

describe("Sostenuto · visite et partage", () => {
  it("préserve les anciens liens et rejette les états incohérents", () => {
    for (const path of [
      "parcours=pedale",
      "parcours=pedale&cote=x",
      "parcours=geste&cote=centre",
      "parcours=apres&centre=1",
    ])
      expect(new Visit(new URLSearchParams(path)).nav.pedalView).toBe("forte");
    expect(
      sostenutoFrom(
        params(
          "&touches=G4,G4,x&centre=1&retenues=C7,C4,C4,G9&revenus=E4,C4,C7,G4",
        ),
      ),
    ).toEqual({ fingers: [67], caught: [60], returned: [64] });
    expect(sostenutoFrom(params("&centre=2&retenues=E4&revenus=C4"))).toEqual(
      rest,
    );
  });
  it("partage et reprend les poses sans lancer le Do4 ou activer la pédale forte", () => {
    const v = new Visit(params("&grand=1&phase=tenue&plan=piano&son=0"));
    for (const a of [64, 60, "pedal", "release", 67, 67, 96] as const)
      v.moveSostenuto(a);
    const q = courseQuery(v, false, true);
    expect(q.get("retenues")).toBe("C4,E4");
    expect(q.get("son")).toBe("0");
    for (const field of [
      "plan",
      "phase",
      "cadre",
      "grand",
      "touche",
      "decalage",
    ])
      expect(q.has(field)).toBe(false);
    const restored = new Visit(new URLSearchParams("mode=anatomie"));
    resume(restored, q);
    for (const x of [
      new Visit(q),
      restored,
      new Visit(entry(new URLSearchParams("mode=comprendre"), q).q),
    ]) {
      expect(x.nav.sostenuto).toEqual({
        fingers: [96],
        caught: [60, 64],
        returned: [67],
      });
      expect(x.nav.pedalView).toBe("sostenuto");
      expect(x.clock.p).toBe(0);
      expect(
        x.clock.pedal || x.clock.live || x.clock.sounding || x.nav.full,
      ).toBe(false);
    }
  });
  it("conserve la pose muette par onglet et les réglages indépendants de chaque pédale", () => {
    const v = new Visit(
      new URLSearchParams("mode=comprendre&parcours=pedale&plan=piano"),
    );
    v.clock.setPedal(true);
    v.choosePedal("sostenuto");
    v.moveSostenuto(60);
    v.moveSostenuto("pedal");
    expect(v.clock.pedal).toBe(false);
    const held = v.nav.sostenuto;
    for (const mode of ["anatomie", "observer"] as const) {
      v.toggle(mode);
      v.moveSostenuto("reset");
      v.toggle("comprendre");
      expect(v.nav.sostenuto).toEqual(held);
    }
    v.choosePedal("soft");
    v.editShift({ key: "A0", instant: "rebond" });
    v.choosePedal("sostenuto");
    v.moveSostenuto("release");
    expect(v.nav.sostenuto.caught).toEqual([60]);
    v.choosePedal();
    expect(v.query().get("plan")).toBe("piano");
    expect(v.query().has("centre")).toBe(false);
    v.choosePedal("soft");
    expect(v.nav.shift).toMatchObject({ key: "A0", instant: "rebond" });
    for (const course of courses) {
      v.choosePedal("sostenuto");
      course.open(v);
      expect(currentCourse(v)).toBe(course);
      expect(v.nav.pedalView === "sostenuto").toBe(course.id === "pedale");
      expect(v.clock.pedal || v.clock.live || v.clock.sounding).toBe(false);
    }
  });
});
