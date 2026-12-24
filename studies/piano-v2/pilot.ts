import {
  BufferGeometry,
  Float32BufferAttribute,
  type Group,
  InstancedMesh,
  Matrix4,
  Mesh,
} from "three";
import { turned, Workshop } from "../grand-d/workshop";
import { capstan, x, type ZY } from "../grand-key/motion";
import type { Palette } from "../grand-key/partition";
import { thread } from "./hardware";

const bore = 0.718;
const rim = 0.811;
const r = 3;
const cutAt = -1.118;
const around = 20,
  through = 12;
const half = Math.PI / 2;

// The camera depth pass cannot see both mouths of this long, narrow
// passage. Approximate the sky visible through the two ends of the bore.
// Smooth the transition only inside the small countersink.
export const passage = `
 vec3 port=stockPoint-vec3(${x.toFixed(5)},${(capstan[1] + cutAt).toFixed(5)},${capstan[0].toFixed(5)});
 float depthInBore=max(0.,3.-length(port.xz)-.01);
 float edgeInBore=1.-smoothstep(.767,.821,length(port.yz));
 outgoingLight*=mix(1.,.064+.936*exp(-4.82*depthInBore),edgeInBore);
`;

// Turn the head around Y, then cross-drill it along X. Each row of the
// cylinder is shortened from both ends at the intersection with the bore.
// Both sides of the countersink share that exact boundary. No dark disc.
export function piercedPilot() {
  const xyz: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  const vertex = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
  ) => {
    const n = Math.hypot(nx, ny, nz);
    xyz.push(x, y, z);
    normals.push(nx / n, ny / n, nz / n);
  };
  function quad(i: number, n: number, outer = false) {
    if (outer) indices.push(i, i + n, i + 1, i + n, i + n + 1, i + 1);
    else indices.push(i, i + 1, i + n, i + n, i + 1, i + n + 1);
  }
  for (const sign of [-1, 1]) {
    const row = around + 1;
    for (let j = -1; j <= through + 1; j++) {
      const a = (Math.PI * j) / through - half;
      const outside = j < 0 || j > through;
      const h = outside ? (j < 0 ? -2.17 : 0) : cutAt + rim * Math.sin(a);
      const trim = outside ? 0 : Math.asin((rim * Math.cos(a)) / r);
      for (let i = 0; i < row; i++) {
        const angle = trim + ((Math.PI - 2 * trim) * i) / around;
        const nx = sign * Math.cos(angle),
          nz = sign * Math.sin(angle);
        if (i < around && j <= through) {
          const k = xyz.length / 3;
          // Split along the short diagonal on both sides of the bore.
          if (i >= around / 2 === j < through / 2)
            indices.push(k, k + row, k + row + 1, k, k + row + 1, k + 1);
          else quad(k, row, true);
        }
        vertex(r * nx, h, r * nz, nx, 0, nz);
      }
    }
  }
  // The wall is bored all the way through. Slight flares at the lips
  // catch the studio reflection even when the axis is almost side-on.
  const bands = [
    [-1, rim, 0, -1],
    [-1, bore, 0.111, -0.41],
    [1, bore, 0.111, 0.41],
    [1, rim, 0, 1],
  ] as const;
  for (let j = 0; j < bands.length; j++) {
    const [side, rad, depth, slope] = bands[j];
    for (let i = 0; i <= through * 2; i++) {
      const a = (Math.PI * i) / through - half;
      const c = Math.cos(a),
        s = Math.sin(a);
      const z = rad * c;
      if (j + 1 < bands.length && i < through * 2)
        quad(xyz.length / 3, through * 2 + 1);
      vertex(
        side * (Math.sqrt(r * r - z * z) - depth),
        cutAt + rad * s,
        z,
        slope,
        -s,
        -c,
      );
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(xyz, 3));
  geo.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

export function pilot(w: Workshop) {
  const [z, y] = capstan;
  const profile = Array.from({ length: 18 }, (_, i): ZY => {
    const a = (i / 17) * half;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  w.place("gold", turned(profile, around * 2), [x, y, z]);
  w.place("gold", piercedPilot(), [x, y, z]);
  w.place(
    "gold",
    turned(
      [
        [0, -2.62],
        [1.84, -2.62],
        [2.65, -2.51],
        [2.903, -2.36],
        [3, -2.17],
      ],
      around * 2,
    ),
    [x, y, z],
  );
  // A chamfered ferrule seats flush on the key at 736 mm. The existing
  // brass shank enters it from below and ends before the drilled passage.
  w.place(
    "gold",
    turned(
      [
        [0, 0],
        [2.84, 0],
        [3.031, 0.126],
        [3.045, 0.24],
        [3.045, 1.37],
        [3.006, 1.429],
        [3.045, 1.493],
        [3.045, 3.519],
        [2.98, 3.725],
        [2.5, 4.03],
        [1.86, 4.05],
        [1.66, 3.93],
        [0, 3.93],
      ],
      36,
    ),
    [x, 736, z],
  );
  thread(w, [x, 739.84, z], [x, 742.62, z], 1.454, 0.598, "gold");
}

// Only the pilot belongs to this batch in the validated Do4. Keep the
// keyfront, weights, shank and check exactly in D's existing pick layers.
export function fitPilot(key: Group) {
  const plug = key.children.find(
    (o) => o.name === "leather" && o instanceof InstancedMesh,
  );
  const head = key.children.find((o) => o.name === "gold");
  if (
    !(plug instanceof InstancedMesh) ||
    plug.count !== 4 ||
    !(head instanceof Mesh)
  )
    throw Error("Garnitures du Do4 introuvables");
  const matrix = new Matrix4();
  plug.getMatrixAt(3, matrix);
  if (Math.abs(matrix.elements[14] - capstan[0]) > 0.001)
    throw Error("Pilote hors axe");
  // The first three instances surround the key weights. The fourth was
  // the old illustration of a hole. Retire only that instance.
  plug.count = 3;
  const stock = new Workshop();
  pilot(stock);
  const group = stock.group({ gold: head.material } as Palette, "pilot");
  const mesh = group.children[0];
  if (group.children.length !== 1 || !(mesh instanceof Mesh))
    throw Error("Pilote incomplet");
  head.geometry.dispose();
  head.geometry = mesh.geometry;
}
