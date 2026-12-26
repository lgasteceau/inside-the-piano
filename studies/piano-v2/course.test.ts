import { describe, expect, it, vi } from "vitest";
import { blend, cameraPose, surface } from "./camera";
import { type Engine, Playback } from "./clock";
import {
  advance,
  configurations,
  fromPosition,
  lesson,
  phaseFrom,
  phasesLink,
  position,
  stepIndex,
} from "./course";
import { casing, interiorVisibility } from "./layers";
import { course, note, phases, sample } from "./regulation";
import { frameKey, navFrom, Visit } from "./visit";

function session(input = "") {
  const audio = {
    initializeAudio: vi.fn<Engine["initializeAudio"]>(async () => {}),
    attackNote: vi.fn<Engine["attackNote"]>(async () => {}),
    releaseNote: vi.fn<Engine["releaseNote"]>(() => {}),
    stopAllNotes: vi.fn<Engine["stopAllNotes"]>(() => {}),
    setAudioPreferences: vi.fn<Engine["setAudioPreferences"]>(() => {}),
  };
  const clock = new Playback(audio);
  return { v: new Visit(new URLSearchParams(input), clock), audio, clock };
}

describe("Le geste du Do4", () => {
  it("décrit les huit arrêts, avec le contact de l’étouffoir dans le dernier retour", () => {
    expect(note).toBe(60);
    expect(course.voices).toHaveLength(3);
    expect(lesson.map((e) => e.at)).toEqual([
      0, 0.21, 0.34, 0.44, 0.54, 0.65, 0.79, 1,
    ]);
    expect(stepIndex(phases.damped - 0.001)).toBe(6);
    expect(stepIndex(phases.damped)).toBe(7);
    expect(sample(phases.damped).lifter).toBe(0);
    expect(sample(phases.escapement).gap).toBeCloseTo(1.5, 5);
    expect(sample(0.41).clearance).toBeGreaterThan(0);
    expect(sample(phases.strike).gap).toBeCloseTo(0, 6);
    expect(sample(phases.held).gap).toBeCloseTo(15, 5);
    expect(sample(phases.held).lifter).toBeGreaterThan(0);
  });
  it("affecte la même place à chaque concept sur la frise", () => {
    for (const [i, s] of lesson.entries()) {
      expect(position(s.at)).toBe(i);
      expect(fromPosition(i)).toBeCloseTo(s.at, 10);
      expect(stepIndex(s.at)).toBe(i);
      expect(advance(s.at, 1)).toBe(lesson[Math.min(7, i + 1)].at);
      expect(advance(s.at, -1)).toBe(lesson[Math.max(0, i - 1)].at);
    }
    for (let i = 0; i <= 1000; i++) {
      const p = i / 1000;
      expect(fromPosition(position(p))).toBeCloseTo(p, 10);
      expect(phaseFrom(phasesLink(p))).toBeCloseTo(p, 7);
    }
  });
  it("retrouve le jalon adjacent même entre deux phases", () => {
    expect(advance(0.412, 1)).toBe(0.44);
    expect(advance(0.412, -1)).toBe(0.34);
    expect(advance(0.93, -1)).toBe(0.79);
    expect(advance(0.93, 1)).toBe(1);
  });
  it("ne lance ni l’échantillon direct ni une seconde attaque en revenant", async () => {
    const { v, audio } = session("mode=comprendre&phase=echappement");
    expect(audio.initializeAudio).not.toHaveBeenCalled();
    await v.step(1);
    await v.go(0.44, true);
    await v.step(1);
    await v.step(1);
    expect(audio.attackNote).toHaveBeenCalledExactlyOnceWith(60, 0.72);
    expect(v.clock.sounding).toBe(true);
    await v.step(1);
    await v.step(1);
    expect(audio.releaseNote).toHaveBeenCalledExactlyOnceWith(60);
    await v.step(-1);
    await v.go(0.44, true);
    expect(audio.attackNote).toHaveBeenCalledTimes(1);
  });
  it("arrête la note et préserve le geste et la vitesse au changement de mode", async () => {
    const { v, audio, clock } = session();
    expect(clock.rate).toBe("real");
    v.toggle("comprendre");
    expect(clock.rate).toBe("slow");
    v.read("detail", "escape");
    await v.go(0.44, true);
    const pose = clock.pose;
    v.toggle("observer");
    expect(audio.releaseNote).toHaveBeenCalledTimes(1);
    expect(clock.rate).toBe("real");
    expect(clock.pose).toEqual(pose);
    expect(clock.live).toBe(false);
    v.toggle("comprendre");
    expect(clock.rate).toBe("slow");
    expect(v.nav.detail).toBe("escape");
    expect(clock.pose).toEqual(pose);
    clock.setRate("real");
    v.toggle("observer");
    v.toggle("comprendre");
    expect(clock.rate).toBe("real");
  });
  it("rend le montage éclaté au piano avant toute frappe", async () => {
    const { v, clock } = session("configuration=eclate&son=0");
    expect(casing(v.nav).spread).toBe(true);
    v.play();
    expect(v.nav.setting).toBe("demonte");
    expect(casing(v.nav).spread).toBe(false);
    expect(clock.live).toBe(true);
    v.reset();
    await Promise.resolve();
    expect(clock.live).toBe(false);
  });
});

