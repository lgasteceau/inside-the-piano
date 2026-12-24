import { type Object3D, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import {
  aperture,
  foldAxis,
  foldZ,
  leafCentre,
  lidPivot,
  propBase,
  propTip,
  socket,
  storedTip,
} from "../grand-d/cabinet";
import { instrument } from "../grand-d/instrument";
import { CasingMotion, movingLid } from "./casing";

const closed = { open: false, exposed: false, spread: false };
const exploded = { open: true, exposed: false, spread: true };
describe("Couvercle, pupitre et béquille", () => {
  it("reprend une transition à la pose visible et annule les délais en mouvement réduit", () => {
    const motion = new CasingMotion();
    motion.set(closed, 0);
    expect(motion.moving).toBe(false);
    motion.set(exploded, 30, false, 575);
    motion.tick(605);
    expect(motion.pose).toEqual({ opening: 0, spread: 0, lifted: 0 });
    motion.tick(773);
    expect(motion.pose.opening).toBeGreaterThan(0);
    expect(motion.pose.spread).toBe(0);
    motion.tick(1225);
    expect(motion.pose.spread).toBeGreaterThan(0);
    const previous = { ...motion.pose };
    motion.set(closed, 1225);
    motion.tick(1225);
    expect(motion.pose).toEqual(previous);
    motion.tick(1275);
    expect(motion.pose.opening).toBeLessThan(previous.opening);
    motion.set(exploded, 1275, true);
    expect(motion.pose).toEqual({ opening: 1, spread: 1, lifted: 0 });
    expect(motion.tick(1300)).toBe(false);
    motion.set(closed, 1375);
    motion.finish();
    expect(motion.pose).toEqual({ opening: 0, spread: 0, lifted: 0 });
  });

  it("garde les pivots fixes, la tige perpendiculaire à son axe et la pointe libre jusqu’à la coupelle", () => {
    const base = instrument(16);
    const motion = movingLid(base.piano);
    try {
      const get = (name: string) => {
        const obj = motion.joint.getObjectByName(name);
        if (!obj) throw Error(name);
        return obj;
      };
      const leaf = get("leaf"),
        hinge = get("hinge"),
        stick = get("stick"),
        rack = get("rack"),
        clevis = get("clevis");
      const at = (obj: Object3D, p: number[]) =>
        new Vector3(...p).applyMatrix4(obj.matrixWorld).multiplyScalar(1000);
      const basePin = new Vector3(...propBase),
        stow = new Vector3(...storedTip).sub(basePin);
      const crossPin = new Vector3(-stow.z, 0, stow.x).normalize();
      const fold = new Vector3(0, foldAxis, foldZ);
      let hingeMotion = 0,
        pivotMotion = 0,
        lengthError = 0,
        skew = 0,
        side = 0,
        maxY = -Infinity;
      const tip = new Vector3();
      for (let j = 0; j <= 1000; j++) {
        motion.apply({ opening: j / 1000, lifted: 0, spread: 0 });
        motion.joint.updateMatrixWorld(true);
        tip.copy(at(stick, storedTip));
        pivotMotion = Math.max(
          pivotMotion,
          at(stick, propBase).distanceTo(basePin),
          at(clevis, propBase).distanceTo(basePin),
          at(rack, [0, 949, 461]).distanceTo(new Vector3(0, 949, 461)),
        );
        const fixed = new Vector3(...lidPivot);
        hingeMotion = Math.max(
          hingeMotion,
          at(hinge, fixed.clone().multiplyScalar(0.001).toArray()).distanceTo(
            fixed,
          ),
        );
        const inLid = (p: Vector3) =>
          hinge
            .worldToLocal(p.clone().multiplyScalar(0.001))
            .multiplyScalar(1000);
        hingeMotion = Math.max(
          hingeMotion,
          inLid(at(leaf, fold.toArray())).distanceTo(fold),
        );
        const axis = tip.clone().sub(basePin);
        lengthError = Math.max(
          lengthError,
          Math.abs(axis.length() - stow.length()),
        );
        skew = Math.max(
          skew,
          Math.abs(
            axis
              .normalize()
              .dot(crossPin.clone().applyQuaternion(clevis.quaternion)),
          ),
        );
        const q = inLid(tip);
        const radial = Math.hypot(q.x - socket[0], q.z - socket[2]);
        // The socket lip starts at y=950 with 12 mm of inner radius.
        // Leave room for the tip and for the last few mm of its taper.
        // Away from the cup, the folded pole lies below the closed cover
        // at y≈948. The outside of the cup is 24 mm from its axis.
        if (q.y > 942 && radial < 34) side = Math.max(side, radial);
        maxY = Math.max(maxY, q.y);
      }
      expect(hingeMotion).toBeLessThan(1e-8);
      expect(pivotMotion).toBeLessThan(1e-8);
      expect(lengthError).toBeLessThan(1e-8);
      expect(skew).toBeLessThan(1e-9);
      expect(side).toBeLessThan(0.5);
      expect(maxY).toBeCloseTo(socket[1], 8);
      expect(tip.distanceTo(new Vector3(...propTip))).toBeLessThan(1e-8);
      expect(hinge.rotation.z).toBeCloseTo(aperture, 9);
      expect(rack.rotation.x - Math.PI / 2).toBeCloseTo(-0.305, 8);
      const folded = hinge
        .worldToLocal(at(leaf, [0, leafCentre, 550]).multiplyScalar(0.001))
        .multiplyScalar(1000);
      expect(folded.y).toBeCloseTo(2 * foldAxis - leafCentre, 8);
      expect(folded.z).toBeCloseTo(2 * foldZ - 550, 8);
    } finally {
      motion.dispose();
      base.dispose();
    }
  });
});
