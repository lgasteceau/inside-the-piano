import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  LinearMipmapLinearFilter,
  type Mesh,
  RepeatWrapping,
} from "three";
import { describe, expect, it } from "vitest";
import {
  centre,
  dist,
  jackRadius,
  knuckle,
  repetition,
  restAngle,
  rollerRadius,
  tangent,
  turn,
} from "../grand-key/motion";
import { departure, phases, reseat, sample } from "./regulation";
import { seats } from "./seats";
import { mechanism } from "./surfaces";
import { indexBatch } from "./vertices";
import { carded } from "./wool";

describe("Finition du Do4", () => {
  it("calcule les zones d’ombre dans le repère mobile de chaque contact", () => {
    const rig = seats();
    const roller = turn(knuckle, centre, -restAngle);
    for (const phase of [
      0,
      departure,
      phases.escapement,
      phases.strike,
      phases.rebound,
      phases.partialRelease,
      reseat,
      1,
      ...Array.from({ length: 101 }, (_, i) => i / 100),
    ]) {
      const pose = sample(phase);
      rig.update(pose);
      const {
        capAndTip: { value: cap },
        rollInFork: { value: fork },
        headAndLift: { value: head },
      } = rig.uniforms;
      expect(cap.y).toBeCloseTo(745, 6);
      expect(
        dist(roller, [cap.z, cap.w]) - jackRadius - rollerRadius,
      ).toBeCloseTo(pose.clearance, 8);
      expect(fork.y - repetition[1] - 2.25 - rollerRadius).toBeCloseTo(
        pose.forkGap,
        8,
      );
      expect(fork.z ** 2 + fork.w ** 2).toBeCloseTo(1, 12);
      expect(head.z).toEqual(pose.lifter);
      expect(head.w).toEqual(pose.gap);
    }
  });
  it("reconstruit le même feutre filtré et ses pentes en mémoire", () => {
    const a = carded(),
      b = carded();
    try {
      const bytes = a.image.data;
      if (!bytes || !b.image.data) throw Error("Fibre sans pixels");
      expect(a.image.width).toBe(512);
      expect(
        Buffer.compare(
          Buffer.from(bytes.buffer),
          Buffer.from(b.image.data.buffer),
        ),
      ).toBe(0);
      expect(a.wrapS).toBe(RepeatWrapping);
      expect(a.wrapT).toBe(RepeatWrapping);
      expect(a.minFilter).toBe(LinearMipmapLinearFilter);
      expect(a.generateMipmaps).toBe(true);
      for (let channel = 0; channel < 3; channel++) {
        let mean = 0,
          clipped = 0,
          energy = 0;
        for (let i = channel; i < bytes.length; i += 4) {
          const h = Number(bytes[i]);
          mean += h;
          energy += (h - 128) ** 2;
          if (h === 0 || h === 255) clipped++;
        }
        const count = bytes.length / 4;
        expect(Math.abs(mean / count - 128)).toBeLessThan(4);
        expect(energy / count).toBeGreaterThan(500);
        expect(clipped / count).toBeLessThan(0.045);
      }
    } finally {
      a.dispose();
      b.dispose();
    }
  });
  it("distingue les débits de bois sans couper un triangle ni déplacer les appuis", () => {
    const m = mechanism();
    try {
      for (const [part, cuts] of [
        [m.parts.hammer, [0, 2, 3]],
        [m.parts.lever, [0, 1, 4]],
      ] as const) {
        const wood = part.getObjectByName("maple") as Mesh<BufferGeometry>;
        const g = wood.geometry;
        const tag = g.getAttribute("timberCut");
        expect(tag.count).toBe(g.attributes.position.count);
        expect([...new Set(tag.array)].sort()).toEqual(cuts);
        let bad = 0;
        for (let i = 0; i < tag.count; i += 3)
          if (
            tag.getX(i) !== tag.getX(i + 1) ||
            tag.getX(i) !== tag.getX(i + 2)
          )
            bad++;
        expect(bad).toBe(0);
        indexBatch(g);
        expect(g.index).toBeNull();
      }
    } finally {
      m.dispose();
    }
  });
  it("réserve les brins aux gros plans et dégage les surfaces frappées", () => {
    const m = mechanism();
    try {
      for (const part of [m.parts.hammer, m.parts.damper]) {
        const pile = part.getObjectByName("pile") as Mesh<BufferGeometry>;
        expect(pile.castShadow).toBe(false);
        m.fibres(4.5);
        expect(pile.visible).toBe(false);
        m.fibres(26);
        expect(pile.visible).toBe(true);
        const points = pile.geometry.getAttribute("position");
        let extreme = part === m.parts.hammer ? -Infinity : Infinity;
        for (let j = 0; j < points.count; j++)
          extreme =
            part === m.parts.hammer
              ? Math.max(extreme, points.getY(j))
              : Math.min(extreme, points.getY(j));
        if (part === m.parts.hammer) expect(extreme).toBeLessThan(tangent);
        else expect(extreme).toBeGreaterThan(888.78);
      }
    } finally {
      m.dispose();
    }
  });
});

