import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  type Material,
  Matrix4,
  Mesh,
  Path,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
  type Vector3Tuple,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
  toCreasedNormals,
} from "three/addons/utils/BufferGeometryUtils.js";
import type { Finish } from "./surfaces";

export type Point = Vector3Tuple;
export type XY = [number, number];
const up = new Vector3(0, 1, 0);
const vector = (p: Point) => new Vector3(...p);
export const path = (points: XY[]) =>
  new Shape(points.map(([x, y]) => new Vector2(x, y)));
export const hole = (points: XY[]) =>
  new Path(points.map(([x, y]) => new Vector2(x, y)));

// The contours specify the flat part of the face. The fillet grows outwards.
// Weld before computing normals so grazing reflections flow along a curved rim.
export function panel(
  shape: Shape,
  thickness: number,
  fillet: number,
  segments = 4,
) {
  const g = new ExtrudeGeometry(shape, {
    depth: thickness - 2 * fillet,
    bevelEnabled: fillet > 0,
    bevelSegments: segments,
    bevelSize: fillet,
    bevelThickness: fillet,
    curveSegments: 24,
  });
  g.translate(0, 0, fillet - thickness / 2);
  if (!fillet) return g;
  g.deleteAttribute("uv");
  const rounded = toCreasedNormals(g, Math.PI * 0.365);
  const n = rounded.getAttribute("normal");
  const p = rounded.getAttribute("position");
  for (let i = 0; i < n.count; i++) {
    const z = p.getZ(i);
    const travel = thickness * 0.5 - Math.abs(z);
    if (travel < 0.00025) n.setXYZ(i, 0, 0, Math.sign(z));
    else if (travel >= fillet - 0.00025) {
      const x = n.getX(i),
        y = n.getY(i),
        r = Math.hypot(x, y);
      if (r > 0) n.setXYZ(i, x / r, y / r, 0);
    }
  }
  return mergeVertices(rounded, 0.0005);
}
export function turned(profile: XY[], sides = 32) {
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    sides,
  );
}
export function bend(
  geo: BufferGeometry,
  fn: (x: number, y: number, z: number) => Point,
) {
  if (!geo.index) {
    geo.deleteAttribute("uv");
    geo.deleteAttribute("normal");
    geo = mergeVertices(geo, 0.0001);
  }
  const p = geo.getAttribute("position");
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, ...fn(p.getX(i), p.getY(i), p.getZ(i)));
  geo.computeVertexNormals();
  return geo;
}
const identity: Point = [0, 0, 0];
const unit: Point = [1, 1, 1];

// One workshop per moving subassembly. Identical parts become instances and
// the remaining single pieces are welded into a draw per material.
export class Workshop {
  private basis = new Matrix4();
  private shapes = new Map<string, BufferGeometry>();
  private bins = new Map<Finish, Map<BufferGeometry, Matrix4[]>>();
  swivel(x: number, z: number, angle: number, build: () => void) {
    const saved = this.basis;
    this.basis = saved
      .clone()
      .multiply(new Matrix4().makeTranslation(x, 0, z))
      .multiply(new Matrix4().makeRotationY(angle))
      .multiply(new Matrix4().makeTranslation(-x, 0, -z));
    try {
      build();
    } finally {
      this.basis = saved;
    }
  }
  shape(key: string, create: () => BufferGeometry) {
    const found = this.shapes.get(key);
    if (found) return found;
    const g = create();
    this.shapes.set(key, g);
    return g;
  }
  place(
    f: Finish,
    g: BufferGeometry,
    at: Point = identity,
    rotation: Point | Quaternion = identity,
    scale: Point = unit,
  ) {
    const materials = this.bins.get(f) ?? new Map<BufferGeometry, Matrix4[]>();
    this.bins.set(f, materials);
    const copies = materials.get(g) ?? [];
    materials.set(g, copies);
    const q =
      rotation instanceof Quaternion
        ? rotation
        : new Quaternion().setFromEuler(new Euler(...rotation));
    copies.push(
      new Matrix4()
        .compose(vector(at), q, vector(scale))
        .premultiply(this.basis),
    );
  }
  box(
    f: Finish,
    at: Point,
    size: Point,
    radius = 0,
    rotation: Point = identity,
  ) {
    const g = radius
      ? this.shape(
          `b${size}:${radius}`,
          () => new RoundedBoxGeometry(...size, radius < 1.65 ? 1 : 3, radius),
        )
      : this.shape("cube", () => new BoxGeometry());
    this.place(f, g, at, rotation, radius ? unit : size);
  }
  rod(f: Finish, from: Point, to: Point, r: number, sides = 16) {
    const a = vector(from),
      b = vector(to),
      v = b.sub(a);
    const length = v.length();
    // Both ends of the strings and the damper wires terminate inside a part.
    const embedded =
      f === "wire" || f === "copper" || (f === "steel" && r <= 0.8);
    const g = this.shape(
      `rod${sides}:${embedded}`,
      () => new CylinderGeometry(1, 1, 1, sides, 1, embedded),
    );
    this.place(
      f,
      g,
      a.addScaledVector(v, 0.5).toArray(),
      new Quaternion().setFromUnitVectors(up, v.normalize()),
      [r, length, r],
    );
  }
  group(materials: Record<Finish, Material>, name: string) {
    const group = new Group();
    group.name = name;
    for (const [finish, bin] of this.bins) {
      const single: BufferGeometry[] = [];
      const mat = materials[finish];
      function add(mesh: Mesh) {
        mesh.name = finish;
        mesh.castShadow = finish !== "thread";
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      for (const [geo, copies] of bin) {
        if (copies.length >= 4) {
          const m = new InstancedMesh(geo, mat, copies.length);
          copies.forEach((transform, i) => {
            m.setMatrixAt(i, transform);
          });
          add(m);
        } else {
          for (const transform of copies) {
            const g = geo.index ? geo.toNonIndexed() : geo.clone();
            // Project wood and cast textures in real millimetres, independent of UV charts.
            g.deleteAttribute("uv");
            g.applyMatrix4(transform);
            single.push(g);
          }
        }
      }
      if (single.length) add(new Mesh(mergeGeometries(single), mat));
    }
    group.scale.setScalar(0.001);
    return group;
  }
}