describe("États et cadrages indépendants", () => {
  it("récupère les anciens liens et tolère les entrées mal formées", () => {
    expect(phaseFrom("37")).toBe(0.37);
    expect(phaseFrom("p0.385736")).toBe(0.385736);
    expect(phaseFrom("etouffement")).toBe(phases.damped);
    expect(phaseFrom("frappe")).toBe(0.44);
    for (const id of ["NaN", "-2", "Infinity", "", null, "__proto__"])
      expect(phaseFrom(id)).toBe(0);
    const { v } = session(
      "mode=a&vue=side&configuration=60&piece=constructor&calques=11560&cadre=0,0,0,0,0,NaN",
    );
    expect(v.nav).toMatchObject({
      setting: "demonte",
      angle: "profil",
      piece: "keys",
      masks: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    });
    expect(v.frames.size).toBe(0);
  });
  it("reconstruit l’état partageable sans rejouer la note", async () => {
    const { v } = session(
      "vue=dessus&configuration=ferme&piece=pins&isoler=1&son=0&calques=01212",
    );
    v.toggle("comprendre");
    v.read("detail", "check");
    await v.go(0.581724);
    const f = {
      target: [-0.04, 0.8, 0.42] as [number, number, number],
      az: 0.81,
      el: 0.14,
      zoom: 1.55,
    };
    v.frames.set(frameKey(v.nav), f);
    const copy = new Visit(v.query(true));
    expect(copy.nav).toEqual(v.nav);
    expect(copy.frames.get(frameKey(copy.nav))).toEqual(f);
    expect(copy.clock.p).toBeCloseTo(0.581724, 7);
    expect(copy.clock.live).toBe(false);
    expect(copy.clock.sounding).toBe(false);
    copy.toggle("anatomie");
    expect(copy.nav.isolated).toBe(true);
    expect(copy.nav.masks).toEqual([0, 1, 2, 1, 2, 2, 2, 0, 2]);
  });
  it("conserve l’éclairage des seules pièces présentes en Anatomie", () => {
    const exposure = (q: string) =>
      interiorVisibility(navFrom(new URLSearchParams(q))).parts;
    expect(exposure("")).toEqual([1, 1, 1]);
    expect(exposure("piece=board&calques=022000002")).toEqual([0, 0, 0]);
    expect(exposure("calques=012000000")).toEqual([0.2, 0, 1]);
    expect(exposure("piece=frame&isoler=1&calques=022000002")).toEqual([
      1, 0, 0,
    ]);
    expect(exposure("piece=pins&isoler=1")).toEqual([0, 0, 1]);
    expect(exposure("piece=strings&isoler=1")).toEqual([0, 1, 0]);
    expect(exposure("piece=action&macro=1&calques=002000000")).toEqual([
      0.2, 0, 0.2,
    ]);
    expect(exposure("piece=board&isoler=1")).toEqual([0, 0, 0]);
    expect(exposure("mode=comprendre&calques=022000002")).toEqual([1, 1, 1]);
  });
  it("actualise l’ombre au sol uniquement selon les calques effectifs à pose fixe", () => {
    const mask = (q: string) =>
      interiorVisibility(navFrom(new URLSearchParams(q))).groundMask;
    expect(mask("")).toBe("000000000");
    expect(mask("piece=board&isoler=1")).toBe("122022222");
    expect(mask("calques=000002000")).toBe("000002000");
    expect(mask("piece=board&calques=000002000&reperes=1")).toBe(
      mask("calques=000002000"),
    );
    expect(mask("mode=comprendre&calques=022000002")).toBe(mask(""));
  });
  it("ouvre le relief et retrouve le témoin C+ depuis le laboratoire précédent", () => {
    for (const q of ["", "rendu=C", "rendu=D", "rendu=constructor"]) {
      const { v } = session(q);
      expect(v.rendering.getState()).toBe("C");
      expect(v.query(true).has("rendu")).toBe(false);
    }
    expect(session("rendu=interieur").v.rendering.getState()).toBe("A");
    for (const id of ["A", "B"]) {
      const { v } = session(`rendu=${id}`);
      expect(v.rendering.getState()).toBe(id);
      expect(v.query(true).get("rendu")).toBe(id);
    }
  });
  it("compare les finitions sans modifier la visite, le Do4 ou le cadrage", () => {
    const { v, clock, audio } = session(
      "mode=anatomie&configuration=ferme&piece=keys&macro=1&calques=120000001&phase=tenue&cadre=0,0.811,0.642,0.613,0.331,1.58",
    );
    const nav = v.nav;
    const phase = clock.p;
    const frame = v.frames.get(frameKey(nav));
    const observe = vi.fn();
    const off = v.store.subscribe(observe);
    expect(frame?.zoom).toBe(1.58);
    for (const look of ["B", "C", "A", "C", "B"] as const) {
      v.rendering.setState(look, true);
      expect(v.nav).toBe(nav);
      expect(v.frames.get(frameKey(nav))).toBe(frame);
      expect(clock.p).toBe(phase);
      const copy = new Visit(v.query(true));
      expect(copy.rendering.getState()).toBe(look);
      expect(copy.frames.get(frameKey(copy.nav))).toEqual(frame);
      expect(copy.nav.masks).toEqual(nav.masks);
    }
    off();
    expect(observe).not.toHaveBeenCalled();
    expect(audio.attackNote).not.toHaveBeenCalled();
    expect(audio.stopAllNotes).not.toHaveBeenCalled();
  });
  it("sépare les douze cadres, l’isolation et le gros plan", () => {
    const keys = new Set<string>();
    for (const setting of configurations) {
      for (const angle of ["ensemble", "dessus", "profil"] as const) {
        const n = { ...navFrom(new URLSearchParams()), setting, angle };
        const pose = cameraPose(n);
        expect(pose.height).toBeGreaterThan(1);
        expect(pose.width).toBeGreaterThan(1.4);
        keys.add(frameKey(n));
      }
    }
    expect(keys.size).toBe(12);
    const { v } = session();
    v.patch({ macro: true });
    const focus = frameKey(v.nav);
    v.patch({ isolated: true, macro: false });
    expect(frameKey(v.nav)).not.toBe(focus);
    expect(surface(v.nav)).toBe(0);
    v.toggle("comprendre");
    expect(surface(v.nav)).toBe(1);
    v.read("ghost");
    expect(surface(v.nav)).toBeGreaterThan(0);
    expect(surface(v.nav)).toBeLessThan(1);
  });
  it("passe par le plus court arc et interpole le grandissement", () => {
    const a = {
      target: [0, 0, 0] as [number, number, number],
      az: 3.1,
      el: 0,
      zoom: 2,
    };
    const b = {
      target: [1, 2, 3] as [number, number, number],
      az: -3.1,
      el: 0.4,
      zoom: 8,
    };
    const mid = blend(a, b, 0.5);
    expect(Math.abs(mid.az)).toBeCloseTo(Math.PI, 7);
    expect(mid.zoom).toBeCloseTo(4, 7);
    expect(mid.target).toEqual([0.5, 1, 1.5]);
    expect(blend(a, b, 1)).toEqual(b);
  });
  it("garde les cadrages des témoins dans les seules captures de revue", () => {
    const live = session("temoin=escape").v;
    live.calibrate("escape");
    expect(live.path).toBe(null);
    expect(live.nav.mode).toBe("observer");
    const review = session("capture&temoin=escape").v;
    expect(review.nav.mode).toBe("comprendre");
    expect(review.nav.detail).toBe("escape");
    review.calibrate("clavier");
    expect(review.nav.mode).toBe("observer");
    expect(review.nav.labels).toBe(false);
  });
});

