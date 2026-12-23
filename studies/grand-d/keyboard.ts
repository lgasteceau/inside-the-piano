import { BufferGeometry, Float32BufferAttribute, Shape, Vector3 } from "three";
import { panel, path, type Workshop } from "./workshop";

const pitch = 23.72;
const sharpOffsets = new Map([
  [1, -1.7],
  [3, 1.7],
  [6, -2.25],
  [8, 0],
  [10, 2.25],
]);
export function keyLayout() {
  let white = 0;
  return Array.from({ length: 88 }, (_, i) => {
    const midi = 21 + i;
    const offset = sharpOffsets.get(midi % 12);
    const x = (white - 26) * pitch;
    if (offset !== undefined) return { midi, x: x + offset, sharp: true };
    white++;
    return { midi, x: x + pitch * 0.5, sharp: false };
  });
}

// A phenolic key has a crown, two radiused longitudinal edges and a
// separate blended front plane. Sweep a symmetric profile up the nose.
export function sharpKey() {
  const half = [
    [0, 738.8],
    [5.3, 738.8],
    [5.62, 739.05],
    [5.68, 739.29],
    [5.64, 741.3],
    [4.99, 750.23],
    [4.8, 751.23],
    [4.43, 752.1],
    [3.75, 752.68],
    [2.5, 752.94],
    [0, 753.07],
  ];
  const section = [
    ...half,
    ...half
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  ];
  const count = section.length;
  const v: number[] = [],
    triangles: number[] = [];
  // Mirror the diagonal of each quad too, so both sides of the crowned
  // face hit the same depth between vertices.
  const joinRing = (j: number, k: number, l: number) => {
    if (j < count / 2) triangles.push(k, l, k + count, l, l + count, k + count);
    else triangles.push(k, l, l + count, k, l + count, k + count);
  };
  const rings = [
    [0, 0],
    [0.45, 0],
    [0.98, 0],
    [1, 0.085],
    [1.26, 0.265],
    [1.44, 0.55],
    [1.55, 0.94],
    [1.56, 1.31],
  ];
  for (const [i, [end, fillet]] of rings.entries())
    for (const [j, [x, y]] of section.entries()) {
      const h =
        y +
        Math.sign(744.5 - y) * fillet * Math.min(1, Math.abs(y - 744.5) / 5.7);
      const z = i === 0 ? 580 : i === 1 ? 635 : 679.9 - 0.344 * (h - 739) + end;
      v.push(x * (1 - fillet * 0.2), h, z);
      const k = i * count + j,
        l = i * count + ((j + 1) % count);
      if (i < rings.length - 1) joinRing(j, k, l);
    }
  // The sloping front is very slightly crowned. An analytic normal at
  // each vertex lets a panel reflection move continuously over the nose.
  const crown = 0.277;
  const face = (x: number, y: number) => {
    const a = x / 4.61,
      b = (y - 745.9) / 6.31;
    const z = 681.46 - 0.344 * (y - 739) + crown * (1 - a * a) * (1 - b * b);
    const normal = new Vector3(
      (crown * 2 * a * (1 - b * b)) / 4.61,
      0.344 + (crown * 2 * b * (1 - a * a)) / 6.31,
      1,
    ).normalize();
    return { z, normal };
  };
  const last = (rings.length - 1) * count;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < count; j++) {
      const scale = 1 - i / 4;
      const x = v[(last + j) * 3] * scale;
      const y = 745.9 + (v[(last + j) * 3 + 1] - 745.9) * scale;
      const { z } = face(x, y);
      const start = last + i * count;
      const k = start + j,
        l = start + ((j + 1) % count);
      if (i === 0) v[k * 3 + 2] = z;
      else v.push(x, y, z);
      if (i < 3) joinRing(j, k, l);
      else triangles.push(k, l, start + count);
    }
  v.push(0, 745.9, face(0, 745.9).z);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(v, 3));
  g.setIndex(triangles);
  // Area-weighted triangle normals give uneven highlights where a ninety
  // millimetre side meets the submillimetre fillets. Use the true transverse
  // and longitudinal tangents instead. The last ring belongs to the nose.
  const normals: number[] = [];
  const point = (i: number, j: number) =>
    new Vector3().fromArray(v, 3 * (i * count + ((j + count) % count)));
  const bisect = (a: Vector3, b: Vector3, c: Vector3) =>
    c.sub(b).normalize().add(b.sub(a).normalize()).normalize();
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < count; j++) {
      const u = bisect(point(i, j - 1), point(i, j), point(i, j + 1));
      const s =
        i < 3
          ? new Vector3(0, 0, 1)
          : bisect(point(i - 1, j), point(i, j), point(i + 1, j));
      const normal = u.cross(s).normalize();
      normals.push(...normal.toArray());
    }
  for (let k = last * 3; k < v.length; k += 3)
    normals.push(...face(v[k], v[k + 1]).normal.toArray());
  g.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  return g;
}

