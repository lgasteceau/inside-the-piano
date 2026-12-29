import { notes } from "../registers/scale";
import { audio as instrument, recording } from "./audio";
import { Visit } from "./visit";
import { describe, expect, it, vi } from "vitest";
import { type EventRecord, timeAt, times } from "../grand-key/playback";
import {
  type Engine,
  Playback,
  comparisonMs,
  contactAfterStrike,
  releaseAt,
  returnAfterStrike,
} from "./clock";
import { departure, oscillation, phases } from "./regulation";

function harness() {
  const audio = {
    initializeAudio: vi.fn<Engine["initializeAudio"]>(async () => {}),
    attackNote: vi.fn<Engine["attackNote"]>(async () => {}),
    releaseNote: vi.fn<Engine["releaseNote"]>(() => {}),
    stopAllNotes: vi.fn<Engine["stopAllNotes"]>(() => {}),
    setAudioPreferences: vi.fn<Engine["setAudioPreferences"]>(() => {}),
  };
  let t = 0;
  const c = new Playback(audio, () => t);
  const at = (n: number) => {
    t = n;
    return c.tick();
  };
  const events: EventRecord[] = [];
  c.trace = (e) => events.push(e);
  return { c, audio, at, events };
}
function barrier() {
  let done = () => {};
  const pending = new Promise<void>((resolve) => {
    done = resolve;
  });
  return { pending, done };
}
describe("Prises à la hauteur enregistrée", () => {
  it("réserve la prise de Do3 aux cordes correspondantes", () => {
    expect(notes.map(recording)).toEqual([null, "C3", null]);
    expect(recording({ id: "C3", midi: 60 })).toBeNull();
    expect(recording({ id: "C4", midi: 60 })).toBeNull();
    expect(recording({ id: "A0", midi: 48 })).toBeNull();
  });
  it("refuse toute autre hauteur avant d’armer la mécanique du Do4", async () => {
    for (const n of notes) {
      await expect(instrument.attackNote(n.midi)).rejects.toThrow(
        "prise exacte",
      );
    }
  });
});

