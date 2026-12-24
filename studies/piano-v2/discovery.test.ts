import { describe, it, expect } from "vitest";
import {
  entry,
  courseQuery,
  courses,
  resume,
  currentCourse,
} from "./discovery";
import { Visit } from "./visit";
const params = (s: string) => new URLSearchParams(s);
describe("Reprise des parcours", () => {
  const stored = params(
    "parcours=apres&etape=cordes&phase=tenue&plan=detail&vitesse=reel",
  );
  it("propose l’accueil à la première visite et sur demande", () => {
    expect(entry(params("mode=comprendre"), null).welcome).toBe(true);
    expect(
      entry(params("mode=comprendre&visite=premiere"), stored).welcome,
    ).toBe(true);
  });
  it("laisse les liens directs prioritaires", () => {
    const { q, welcome } = entry(
      params("mode=comprendre&phase=frappe&visite=premiere"),
      stored,
    );
    expect(welcome).toBe(false);
    expect(q.has("parcours")).toBe(false);
    expect(new Visit(q).clock.p).toBe(0.44);
  });
  it("partage explicitement le geste au repos", () => {
    const v = new Visit(params("mode=comprendre"));
    expect(courseQuery(v, false).get("parcours")).toBe("geste");
    expect(courseQuery(v, true).has("parcours")).toBe(false);
  });
  it.each([
    stored,
    params("parcours=geste&phase=echappement&plan=detail&detail=escape"),
    params("parcours=pedale&plan=piano"),
  ])("retrouve le même cadrage par Observer et par Comprendre · %#", (q) => {
    const direct = new Visit(entry(params("mode=comprendre"), q).q);
    const via = new Visit(params(""));
    resume(via, q);
    for (const key of [
      "after",
      "reading",
      "detail",
      "sustain",
      "panorama",
    ] as const)
      expect(via.nav[key]).toBe(direct.nav[key]);
    expect(via.clock.p).toBe(direct.clock.p);
    expect(via.clock.rate).toBe(direct.clock.rate);
    expect(via.clock.sounding || via.clock.pedal).toBe(false);
  });
  it("chaque entrée du catalogue ouvre un seul parcours", () => {
    const v = new Visit(params(""));
    for (const c of courses) {
      c.open(v);
      expect(currentCourse(v)).toBe(c);
      expect(courses.filter((x) => x.active(v))).toHaveLength(1);
    }
  });
});
