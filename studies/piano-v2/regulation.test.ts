import { describe, expect, it } from "vitest";
import {
  balance,
  capstan,
  checkPoint,
  dip,
  dist,
  keyTail,
  rollerRadius,
  sub,
  turn,
  underlever,
  wippen,
  sample as witness,
  type ZY,
} from "../grand-key/motion";
import { phaseAt, timeAt } from "../grand-key/playback";
import { gestureTime } from "./clock";
import { advance, momentAt, phaseFrom, phasesLink, stepIndex } from "./course";
import {
  button,
  damperStop,
  departure,
  oscillation,
  phases,
  reseat,
  sample,
} from "./regulation";

describe("Grand Do4 · réglage de la V2.1", () => {
  it("déduit le départ de levée de la course du marteau et retrouve le même appui au retour", () => {
    const start = sample(departure),
      seat = sample(reseat);
    expect(start.gap).toBeCloseTo(23, 9);
    expect(start.travel).toBeCloseTo(4.01788, 5);
    expect(seat.travel).toBeCloseTo(start.travel, 9);
    expect(seat.gap).toBeCloseTo(21.23183, 5);
    expect(gestureTime(departure)).toBeCloseTo(41.904, 3);
    expect(gestureTime(reseat)).toBeCloseTo(634.307, 3);
    for (const rate of ["real", "slow"] as const)
      for (const p of [departure, reseat]) {
        expect(phaseAt(timeAt(p, rate), rate)).toBeCloseTo(p, 9);
      }
    for (const p of [0, departure - 0.01, departure, reseat, reseat + 0.01, 1])
      expect(sample(p).lifter).toBe(0);
    for (const p of [
      departure + 1e-5,
      phases.transmission,
      phases.held,
      reseat - 1e-5,
    ])
      expect(sample(p).lifter).toBeGreaterThan(0);
    expect(oscillation(reseat - 0.001, 0.044)).toBeGreaterThan(0);
    expect(oscillation(reseat, 0.044)).toBe(0);
    expect(oscillation(reseat + 0.001, 0.044)).toBe(0);
  });
  it("conserve l’attaque et ne recale que la fin de course pour atteindre 1,50 mm", () => {
    const trip = sample(phases.escapement);
    expect(trip.gap).toBeCloseTo(1.5, 8);
    expect(trip.heel[1]).toBeCloseTo(button[1], 8);
    expect(trip.clearance).toBeCloseTo(0, 8);
    expect(trip.dropGap).toBeCloseTo(0, 8);
    expect(sample(0.385).clearance).toBeGreaterThan(0.9);
    expect(sample(0.385).forkGap).toBeGreaterThan(0);
    const strike = sample(phases.strike);
    expect(strike.travel).toBeCloseTo(10.1, 8);
    expect(strike.lifter).toBeCloseTo(4.40928, 5);
    expect(strike.clearance).toBeGreaterThan(3);
    expect(strike.strike[0]).toBeCloseTo(312, 8);
    expect(gestureTime(strike.phase)).toBe(86);
    expect(sample(0).gap).toBeCloseTo(46, 8);
    const checked = sample(phases.rebound);
    expect(checked.gap).toBeCloseTo(15, 8);
    expect(
      dist(checked.checking, turn(checkPoint, balance, checked.key)),
    ).toBeLessThan(1e-6);
    expect(sample(phases.held).checking).toEqual(checked.checking);
    expect(sample(phases.partialRelease).forkGap).toBeCloseTo(0, 8);
    for (const p of [
      -1,
      0,
      0.05,
      0.21,
      0.44,
      0.49,
      0.65,
      0.79,
      0.99,
      1,
      1.1,
      NaN,
      Infinity,
    ]) {
      const a = sample(p),
        b = witness(p);
      expect(a.key).toBeCloseTo(b.key, 10);
      expect(a.travel).toBeCloseTo(a.v1.keyDepth * dip, 9);
      expect(a.gap).toBeCloseTo(b.gap, 10);
    }
  });
  it("décrit la levée et l’amortissement entre les huit arrêts, y compris au rechargement", () => {
    for (const p of [departure, reseat]) {
      expect(phaseFrom(phasesLink(p))).toBe(p);
      expect(momentAt(p).part).toBe("damper");
      expect(momentAt(p).view).toBe("mute");
    }
    expect(stepIndex(departure)).toBe(1);
    expect(momentAt(departure - 1e-5).part).toBe("lever");
    expect(momentAt(departure).title).toBe("Levée de l’étouffoir");
    expect(momentAt(0.483).next).toBe("Voir l’attrape");
    expect(momentAt(0.691).title).toBe("Début du relâchement");
    expect(momentAt(reseat).title).toBe("Retour de l’étouffoir");
    expect(momentAt(1).title).toBe("Relâchement complet");
    expect(advance(departure, 1)).toBe(phases.transmission);
    expect(advance(reseat, 1)).toBe(1);
  });
  it("vérifie 10 001 positions, les jeux et la continuité des contacts", () => {
    let contacts = 0,
      min = 1e6,
      capError = 0,
      underError = 0,
      discontinuity = 0,
      distance = 0,
      dropError = 0,
      jackError = 0;
    let last = sample(0),
      delta = 0;
    for (let n = 0; n <= 10000; n++) {
      const p = sample(n / 1e4);
      delta = Math.max(delta, Math.abs(witness(n / 1e4).travel - p.travel));
      const tip = turn(turn(capstan, balance, p.key), wippen, -p.wippen);
      capError = Math.max(capError, Math.abs(tip[1] + 3 - 748));
      if (p.lifter > 0) {
        const rear = turn(turn(keyTail, balance, p.key), underlever, -p.under);
        underError = Math.max(underError, Math.abs(rear[1] - damperStop));
      }
      if (p.phase <= phases.escapement)
        jackError = Math.max(jackError, Math.abs(p.clearance));
      min = Math.min(
        min,
        p.clearance,
        p.gap,
        p.lifter,
        p.forkGap,
        p.dropGap,
        button[1] - p.heel[1],
      );
      if (p.gap < 1e-7) contacts++;
      dropError = Math.max(dropError, Math.abs(Math.min(p.forkGap, p.dropGap)));
      const local: ZY = sub(
        turn(p.roller, p.repetition, -p.forkAngle),
        p.repetition,
      );
      distance = Math.max(
        distance,
        Math.abs(local[1] - rollerRadius - 2.25 - p.forkGap),
      );
      discontinuity = Math.max(
        discontinuity,
        dist(last.strike, p.strike),
        dist(last.tip, p.tip),
        Math.abs(last.lifter - p.lifter),
      );
      last = p;
    }
    expect(delta).toBeLessThan(0.034);
    expect(contacts).toBe(1);
    expect(min).toBeGreaterThan(-1e-6);
    expect(
      Math.max(capError, underError, dropError, jackError, distance),
    ).toBeLessThan(1e-6);
    expect(discontinuity).toBeLessThan(0.035);
  });
});