describe("Le temps du geste et la lecture", () => {
  for (const rate of ["real", "slow"] as const) {
    it(`rend la frappe puis le contact du feutre même après une image sautée · ${rate}`, async () => {
      const { c, at, audio, events } = harness();
      c.setRate(rate);
      await c.play();
      const p = times[rate],
        seat = timeAt(phases.damped, rate);
      at(p[3] - 1);
      expect(c.sounding).toBe(false);
      at(p[3] + 6);
      expect(c.pose.gap).toBeCloseTo(0, 8);
      expect(c.milliseconds).toBe(86);
      expect(audio.attackNote).toHaveBeenCalledExactlyOnceWith(60, 0.72);
      at(seat - 1);
      expect(c.pose.lifter).toBeGreaterThan(0);
      expect(c.sounding).toBe(true);
      at(p[8] + 90);
      expect(c.p).toBe(phases.damped);
      expect(c.milliseconds).toBeCloseTo(634.307, 3);
      expect(c.pose.lifter).toBe(0);
      expect(audio.releaseNote).toHaveBeenCalledExactlyOnceWith(60);
      at(p[8] + 99);
      expect(c.live).toBe(false);
      expect(c.milliseconds).toBe(690);
      expect(events.map((e) => e.type)).toEqual([
        "start",
        "strike",
        "attack",
        "seated",
        "release",
        "end",
      ]);
    });
    it(`la durée est continue pendant le plateau et une pause · ${rate}`, async () => {
      const { c, at, audio } = harness();
      c.setRate(rate);
      await c.play();
      at(times[rate][3]);
      const start = times[rate][5],
        end = releaseAt[rate],
        t = (start + end) / 2;
      at(start);
      expect(c.milliseconds).toBe(135);
      at(t);
      expect(c.p).toBe(phases.held);
      expect(c.milliseconds).toBeCloseTo(342.5, 7);
      c.pause();
      at(t + 650);
      await c.play(false, true);
      at(t + 650);
      expect(c.milliseconds).toBeCloseTo(342.5, 7);
      at(end + 650);
      expect(c.milliseconds).toBeCloseTo(550, 6);
      expect(audio.attackNote).toHaveBeenCalledOnce();
    });
  }
  it("attend le remontage visible et l’échantillon, même si les deux arrivent dans un ordre différent", async () => {
    for (const first of [true, false]) {
      const { c, audio, at, events } = harness(),
        a = barrier(),
        b = barrier();
      c.setRate("real");
      audio.initializeAudio.mockReturnValueOnce(a.pending);
      const play = c.play(true, false, b.pending);
      expect(audio.initializeAudio).toHaveBeenCalledOnce();
      (first ? a : b).done();
      await Promise.resolve();
      expect(c.state).toBe("loading");
      at(4100);
      expect(c.p).toBe(0);
      expect(events).toHaveLength(0);
      (first ? b : a).done();
      await play;
      at(4185);
      expect(c.sounding).toBe(false);
      at(4186);
      expect(events.find((e) => e.type === "attack")?.at).toBe(4186);
    }
  });
  it("ne joue aucune note tardive après annulation, changement de vue ou nouveau geste", async () => {
    for (const action of [
      "reset",
      "pause",
      "stop",
      "seek",
      "replay",
    ] as const) {
      const { c, audio, at } = harness(),
        a = barrier();
      const pending = c.play(false, false, a.pending);
      if (action === "seek") await c.seek(0.34);
      else if (action === "replay") await c.play(true);
      else c[action]();
      a.done();
      await pending;
      at(2300);
      expect(audio.attackNote).toHaveBeenCalledTimes(
        action === "replay" ? 1 : 0,
      );
      expect(c.p).toBe(
        action === "seek" ? 0.34 : action === "replay" ? 0.44 : 0,
      );
    }
  });
  it("maintient la touche au changement de vitesse et ne libère qu’au contact de l’étouffoir", async () => {
    const { c, at, audio } = harness();
    c.setRate("real");
    await c.play(true);
    at(86);
    at(140);
    expect(c.manual).toBe(true);
    at(6400);
    c.setRate("slow");
    at(6500);
    expect(c.state).toBe("holding");
    expect(c.p).toBe(phases.held);
    expect(c.sounding).toBe(true);
    c.release();
    const end = 6500 + timeAt(phases.damped, "slow") - releaseAt.slow;
    at(end - 0.1);
    expect(audio.releaseNote).not.toHaveBeenCalled();
    at(end + 0.1);
    expect(audio.releaseNote).toHaveBeenCalledOnce();
    expect(c.manual).toBe(false);
  });
  it("garde les repères chronologiques en mouvement réduit et libère le son en marche arrière", async () => {
    const { c, audio, at } = harness();
    c.reduced = true;
    c.setRate("real");
    await c.play();
    at(42);
    expect(c.p).toBe(departure);
    at(87);
    expect(c.p).toBe(phases.strike);
    expect(c.seconds).toBe(0);
    await c.seek(0.54, true);
    await c.seek(0.44, true);
    expect(audio.attackNote).toHaveBeenCalledOnce();
    expect(audio.releaseNote).toHaveBeenCalledOnce();
    expect(c.sounding).toBe(false);
  });
  it("conserve le gain et ne prépare pas Do4 dans les registres", async () => {
    const { c, audio, at } = harness();
    c.toggleSound(false);
    c.toggleSound(false);
    expect(audio.setAudioPreferences.mock.calls).toEqual([
      [{ muted: true, volume: 85 }],
      [{ muted: false, volume: 85 }],
    ]);
    expect(audio.initializeAudio).not.toHaveBeenCalled();
    expect(audio.attackNote).not.toHaveBeenCalled();
    c.setRate("real");
    await c.play();
    at(90);
    expect(audio.attackNote).toHaveBeenCalledExactlyOnceWith(60, 0.72);
    c.toggleSound();
    expect(audio.releaseNote).toHaveBeenCalledExactlyOnceWith(60);
    c.toggleSound();
    at(110);
    expect(audio.attackNote).toHaveBeenCalledTimes(1);
  });

  it("le silence et un échec du chargement ne bloquent pas le marteau", async () => {
    const { c, audio, at } = harness();
    c.setRate("real");
    audio.initializeAudio.mockRejectedValueOnce(Error("offline"));
    await c.play();
    at(90);
    expect(c.failed).toBe(true);
    expect(c.p).toBe(phases.strike);
    c.toggleSound();
    await c.play();
    at(180);
    expect(audio.attackNote).not.toHaveBeenCalled();
    c.toggleSound();
    await c.play();
    at(270);
    expect(audio.attackNote).toHaveBeenCalledOnce();
  });
});