function batch() {
  const g = new BufferGeometry();
  const positions: number[] = [],
    normals: number[] = [];
  for (let j = 0; j < 256; j++) {
    positions.push(0, 0, 0, 1, 0, 0, 0, 1, 0);
    const side = j % 2 === 0 ? 1 : -1;
    normals.push(0, 0, side, 0, 0, side, 0, 0, side);
  }
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  return g;
}
describe("Indexation des pièces fixes", () => {
  it("conserve l’ordre, les normales opposées et les coordonnées au bit près", () => {
    const g = batch();
    const p = g.attributes.position;
    p.setX(6, -0);
    p.setX(12, 1e-19);
    const source = g.clone();
    indexBatch(g);
    expect(g.index?.array).toBeInstanceOf(Uint16Array);
    expect(g.attributes.position.count).toBe(8);
    const restored = g.toNonIndexed();
    for (const name of ["position", "normal"])
      expect(
        Buffer.compare(
          Buffer.from(restored.attributes[name].array.buffer),
          Buffer.from(source.attributes[name].array.buffer),
        ),
      ).toBe(0);
    const index = g.index;
    indexBatch(g);
    expect(g.index).toBe(index);
  });
  it("passe aux indices 32 bits pour les grands lots du meuble", () => {
    const large = new BufferGeometry();
    const count = 65538;
    const positions = new Float32Array(count * 6);
    const normals = new Float32Array(count * 6);
    for (let i = 0; i < 2 * count; i++) {
      positions[3 * i] = i % count;
      normals[3 * i + 1] = 1;
    }
    large.setAttribute("position", new BufferAttribute(positions, 3));
    large.setAttribute("normal", new BufferAttribute(normals, 3));
    indexBatch(large);
    expect(large.index?.array).toBeInstanceOf(Uint32Array);
    expect(large.attributes.position.count).toBe(count);
    expect(large.index?.getX(2 * count - 1)).toBe(count - 1);
    large.dispose();
  });
  it("ignore le fil animé, les sommets normalisés, les UV et les déformations", () => {
    for (const change of [
      (g: BufferGeometry) =>
        g.setAttribute("uv", new BufferAttribute(new Float32Array(2 * 768), 2)),
      (g: BufferGeometry) =>
        (g.attributes.position as BufferAttribute).setUsage(DynamicDrawUsage),
      (g: BufferGeometry) => {
        g.attributes.normal.normalized = true;
      },
      (g: BufferGeometry) => {
        g.morphAttributes.position = [g.attributes.position.clone()];
      },
    ]) {
      const g = batch();
      change(g);
      indexBatch(g);
      expect(g.index).toBeNull();
    }
  });
});