describe("Navigation du prototype", () => {
  it("sépare les masques, la sélection et la pose de la leçon", async () => {
    const { v } = session();
    expect(v.nav.labels).toBe(false);
    v.part("keys");
    expect(v.nav.mode).toBe("anatomie");
    v.layer(4, 2);
    v.layer(5, 1);
    v.part("action");
    const previous = v.nav;
    v.isolate();
    v.toggle("comprendre");
    await v.go(0.34);
    v.toggle("anatomie");
    v.isolate();
    expect(v.nav).toEqual(previous);
    v.toggle("observer");
    expect(v.nav.masks.every((x) => x === 0)).toBe(true);
    v.toggle("anatomie");
    expect(v.nav.masks.slice(4, 7)).toEqual([2, 1, 0]);
    expect(v.clock.p).toBeCloseTo(0.34);
  });
});

describe("D’Anatomie au Do4", () => {
  it.each([
    ["keys", "front"],
    ["strings", "vibration"],
    ["pins", "strike"],
    ["board", null],
    ["frame", "strike"],
    ["action", null],
    ["casework", null],
    ["cover", null],
    ["lyre", "mute"],
  ] as const)("conserve la phase et les calques depuis %s", (piece, detail) => {
    const { v, clock, audio } = session(
      `mode=anatomie&piece=${piece}&phase=echappement`,
    );
    v.layer(4, 2);
    v.openLesson();
    expect(v.nav.mode).toBe("comprendre");
    expect(v.nav.detail).toBe(detail);
    expect(v.nav.reading).toBe(
      piece === "board" ? "coupe" : detail ? "detail" : "action",
    );
    expect(clock.p).toBe(piece === "lyre" ? 0 : 0.34);
    expect(audio.attackNote).not.toHaveBeenCalled();
    v.toggle("anatomie");
    expect(v.nav.piece).toBe(piece);
    expect(v.nav.masks[4]).toBe(2);
  });
  it("propose la coupe en mode de secours", () => {
    const { v } = session("mode=anatomie&piece=lyre");
    v.patch({ fallback: true });
    expect(v.lessonLink.label).toContain("coupe");
    v.openLesson();
    expect(v.nav.reading).toBe("coupe");
  });
});