it.each([false, true])(
  "maintient une seule attaque sur le trajet entier, mouvement réduit %s",
  async (reduced) => {
    const { c, at, audio } = harness();
    const v = new Visit(
      new URLSearchParams("mode=comprendre&parcours=apres&vitesse=reel"),
      c,
    );
    c.reduced = reduced;
    await c.play(true);
    at(86);
    at(140);
    for (const point of [
      "cordes",
      "chevalet",
      "table",
      "chevalet",
      "cordes",
      "etouffoir",
    ] as const) {
      v.follow(point);
      at(200);
      expect(c.p).toBe(phases.held);
      expect(c.sounding).toBe(true);
      expect(audio.releaseNote).not.toHaveBeenCalled();
    }
    c.release();
    at(350);
    at(360);
    expect(c.p).toBe(1);
    expect(audio.attackNote).toHaveBeenCalledExactlyOnceWith(60, 0.72);
    expect(audio.releaseNote).toHaveBeenCalledExactlyOnceWith(60);
  },
);

describe("Do4 et pédale forte", () => {
  it("lève le feutre seul sans mouvement de touche ni attaque", () => {
    const { c, audio } = harness();
    c.setPedal(true);
    expect(c.pose.lifter).toBeGreaterThan(0);
    expect(c.pose.travel).toBe(0);
    expect(c.collectiveLift).toBe(c.pose.lifter);
    expect(c.firstRelease).toBeNull();
    c.setPedal(false);
    expect(c.collectiveLift).toBe(0);
    expect(audio.initializeAudio).not.toHaveBeenCalled();
    expect(c.pose.lifter).toBe(0);
    expect(audio.attackNote).not.toHaveBeenCalled();
    expect(audio.releaseNote).not.toHaveBeenCalled();
  });
  it.each([true, false])(
    "retombe au dernier relâchement, doigt en premier %s",
    async (keyFirst) => {
      const { c, at, audio } = harness();
      c.setRate("real");
      await c.play(true);
      at(86);
      at(143);
      const height = c.pose.lifter;
      expect(c.collectiveLift).toBe(0);
      c.setPedal(true);
      expect(c.firstRelease).toBeNull();
      expect(c.collectiveLift).toBe(height);
      expect(c.pose.lifter).toBeCloseTo(height);
      if (!keyFirst) {
        c.setPedal(false);
        expect(c.sounding).toBe(true);
        expect(c.pose.lifter).toBe(height);
      }
      c.release();
      at(267);
      at(500);
      expect(c.pose.travel).toBe(0);
      expect(c.pose.lifter > 0).toBe(keyFirst);
      expect(c.sounding).toBe(keyFirst);
      expect(c.collectiveLift).toBe(keyFirst ? height : 0);
      expect(c.firstRelease).toBe(keyFirst ? "key" : "pedal");
      c.setPedal(false);
      expect(c.collectiveLift).toBe(0);
      expect(c.firstRelease).toBe(keyFirst ? "key" : "pedal");
      expect(c.pose.lifter).toBe(0);
      c.setPedal(true);
      expect(c.ringing).toBe(false);
      expect(c.firstRelease).toBeNull();
      expect(audio.attackNote).toHaveBeenCalledExactlyOnceWith(60, 0.72);
      expect(audio.releaseNote).toHaveBeenCalledExactlyOnceWith(60);
    },
  );
  it.each([true, false])(
    "compare la même frappe, avec pédale %s",
    async (down) => {
      const { c, at, audio } = harness();
      await c.compare(down);
      at(85);
      expect(audio.attackNote).not.toHaveBeenCalled();
      at(86);
      expect(audio.attackNote).toHaveBeenCalledExactlyOnceWith(60, 0.72);
      at(551);
      at(650);
      at(705);
      expect(c.sounding).toBe(down);
      at(2890);
      expect(c.pedal || c.sounding || c.live).toBe(false);
      expect(audio.releaseNote).toHaveBeenCalledTimes(1);
    },
  );
  it.each([false, true])(
    "date le retour depuis une frappe retardée, pédale %s",
    async (down) => {
      const { c, audio, at, events } = harness();
      await c.compare(down);
      const impact = 950;
      at(impact);
      expect(c.p).toBe(phases.strike);
      at(impact + returnAfterStrike);
      expect(c.p).toBe(phases.held);
      at(impact + contactAfterStrike - 1);
      expect(c.pose.lifter).toBeGreaterThan(0);
      expect(audio.releaseNote).not.toHaveBeenCalled();
      const seat = impact + contactAfterStrike + 1;
      at(seat);
      expect(c.pose.lifter > 0).toBe(down);
      at(impact + 800);
      at(impact + comparisonMs - 1);
      expect(c.sounding).toBe(down);
      at(impact + comparisonMs);
      const when = down ? impact + comparisonMs : seat;
      for (const type of ["seated", "release"])
        expect(events.filter((e) => e.type === type).map((e) => e.at)).toEqual([
          when,
        ]);
      expect(c.pose.lifter).toBe(0);
      expect(c.collectiveLift).toBe(0);
      expect(c.pedal).toBe(false);
      expect(audio.attackNote).toHaveBeenCalledExactlyOnceWith(60, 0.72);
      expect(audio.releaseNote).toHaveBeenCalledExactlyOnceWith(60);
      c.setPedal(true);
      expect(c.comparison).toBeNull();
      expect(c.ringing).toBe(false);
    },
  );
  it("garde la vibration au retour du doigt si la pédale devance le contact, sans seconde attaque", async () => {
    const { c, audio, at } = harness();
    await c.compare(false);
    at(86);
    at(602);
    c.setPedal(true);
    for (const t of [630, 640, 700, 1100]) {
      at(t);
      expect(c.wirePhase).toBe(phases.held);
      expect(oscillation(c.wirePhase, c.seconds)).toBeGreaterThan(0);
      expect(c.sounding).toBe(true);
    }
    expect(c.comparison).toBeNull();
    audio.releaseNote.mockImplementation(() => {
      expect(c.pose.lifter).toBe(0);
      expect(c.collectiveLift).toBe(0);
    });
    c.setPedal(false);
    expect(oscillation(c.wirePhase, c.seconds)).toBe(0);
    c.setPedal(true);
    expect(c.ringing).toBe(false);
    expect(oscillation(c.wirePhase, c.seconds)).toBe(0);
    expect(audio.attackNote).toHaveBeenCalledExactlyOnceWith(60, 0.72);
    expect(audio.releaseNote).toHaveBeenCalledExactlyOnceWith(60);
  });
  it("rend la main pendant une comparaison et oublie le premier ordre au repos", async () => {
    const { c, at, audio } = harness();
    await c.compare(true);
    at(86);
    at(200);
    c.toggleKey();
    await Promise.resolve();
    await Promise.resolve();
    at(300);
    at(402);
    expect(c.manual).toBe(true);
    expect(c.comparison).toBeNull();
    c.setPedal(false);
    expect(c.firstRelease).toBe("pedal");
    c.setPedal(true);
    expect(c.firstRelease).toBeNull();
    c.release();
    at(550);
    at(700);
    at(4000);
    expect(c.firstRelease).toBe("key");
    expect(c.releaseDelay).toBeNull();
    expect(c.pedal).toBe(true);
    c.reset();
    expect(c.firstRelease).toBeNull();
    expect(c.collectiveLift).toBe(0);
    expect(audio.attackNote).toHaveBeenCalledTimes(2);
    expect(audio.releaseNote).toHaveBeenCalledTimes(2);
  });
  it("annule une attaque différée en cas de perte de focus", async () => {
    const { c, audio, at } = harness(),
      gate = barrier();
    audio.initializeAudio.mockReturnValueOnce(gate.pending);
    const request = c.compare(true);
    c.reset();
    gate.done();
    await request;
    at(3000);
    expect(c.pedal || c.live || c.ringing).toBe(false);
    expect(audio.attackNote).not.toHaveBeenCalled();
  });
  it("le silence et le mouvement réduit conservent le relâchement", async () => {
    const { c, at, audio } = harness();
    c.muted = c.reduced = true;
    await c.compare(true);
    at(100);
    at(650);
    at(710);
    expect(c.vibrates).toBe(true);
    expect(c.seconds).toBe(0);
    at(3000);
    expect(c.pose.lifter).toBe(0);
    expect(audio.attackNote).not.toHaveBeenCalled();
  });
  it("revient au parcours précédent à la même phase", () => {
    const { c } = harness(),
      v = new Visit(
        new URLSearchParams(
          "mode=comprendre&parcours=apres&etape=table&phase=tenue",
        ),
        c,
      );
    v.choosePedal();
    c.setPedal(true);
    v.toggle("observer");
    expect(c.pedal).toBe(false);
    v.toggle("comprendre");
    expect(v.nav.sustain).toBe(true);
    v.chooseCourse(true);
    expect(v.nav.after).toBe("table");
    expect(c.p).toBe(phases.held);
  });
});

