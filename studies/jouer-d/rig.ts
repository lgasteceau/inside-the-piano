import { InstancedMesh, Matrix4, Mesh, type Object3D, Vector3 } from "three";
import { keyLayout, scalePlan, strike } from "../grand-d/layout";
import type { Piano } from "../jouer/piano";

export type Poses = ReturnType<Piano["pose"]>[];
export const layout = keyLayout();
const plan = scalePlan();
function nearest(x: number, values: number[]) {
  let best = 0;
  for (let i = 1; i < values.length; i++)
    if (Math.abs(x - values[i]) < Math.abs(x - values[best])) best = i;
  return best;
}
const centers = layout.map((k) => k.x);
const whites = layout.filter((k) => !k.sharp);
const whiteCenters = whites.map((k) => k.x);
export function whiteAt(x: number) {
  return whites[nearest(x, whiteCenters)].midi;
}
const dampers = plan.slice(0, 68);
const shift = new Matrix4();
function pivot(y: number, z: number, angle: number) {
  return new Matrix4()
    .makeTranslation(0, y, z)
    .multiply(new Matrix4().makeRotationX(angle))
    .multiply(shift.makeTranslation(0, -y, -z));
}
// Register against the unmodified D, whose instance IDs are local to each finish.
export function rig(root: Object3D) {
  const keyboard = root.getObjectByName("keyboard");
  const courses = root.getObjectByName("courses");
  if (!keyboard || !courses) throw Error("Modèle D incomplet");
  const picks: Mesh[] = [];
  const hit = new Map<Mesh, number[]>();
  const updates: ((poses: Poses, forte: boolean) => void)[] = [];
  const parts = layout.map(() => ({
    keys: 0,
    hammers: 0,
    shanks: 0,
    dampers: 0,
    pads: 0,
  }));
  function instance(
    mesh: InstancedMesh,
    i: number,
    read: (poses: Poses) => number,
    pose: (v: number) => Matrix4,
  ) {
    const rest = new Matrix4(),
      next = new Matrix4();
    mesh.getMatrixAt(i, rest);
    let last = 0;
    updates.push((poses) => {
      const value = read(poses);
      if (last === value) return;
      last = value;
      mesh.setMatrixAt(i, next.multiplyMatrices(pose(value), rest));
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
  // The two outer ivory tops, felt pads and pedal blades were merged by Workshop.
  // Partition by triangle centroid so no triangle straddles two moving pieces.
  function merged(
    mesh: Mesh,
    identify: (x: number, z: number) => number,
    read: (i: number, p: Poses, forte: boolean) => number,
    transform: (v: number) => Matrix4,
  ) {
    const pos = mesh.geometry.getAttribute("position"),
      normal = mesh.geometry.getAttribute("normal");
    if (mesh.geometry.index) throw Error("Maillage D inattendu");
    const base = pos.clone(),
      normals = normal.clone(),
      vec = new Vector3();
    const groups = new Map<number, number[]>();
    for (let j = 0; j < pos.count; j += 3) {
      const id = identify(
        (pos.getX(j) + pos.getX(j + 1) + pos.getX(j + 2)) / 3,
        (pos.getZ(j) + pos.getZ(j + 1) + pos.getZ(j + 2)) / 3,
      );
      if (id < 0) continue;
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id)?.push(j, j + 1, j + 2);
    }
    for (const [id, indices] of groups) {
      let last = 0;
      updates.push((poses, forte) => {
        const value = read(id, poses, forte);
        if (last === value) return;
        last = value;
        const matrix = transform(value);
        for (const j of indices) {
          vec.fromBufferAttribute(base, j).applyMatrix4(matrix);
          pos.setXYZ(j, vec.x, vec.y, vec.z);
          vec.fromBufferAttribute(normals, j).transformDirection(matrix);
          normal.setXYZ(j, vec.x, vec.y, vec.z);
        }
        pos.needsUpdate = normal.needsUpdate = true;
      });
    }
    return groups.keys();
  }
  const tilt = (v: number) => pivot(728, 485, 0.04 * v);
  for (const mesh of keyboard.children) {
    if (!(mesh instanceof Mesh)) continue;
    if (["ivory", "ivorySide", "resin"].includes(mesh.name)) picks.push(mesh);
    if (mesh instanceof InstancedMesh) {
      const ids = [];
      for (let j = 0; j < mesh.count; j++) {
        const m = new Matrix4();
        mesh.getMatrixAt(j, m);
        const i = nearest(m.elements[12], centers);
        ids.push(i + 21);
        instance(mesh, j, (p) => +p[i].down, tilt);
        if (["ivory", "resin"].includes(mesh.name)) parts[i].keys++;
      }
      hit.set(mesh, ids);
    } else if (mesh.name === "ivory") {
      for (const i of merged(
        mesh,
        (x) => whiteAt(x) - 21,
        (i, p) => +p[i].down,
        tilt,
      ))
        parts[i].keys++;
    }
  }
  const lift = (v: number) => new Matrix4().makeTranslation(0, v * 10, 0);
  const padIndex = (x: number, z: number) => {
    let best = 0;
    for (let i = 1; i < 68; i++)
      if (Math.abs(x - dampers[i].at(z)) < Math.abs(x - dampers[best].at(z)))
        best = i;
    return best;
  };
  for (const mesh of courses.children) {
    if (!(mesh instanceof Mesh)) continue;
    if (!(mesh instanceof InstancedMesh)) {
      if (mesh.name === "wool")
        for (const i of merged(mesh, padIndex, (i, p) => +p[i].lift, lift))
          parts[i].pads++;
      continue;
    }
    if (
      mesh.count === 68 &&
      ["damper", "damperCap", "felt", "steel"].includes(mesh.name)
    ) {
      for (let i = 0; i < 68; i++) {
        parts[i].dampers++;
        instance(mesh, i, (p) => +p[i].lift, lift);
      }
    }
    if (mesh.count !== 88) continue;
    const m = new Matrix4();
    mesh.getMatrixAt(0, m);
    const head = mesh.name === "wool",
      shank =
        mesh.name === "maple" &&
        Math.abs(m.elements[14] - (448 + strike) / 2) < 0.01;
    if (!head && !shank) continue;
    for (const [i, note] of plan.entries()) {
      if (head) parts[i].hammers++;
      else parts[i].shanks++;
      // The crown and shank pivot together around the D flange. Solve for
      // contact with the underside of this course, including the bass break.
      const y = note.level - 60 + 15 * (1 - i / 188) - 798,
        z = 448 - strike;
      const theta =
        Math.asin((note.level - note.r - 798) / Math.hypot(y, z)) -
        Math.atan2(y, z);
      instance(
        mesh,
        i,
        (p) => p[i].hammer,
        (v) => pivot(798, 448, theta * v),
      );
    }
  }
  const pedal = root.getObjectByName("lyre")?.getObjectByName("pedal");
  if (pedal instanceof Mesh)
    merged(
      pedal,
      (x) => (x > 32 ? 0 : -1),
      (_i, _p, forte) => +forte,
      (v) => pivot(71, 398, v * 0.088),
    );
  return {
    parts,
    picks,
    hit,
    apply(poses: Poses, forte: boolean) {
      for (const update of updates) update(poses, forte);
    },
  };
}