// The original C pose leaves its keyboard visible. The three closed Toyo
// frames additionally require a fallboard, clear of the tallest accidentals.
export function keyCover(w: Workshop) {
  const form = new Shape();
  // The return of the fallboard rolls down over the key slip at
  // the front. Behind the sharps it curves up to the narrow fixed panel.
  form.moveTo(531, 811);
  form.lineTo(547, 811);
  form.bezierCurveTo(552, 786, 568, 777.2, 605, 776.3);
  form.bezierCurveTo(640, 775.5, 664, 775.4, 686, 778.7);
  form.bezierCurveTo(705, 781.6, 717, 782.1, 727, 780.2);
  form.bezierCurveTo(744, 777, 750, 767, 750, 748);
  form.lineTo(750, 719);
  form.lineTo(735, 719);
  form.lineTo(735, 745);
  form.bezierCurveTo(735, 758, 732, 762, 718, 762);
  form.lineTo(581, 762);
  form.bezierCurveTo(548, 762, 532, 781, 531, 811);
  w.place("lowered", panel(form, 1236, 1.65), [0, 0, 0], [0, -Math.PI / 2, 0]);
  w.box("lacquer", [0, 718.7, 742], [1236, 3.8, 18], 1.75);
  w.rod("brass", [-611, 809, 534], [611, 809, 534], 3.7, 30);
  w.box("lowered", [0, 812, 536], [1233, 7, 18], 2.96);
  w.box("lowered", [0, 727.4, 749.8], [1231, 5.4, 4.4], 1.9);
}
export function keyboard(w: Workshop, closed = false) {
  if (!closed) {
    // The key reflection aligns with the lip in the reference. The fall
    // slopes gently toward the player instead of receding toward the strings.
    w.box("fall", [0, 838, 576.85], [1280, 185, 24], 3, [0.062, 0, 0]);
    const lip = new Shape();
    lip.moveTo(551, 914);
    lip.lineTo(586, 914);
    lip.bezierCurveTo(606, 914, 607, 932, 591, 934);
    lip.lineTo(551, 934);
    w.place("barrel", panel(lip, 1291, 1.84), [0, 0, 0], [0, -Math.PI / 2, 0]);
    w.box("lacquer", [0, 927, 559], [1338, 6, 47], 2.6);
    w.box("lacquer", [0, 750, 575], [1248, 10, 14], 3);
  }
}
export function keys(w: Workshop) {
  w.box("felt", [0, 744.65, 584], [1241, 4.65, 6.8], 1.68);
  w.box("shadow", [0, 735, 580], [1240, 14, 9]);
  w.box("shadow", [0, 723, 649], [1236, 17, 141]);
  const keys = keyLayout();
  const sharp = sharpKey();
  for (const [i, key] of keys.entries()) {
    const { x } = key;
    if (key.sharp) {
      w.place("resin", sharp, [x, 0, 0]);
      w.box("shadow", [x, 737, 630], [12, 6, 104], 0.35);
    } else {
      const prev = keys[i - 1],
        next = keys[i + 1];
      const edge = pitch / 2 - 0.93;
      const a = prev?.sharp ? prev.x - x + 6.91 : -edge;
      const b = next?.sharp ? next.x - x - 6.91 : edge;
      const top = w.shape(`key${a.toFixed(2)}-${b.toFixed(2)}`, () =>
        panel(
          path(
            [
              [-edge, 731],
              [edge, 731],
              [edge, 683],
              [b, 683],
              [b, 581],
              [a, 581],
              [a, 683],
              [-edge, 683],
            ].filter(
              ([, v], j) =>
                !(
                  v === 683 &&
                  ((j === 3 && b === edge) || (j === 6 && a === -edge))
                ),
            ) as [number, number][],
          ),
          3.7,
          0.61,
          3,
        ),
      );
      w.place("ivory", top, [x, 740.15, 0], [Math.PI / 2, 0, 0]);
      w.box("ivorySide", [x, 727.4, 707], [pitch - 0.83, 21.8, 46.5], 0.78);
      w.box("maple", [x, 726, 632], [13, 21, 105], 0.6);
    }
  }
}