describe("Passage du modèle à la mesure publiée", () => {
  const section = "mode=comprendre&parcours=apres&etape=table&vitesse=reel";
  it("annule une attaque encore en préparation, sans modifier la préférence de son", async () => {
    const { c, at, audio } = harness();
    const v = new Visit(new URLSearchParams(section), c);
    const loading = barrier();
    audio.initializeAudio.mockReturnValueOnce(loading.pending);
    const play = c.play(true);
    v.readSurvey("micros");
    loading.done();
    await play;
    expect(at(900)).toBe(false);
    expect(c.live || c.sounding || c.muted).toBe(false);
    expect(audio.attackNote).not.toHaveBeenCalled();
    expect(c.p).toBe(0);
  });

  it("coupe la prise une fois et garde la phase entre les deux figures et la coupe", async () => {
    const { c, at, audio } = harness();
    const v = new Visit(new URLSearchParams(section), c);
    await c.play(true);
    at(90);
    at(270);
    expect(c.manual && c.sounding).toBe(true);
    v.readSurvey("micros");
    v.readSurvey("frappes");
    c.release();
    v.readSurvey(null);
    expect(at(1000)).toBe(false);
    expect(c.p).toBe(phases.held);
    expect(c.sounding || c.live || c.manual).toBe(false);
    expect(audio.attackNote).toHaveBeenCalledExactlyOnceWith(60, 0.72);
    expect(audio.releaseNote).toHaveBeenCalledExactlyOnceWith(60);
  });
});

