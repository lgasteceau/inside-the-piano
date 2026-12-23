import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import samples from "../../public/piano-samples.json";
import {
  ACTION_PHASE,
  computeActionState,
} from "../../src/lib/mechanics/kinematics";
import { noteHasDamper, noteName, PEDALS_UP } from "../../src/types/piano";
import {
  balance,
  blow,
  button,
  capstan,
  check,
  checkPoint,
  course,
  damperStop,
  dip,
  dist,
  key,
  keyTail,
  letoff,
  note,
  phases,
  rollerRadius,
  sample,
  steps,
  sub,
  tangent,
  turn,
  underlever,
  wippen,
  type ZY,
} from "./motion";
import { split } from "./partition";
import { oscillation, unison } from "./unison";

describe("Do4 · D with the chapter-one action", () => {
  it("addresses the real sampled medium unison and that one key only", () => {
    expect(note).toBe(60);
    expect(noteName(note, "en")).toBe("C4");
    expect(samples.urls.C4).toBe("C4.mp3");
    expect(noteHasDamper(note)).toBe(true);
    expect(key).toMatchObject({ midi: 60, sharp: false });
    expect(key.x).toBeCloseTo(-59.3, 6);
    expect(course.x).toBeCloseTo(-33.54, 6);
    expect(course.at(312)).toBeCloseTo(course.x, 7);
    expect(course.voices.map((v) => v.dx)).toEqual([-3.3, 0, 3.3]);
    expect(course.bass).toBe(false);
    const p = split();
    expect(p.keyboard.counts.front).toBe(3);
    expect(p.courses.counts).toEqual({
      front: 0,
      hammer: 4,
      damper: 6,
      wires: 3,
    });
  });
  it("preserves imported clock landmarks and key travel without exaggeration", () => {
    expect(phases).toMatchObject(ACTION_PHASE);
    expect(steps.map(([k]) => phases[k])).toEqual([
      0, 0.21, 0.34, 0.44, 0.54, 0.65, 0.79, 0.93, 1,
    ]);
    for (const p of [
      -5,
      NaN,
      Infinity,
      ...Array.from({ length: 101 }, (_, i) => i / 100),
      1.01,
    ]) {
      const pose = sample(p);
      const v1 = computeActionState(p, "grand", PEDALS_UP, 1, false);
      expect(pose.v1).toEqual(v1);
      expect(pose.phase).toBe(v1.phase);
      expect(pose.travel).toBeCloseTo(v1.keyDepth * dip, 9);
      expect(742 - turn([720, 742], balance, pose.key)[1]).toBeCloseTo(
        pose.travel,
        8,
      );
    }
  });
  it("clears the roller after trip, with the fork stopped until the rebound", () => {
    const initial = sample(0),
      trip = sample(phases.escapement),
      flight = sample(0.385),
      hit = sample(phases.strike);
    expect(initial.gap).toBeCloseTo(blow, 6);
    expect(initial.lifter).toBe(0);
    expect(trip.gap).toBeCloseTo(letoff, 6);
    expect(trip.heel[1]).toBeCloseTo(button[1], 6);
    expect(trip.clearance).toBeCloseTo(0, 6);
    expect(trip.dropGap).toBeCloseTo(0, 6);
    expect(flight.gap).toBeGreaterThan(0);
    expect(flight.gap).toBeLessThan(letoff);
    expect(flight.clearance).toBeGreaterThan(0.7);
    expect(flight.forkGap).toBeGreaterThan(0.03);
    expect(hit.gap).toBeCloseTo(0, 6);
    expect(hit.strike[0]).toBeCloseTo(312, 6);
    expect(hit.clearance).toBeGreaterThan(3);
    expect(hit.forkGap).toBeGreaterThan(0.1);
    expect(hit.lifter).toBeGreaterThan(5);
  });
  it("allows exactly one impact, checks the tail, re-arms, and seats the damper", () => {
    const caught = sample(phases.rebound),
      held = sample(phases.held),
      reset = sample(0.79);
    expect(caught.gap).toBeCloseTo(check, 6);
    expect(held.checking).toEqual(caught.checking);
    expect(held.gap).toBeCloseTo(15, 6);
    expect(
      dist(held.checking, turn(checkPoint, balance, held.key)),
    ).toBeLessThan(1e-6);
    expect(held.clearance).toBeGreaterThan(1);
    expect(reset.gap).toBeGreaterThan(11);
    expect(reset.gap).toBeLessThan(13);
    expect(reset.forkGap).toBeCloseTo(0, 6);
    expect(reset.lifter).toBeGreaterThan(0);
    expect(sample(0.929).lifter).toBeGreaterThan(0);
    expect(sample(0.93).lifter).toBe(0);
    expect(sample(0.999).lifter).toBe(0);
    const start = sample(0),
      end = sample(1);
    for (const k of [
      "key",
      "gap",
      "fly",
      "hammer",
      "wippen",
      "under",
      "travel",
      "lifter",
    ] as const)
      expect(end[k]).toBeCloseTo(start[k], 8);
  });
  it("constrains the contact planes and checks continuous clearance over 10 001 poses", () => {
    let contacts = 0,
      min = 1e6,
      capError = 0,
      underError = 0,
      discontinuity = 0,
      distance = 0,
      dropError = 0,
      jackError = 0;
    let last = sample(0);
    for (let n = 0; n <= 10000; n++) {
      const p = sample(n / 1e4);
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
    expect(contacts).toBe(1);
    expect(min).toBeGreaterThan(-1e-6);
    expect(
      Math.max(capError, underError, dropError, jackError, distance),
    ).toBeLessThan(1e-6);
    expect(discontinuity).toBeLessThan(0.035);
  });
  it("retains the D nodes while the three strings visibly move and stop", () => {
    const wires = unison(),
      pos = wires.geometry.getAttribute("position");
    const before = pos.array.slice();
    const n = pos.count / 3;
    const middle = n / 2;
    const center = (i: number) => {
      const v = new Vector3();
      for (let j = 0; j < 12; j++)
        v.add(new Vector3().fromBufferAttribute(pos, i + j));
      return v.multiplyScalar(1 / 12);
    };
    const seconds = 0.043;
    wires.update(oscillation(0.59, seconds), seconds);
    for (const [index, voice] of course.voices.entries()) {
      const start = index * n;
      const bridge = center(start + 12),
        end = center(start + n - 12);
      expect(bridge.z).toBeCloseTo(voice.pins[0].z, 4);
      expect(end.z).toBeCloseTo(347, 4);
      expect(end.x).toBeCloseTo(course.at(347) + voice.dx, 4);
      expect(bridge.y).toBeCloseTo(tangent + course.r, 4);
      expect(end.y).toBeCloseTo(course.level, 4);
      expect(center(start + middle).y).toBeGreaterThan(course.level + 1);
    }
    expect(oscillation(0.44, 0)).toBe(0);
    expect(oscillation(0.93, seconds)).toBe(0);
    expect(oscillation(0.65, 4)).toBe(0);
    wires.update(0, 0.7);
    expect(pos.array.every((n, i) => n === before[i])).toBe(true);
    wires.geometry.dispose();
  });
});
