import {
  BufferAttribute,
  type BufferGeometry,
  Mesh,
  type Object3D,
  StaticDrawUsage,
} from "three";

// D batches unlike primitives into a single, non-indexed mesh per finish.
// Recover shared vertices for those batches, including their reflections.
// Match all six float bit patterns. A crease must keep both normals and a
// bevel must retain its exact footprint. Triangle order and ray hits stay put.
export function indexBatch(geometry: BufferGeometry) {
  const { position, normal } = geometry.attributes;
  if (
    geometry.index ||
    Object.keys(geometry.attributes).length !== 2 ||
    Object.keys(geometry.morphAttributes).length !== 0 ||
    ![position, normal].every(
      (a) =>
        a instanceof BufferAttribute &&
        a.usage === StaticDrawUsage &&
        a.array instanceof Float32Array &&
        a.itemSize === 3 &&
        !a.normalized,
    ) ||
    position.count % 3 !== 0 ||
    position.count !== normal.count ||
    position.count < 384
  )
    return;
  const size = position.count;
  const words = (a: Float32Array) =>
    new Uint32Array(a.buffer, a.byteOffset, a.length);
  const p = words(position.array as Float32Array),
    n = words(normal.array as Float32Array);
  const mask = 2 ** Math.ceil(Math.log2(size * 1.5)) - 1;
  const table = new Uint32Array(mask + 1),
    compact = new Uint32Array(size);
  let unique = 0;
  for (let i = 0, j = 0; i < size; i++, j += 3) {
    let hash =
      Math.imul(p[j], 0x9e3779b1) ^
      Math.imul(p[j + 1], 0x85ebca77) ^
      Math.imul(p[j + 2], 0xc2b2ae3d);
    hash ^=
      Math.imul(n[j], 0xc2b2ae3d) ^
      Math.imul(n[j + 1], 0x9e3779b1) ^
      Math.imul(n[j + 2], 0x85ebca77);
    hash ^= hash >>> 16;
    let slot = hash & mask;
    while (table[slot]) {
      const u = (table[slot] - 1) * 3;
      if (
        p[u] === p[j] &&
        p[u + 1] === p[j + 1] &&
        p[u + 2] === p[j + 2] &&
        n[u] === n[j] &&
        n[u + 1] === n[j + 1] &&
        n[u + 2] === n[j + 2]
      )
        break;
      slot = (slot + 1) & mask;
    }
    if (!table[slot]) {
      table[slot] = i + 1;
      compact[i] = unique++;
    } else compact[i] = compact[table[slot] - 1];
  }
  if (unique * 4 >= size * 3) return;
  const points = new Float32Array(3 * unique),
    normals = new Float32Array(3 * unique);
  for (let i = 0, from = 0, next = 0; i < size; i++, from += 3) {
    if (compact[i] !== next) continue;
    const dest = 3 * next++;
    for (let k = 0; k < 3; k++) {
      points[dest + k] = position.array[from + k];
      normals[dest + k] = normal.array[from + k];
    }
  }
  // The cabinet may have been used for the initial occlusion map already.
  geometry.dispose();
  geometry.setAttribute("position", new BufferAttribute(points, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setIndex(
    new BufferAttribute(unique < 65535 ? new Uint16Array(compact) : compact, 1),
  );
}

export function indexStatic(...objects: Object3D[]) {
  for (const root of objects)
    root.traverse((child) => {
      if (child instanceof Mesh) indexBatch(child.geometry);
    });
}