describe("Décroissance mesurée", () => {
  it("laisse dormir la scène dès la fin du geste sans pédale", async () => {
    const { c, at, audio } = harness();
    await c.compare(false);
    at(86);
    at(645);
    expect(at(710)).toBe(false);
    const version = c.version;
    expect(at(1700)).toBe(false);
    expect(c.version).toBe(version);
    expect(c.comparison).toBe(false);
    c.setPedal(true);
    expect(c.comparison).toBeNull();
    expect(c.ringing).toBe(false);
    expect(audio.attackNote).toHaveBeenCalledTimes(1);
  });
  it("conserve une échelle commune et deux attaques superposées", async () => {
    const { default: levels } = await import("./envelope.json");
    for (const curve of [levels.with, levels.without]) {
      expect(curve.length * levels.stepMs).toBe(2800);
      expect(
        curve.every((db) => Number.isFinite(db) && db >= -60 && db <= 0),
      ).toBe(true);
    }
    for (let i = 0; i < 9; i++)
      expect(Math.abs(levels.with[i] - levels.without[i])).toBeLessThan(1);
    expect(levels.with[20] - levels.without[20]).toBeGreaterThan(15);
  });
});
it.each([true, false])(
  "réveille le piano entier à la fin de la démonstration (mouvement réduit %s)",
  async (reduced) => {
    const { c, at, audio } = harness();
    c.reduced = reduced;
    await c.compare(true);
    at(90);
    at(645);
    at(710);
    expect(c.releaseDelay).toBe(2180);
    at(2890);
    expect(c.releaseDelay).toBeNull();
    expect(c.pedal).toBe(false);
    expect(audio.releaseNote).toHaveBeenCalledTimes(1);
    await c.compare(true);
    at(3000);
    at(3550);
    at(3630);
    c.reset();
    expect(c.releaseDelay).toBeNull();
    expect(c.sounding).toBe(false);
  },
);