describe("Après la frappe", () => {
  it.each(["marteau", "cordes", "chevalet", "table", "etouffoir"] as const)(
    "partage le point %s sans son et préserve le cadrage du geste",
    async (stop) => {
      const { v, clock, audio } = session(
        "mode=comprendre&plan=detail&detail=escape&phase=tenue",
      );
      v.follow(stop);
      const clone = session(v.query().toString());
      expect(clone.v.nav.after).toBe(stop);
      expect(clone.v.nav.reading).toBe(v.nav.reading);
      expect(clone.clock.p).toBe(phases.held);
      expect(clone.audio.attackNote).not.toHaveBeenCalled();
      v.chooseCourse(false);
      expect(v.nav.detail).toBe("escape");
      v.chooseCourse(true);
      expect(v.nav.after).toBe(stop);
      expect(clock.p).toBe(phases.held);
      expect(audio.attackNote).not.toHaveBeenCalled();
    },
  );
  it("conserve l’appui en revenant d’Observer et permet le trajet inverse", () => {
    const { v } = session(
      "mode=comprendre&parcours=apres&etape=table&phase=rebond",
    );
    v.toggle("observer");
    v.toggle("comprendre");
    expect(v.nav.after).toBe("table");
    v.follow("chevalet", false);
    expect(v.nav.detail).toBe("length");
    v.follow("cordes");
    expect(v.nav.detail).toBe("vibration");
    expect(v.clock.p).toBe(phases.rebound);
  });
  it("ignore une étape absente et ne démarre pas la lecture", () => {
    const { v, clock } = session(
      "mode=comprendre&parcours=apres&etape=inconnu",
    );
    expect(v.nav.after).toBe("marteau");
    expect(clock.live).toBe(false);
    expect(clock.p).toBe(0);
  });
});

describe("Repères du Do4 dans le piano", () => {
  it("distingue la table complète du détail du chevalet et préserve les calques", () => {
    const { v, clock, audio } = session(
      "mode=comprendre&parcours=apres&etape=table&phase=tenue&calques=120000001",
    );
    const masks = [...v.nav.masks];
    v.follow("table", false);
    expect(surface(v.nav)).toBe(0);
    expect(frameKey(v.nav)).toBe("soundboard-do4");
    expect(cameraPose(v.nav).width).toBeGreaterThan(1.7);
    const clone = session(v.query().toString());
    expect(frameKey(clone.v.nav)).toBe(frameKey(v.nav));
    v.follow("chevalet", false);
    expect(surface(v.nav)).toBe(1);
    expect(frameKey(v.nav)).toBe("detail-length");
    expect(v.nav.masks).toEqual(masks);
    expect(clock.p).toBe(phases.held);
    expect(audio.attackNote).not.toHaveBeenCalled();
  });
  it("revient au détail initial des cordes après le parcours", () => {
    const { v } = session("mode=comprendre&plan=detail&detail=vibration");
    const before = cameraPose(v.nav);
    v.follow("cordes");
    expect(cameraPose(v.nav).width).toBeGreaterThan(before.width);
    expect(frameKey(v.nav)).toBe("unison-do4");
    v.chooseCourse(false);
    expect(cameraPose(v.nav)).toEqual(before);
  });
});
