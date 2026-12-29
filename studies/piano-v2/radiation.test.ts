import { describe, it, expect } from "vitest";
import { sectionAt, survey } from "./radiation-model";
import { measuring, sites } from "./radiation-state";
import { Visit, frameKey } from "./visit";
import { phases } from "./regulation";
import { resume, courseQuery } from "./discovery";

const route = "mode=comprendre&parcours=apres&etape=table";
const visit = (query = route) => new Visit(new URLSearchParams(query));

describe("Le trajet de la vibration", () => {
  it("garde les cordes sur le chevalet et la même flexion au pied de l’appui", () => {
    for (let i = 0; i <= 100; i++) {
      const s = sectionAt(i / 100);
      expect(s.bearing).toBe(126 + s.lift);
      expect(s.wire).toContain(`284 ${s.bearing}H368`);
      expect(s.top).toContain(`266 ${218 + s.lift}H398`);
      expect(s.face).toContain(`266 ${218 + s.lift}H398`);
      expect(s.air[0].y).toBeCloseTo(250 + s.lift, 8);
    }
    const zero = sectionAt(null);
    expect(zero.lift).toBe(0);
    expect(zero.air.every((row) => row.y === row.rest)).toBe(true);
  });
  it("fait osciller les points sans dérive ni croisement tandis que la compression avance", () => {
    const frames = Array.from({ length: 101 }, (_, i) => sectionAt(i / 100));
    const last = frames[100];
    expect(last.wire).toEqual(frames[0].wire);
    for (const [i, row] of last.air.entries()) {
      const motion = frames.slice(0, 100).map((s) => s.air[i].y - row.rest);
      expect(motion.reduce((sum, d) => sum + d, 0)).toBeCloseTo(0, 7);
      expect(motion.indexOf(Math.max(...motion))).toBe(i * 10);
      expect(row.y).toBeCloseTo(frames[0].air[i].y, 8);
      if (i)
        expect(frames.every((s) => s.air[i].y > s.air[i - 1].y)).toBe(true);
    }
  });
  it("conserve l’étape, la phase et le repère pendant un aller-retour en 3D", () => {
    const v = visit(`${route}&phase=tenue&rayonnement=chevalet`);
    v.follow("table", false);
    expect(frameKey(v.nav)).toBe("soundboard-do4");
    v.readSurvey("micros");
    expect(v.nav.survey).toBeNull();
    v.follow("table", true);
    expect(v.nav.radiation).toBe("chevalet");
    expect(v.clock.p).toBe(phases.held);
    expect(v.clock.live).toBe(false);
  });
});

describe("Une mesure indépendante de la coupe et de l’écoute", () => {
  it("restaure les quatre repères et les deux lectures de l’étude par lien ou reprise", () => {
    for (const site of sites)
      for (const key of ["micros", "frappes"] as const) {
        const v = visit(
          `${route}&phase=rebond&rayonnement=${site}&mesure=${key}&grand=1`,
        );
        expect(measuring(v.nav)).toBe(true);
        const q = courseQuery(v, false);
        const restored = visit("mode=observer");
        resume(restored, q);
        for (const actual of [v, restored, visit(q.toString())]) {
          expect(actual.nav).toMatchObject({
            after: "table",
            reading: "coupe",
            full: false,
            radiation: site,
            survey: key,
          });
          expect(actual.clock.p).toBe(phases.rebound);
          expect(actual.clock.sounding || actual.clock.live).toBe(false);
          actual.toggle("anatomie");
          expect(measuring(actual.nav)).toBe(false);
          actual.toggle("comprendre");
          expect(measuring(actual.nav)).toBe(true);
          actual.follow("etouffoir");
          expect(measuring(actual.nav)).toBe(false);
          expect(actual.query().has("mesure")).toBe(false);
          expect(actual.query().has("rayonnement")).toBe(false);
        }
      }
  });
  it("rejette les paramètres incohérents et respecte la priorité du plan 3D", () => {
    const unknown = visit(`${route}&rayonnement=toString&mesure=inconnue`);
    expect(unknown.nav).toMatchObject({ survey: null, radiation: "air" });
    for (const path of [
      "mode=comprendre&parcours=pedale",
      `${route}&plan=detail`,
      "mode=comprendre&parcours=apres&etape=chevalet",
    ]) {
      const v = visit(`${path}&mesure=micros`);
      expect(v.nav.survey).toBeNull();
      v.readSurvey("frappes");
      expect(v.query().has("mesure")).toBe(false);
    }
  });
  it("partage la mesure en coupe même depuis un lien de détail sans WebGL", () => {
    const v = visit(`${route}&plan=detail&diagramme=1`);
    v.readSurvey("micros");
    expect(v.query().get("plan")).toBe("coupe");
    expect(measuring(visit(v.query().toString()).nav)).toBe(true);
  });
  it("ne présente pas les écarts entre nuances comme un écart entre deux micros", () => {
    expect(survey.micros.source).toBe("6a et 6d");
    expect(survey.micros.rows[1]).toContain("0 à 1 dB");
    expect(survey.frappes.source).toBe("5a et 5d");
    expect(survey.frappes.rows[1]).toContain("16 dB");
  });
});
