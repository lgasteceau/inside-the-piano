import { describe, it, expect } from "vitest";
import {
  entry,
  courseQuery,
  courses,
  resume,
  currentCourse,
  questionFor,
  previewQuery,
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
it("reprend les registres sans état sonore ou phase du Do4", () => {
  const q = params(
    "mode=comprendre&parcours=registres&registre=macro&note=C3&inclinaison=55&loupe=1&masse=10&epingle=A5",
  );
  const v = new Visit(q);
  expect(v.nav.strings).toMatchObject({
    view: 1,
    active: { id: "C3" },
    angle: 55,
    zoom: true,
    mass: 10,
    pin: { id: "A5" },
  });
  const copy = new Visit(params(""));
  resume(copy, courseQuery(v, false));
  expect(copy.nav.strings).toEqual(v.nav.strings);
  copy.toggle("anatomie");
  copy.part("strings");
  copy.toggle("comprendre");
  expect(currentCourse(copy).id).toBe("registres");
  copy.openLesson();
  expect(currentCourse(copy).id).toBe("apres");
  copy.choosePedal();
  copy.clock.setPedal(true);
  copy.chooseRegisters();
  expect(copy.clock.pedal || copy.clock.sounding || copy.clock.live).toBe(
    false,
  );
  expect(courseQuery(copy, false).has("phase")).toBe(false);
});
it("borne les réglages partagés", () => {
  const v = new Visit(
    params(
      "mode=comprendre&parcours=registres&registre=x&note=X&inclinaison=125&loupe=1&masse=-1&grand=1",
    ),
  );
  expect(v.nav.strings).toMatchObject({
    view: 0,
    active: { id: "A0" },
    angle: 14,
    zoom: false,
    mass: 5,
  });
  expect(v.nav.full).toBe(false);
});
it("restaure la sélection, la loupe et les calques après le détour par le modèle D", () => {
  const v = new Visit(
    params(
      "mode=comprendre&parcours=registres&registre=macro&note=C3&inclinaison=42&loupe=1&epingle=A5&masse=20",
    ),
  );
  v.patch({ piece: "board", masks: [0, 2, 0, 1, 0, 0, 0, 0, 0], macro: true });
  const previous = v.nav;
  v.showStrings();
  expect(v.nav).toMatchObject({
    mode: "anatomie",
    isolated: true,
    piece: "strings",
    macro: false,
  });
  v.part("frame");
  v.layer(3, 2);
  v.chooseRegisters();
  expect(v.nav).toMatchObject({
    mode: "comprendre",
    registers: true,
    strings: previous.strings,
    isolated: false,
    macro: true,
    piece: "board",
    masks: previous.masks,
  });
});
it("ne force pas une scène isolée en mode de secours", () => {
  const v = new Visit(params("mode=comprendre&parcours=registres&diagramme=1"));
  v.showStrings();
  expect(v.nav.isolated).toBe(false);
  v.toggle("comprendre");
  expect(v.nav.registers).toBe(true);
});

describe("La répétition", () => {
  it.each([
    ["tenue", 0],
    ["retour", 0.4],
    ["frappe", null],
  ] as const)(
    "reprend la pose compatible de %s sans jouer",
    (phase, amount) => {
      const v = new Visit(
        params(
          "mode=comprendre&parcours=geste&plan=detail&detail=escape&phase=" +
            phase,
        ),
      );
      const pose = v.clock.p;
      v.chooseRepetition(true);
      expect(v.nav.preparation).toBe(amount);
      expect(currentCourse(v).id).toBe("repetition");
      expect(v.clock.live).toBe(false);
      v.patch({ preparation: 0.45 });
      const saved = courseQuery(v, false);
      const restored = new Visit(saved);
      expect(restored.nav.preparation).toBe(0.45);
      expect(restored.clock.p).toBe(pose);
      v.chooseCourse(false);
      expect(v.nav.detail).toBe("escape");
      expect(v.clock.p).toBe(pose);
      expect(v.nav.preparation).toBeNull();
      expect(v.clock.sounding).toBeFalsy();
    },
  );
  it("écarte une position invalide et retrouve le choix par Observer", () => {
    const v = new Visit(
      params("mode=comprendre&parcours=repetition&remontee=1.5"),
    );
    expect(v.nav.preparation).toBeNull();
    v.toggle("observer");
    resume(v, params("parcours=repetition&remontee=0.1&phase=retour"));
    expect(v.nav.preparation).toBe(0.1);
    expect(v.clock.live).toBe(false);
  });
});

it("partage et reprend le schéma de répétition sans imposer le mode sans WebGL", () => {
  const q = params(
    "mode=comprendre&parcours=repetition&comparatif=1&remontee=0.45",
  );
  const v = new Visit(q);
  expect(v.nav.comparative).toBe(true);
  expect(v.nav.fallback).toBe(false);
  const saved = courseQuery(v, false);
  expect(saved.get("comparatif")).toBe("1");
  v.chooseCourse(false);
  expect(courseQuery(v, false).has("comparatif")).toBe(false);
  expect(v.nav.comparative).toBe(false);
  resume(v, saved);
  expect(v.nav.comparative).toBe(true);
  expect(v.nav.preparation).toBe(0.45);
  expect(v.nav.fallback).toBe(false);
});

describe("Repères entre les cinq expériences", () => {
  const pedals = courses[2];
  it.each(courses)("rappelle le parcours $name et sa question", (course) => {
    const v = new Visit(params("mode=comprendre&son=0"));
    course.open(v);
    expect(currentCourse(v)).toBe(course);
    expect(questionFor(v)).toBe(
      course === pedals ? "Pourquoi le son persiste-t-il ?" : course.question,
    );
    expect(v.clock.live).toBe(false);
    expect(v.clock.muted).toBe(true);
  });

  it("retrouve la dernière pédale et sa pose, les liens explicites restent prioritaires", () => {
    const v = new Visit(
      params(
        "mode=comprendre&parcours=pedale&cote=centre&centre=1&retenues=C4,E4",
      ),
    );
    const pose = v.nav.sostenuto;
    expect(pose.caught).toEqual([60, 64]);
    v.chooseRegisters();
    expect(courseQuery(v, false).has("cote")).toBe(false);
    pedals.open(v);
    expect(v.nav.pedalView).toBe("sostenuto");
    expect(v.nav.sostenuto).toEqual(pose);
    expect(questionFor(v)).toMatch(/prolonger une note/);
    v.chooseCourse(false);
    resume(v, params("parcours=pedale&cote=gauche"));
    expect(questionFor(v)).toBe("Où frappe le marteau ?");
    v.chooseCourse(true);
    v.choosePedal();
    expect(v.nav.pedalView).toBe("forte");
    expect(v.fromDamper).toBe(false);
    expect(v.clock.sounding).toBeFalsy();
  });

  it("revient de la forte à la même étape, sans maintenir la pédale ni attaquer le Do4", () => {
    const v = new Visit(
      params(
        "mode=comprendre&parcours=apres&etape=etouffoir&phase=tenue&son=0",
      ),
    );
    const { reading, detail } = v.nav;
    const { p, rate } = v.clock;
    expect(p).toBeGreaterThan(0);
    v.choosePedal();
    expect(v.fromDamper).toBe(true);
    v.clock.setPedal(true);
    v.chooseCourse(true);
    expect(v.fromDamper).toBe(false);
    expect(v.nav).toMatchObject({
      after: "etouffoir",
      sustain: false,
      reading,
      detail,
    });
    expect(v.clock).toMatchObject({
      p,
      rate,
      muted: true,
      pedal: false,
      live: false,
      sounding: false,
    });
  });

  it("actualise la question avec la vue des cordes sans perdre la note choisie", () => {
    const v = new Visit(params("mode=comprendre&parcours=registres&note=C3"));
    for (const [view, at] of [
      [1, /loupe/],
      [2, /hauteur/],
      [3, /passent les cordes/],
    ] as const) {
      v.editStrings({ view });
      expect(questionFor(v)).toMatch(at);
      expect(v.nav.strings.active.id).toBe("C3");
    }
    v.chooseCourse(false);
    expect(questionFor(v)).toBe(courses[0].question);
  });
});

describe("Étude locale des feutres", () => {
  const open = (query: string, host = "127.0.0.1") =>
    new Visit(previewQuery(params(query), host));
  it("conserve C dans les quatre modes sans ouvrir l’étude", () => {
    for (const mode of ["observer", "anatomie", "comprendre", "jouer"]) {
      const v = open(`mode=${mode}&rendu=C`);
      expect(v.compareFelts).toBe(false);
      expect(v.rendering.getState()).toBe("C");
    }
  });
  it("préserve les liens locaux du témoin et la comparaison explicite", () => {
    for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
      for (const [query, look] of [
        ["etude=feutres", "C"],
        ["rendu=B", "B"],
        ["rendu=interieur", "A"],
        ["rendu=A", "A"],
      ]) {
        const v = open(query, host);
        expect(v.compareFelts).toBe(true);
        expect(v.rendering.getState()).toBe(look);
      }
    }
  });
  it("ne transporte ni les choix ni le sélecteur hors de la prévisualisation locale", () => {
    const v = open(
      "mode=comprendre&parcours=geste&etude=feutres&rendu=A",
      "preview.example",
    );
    expect(v.nav.mode).toBe("comprendre");
    expect(v.compareFelts).toBe(false);
    expect(v.rendering.getState()).toBe("C");
    expect(v.query().has("rendu")).toBe(false);
  });
});
