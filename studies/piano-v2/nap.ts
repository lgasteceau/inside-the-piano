import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  type Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector3,
} from "three";
import { encodeFilm } from "../grand-d/film";
import {
  centre,
  ease,
  knuckle,
  restAngle,
  tangent,
  turn,
  x,
} from "../grand-key/motion";

// The maple tongue crosses the felt and leather at the crown. The meshes
// are nested for batching. Keep the pile outside the solid plug, including
// oblique tips whose base lands just beyond the cut.
function crossesPlug(root: Vector3, tip: Vector3) {
  const [z0, y0] = turn([root.z, root.y], centre, restAngle);
  const [z1, y1] = turn([tip.z, tip.y], centre, restAngle);
  return (
    Math.max(y0, y1) >= knuckle[1] - 0.15 &&
    Math.min(z0, z1) <= knuckle[0] + 0.91 &&
    Math.max(z0, z1) >= knuckle[0] - 0.91
  );
}

// Sparse tips on the exposed cuts. The pile has no depth or shadow pass,
// cannot intercept a pointer, and fades before a fibre becomes subpixel.
// The contact surfaces stay at the calibrated solid radius.
export function nap(groups: Group[]) {
  const tips: Mesh[] = [];
  const material = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    side: DoubleSide,
    depthWrite: false,
  });
  material.onBeforeCompile = encodeFilm;
  material.forceSinglePass = true;
  let seed = 8732123;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    normal = new Vector3(),
    curve = new Vector3(),
    tip = new Vector3(),
    p = new Vector3(),
    cross = new Vector3(),
    colour = new Color();
  for (const group of groups) {
    const points: number[] = [],
      shades: number[] = [];
    function vertex(origin: Vector3, width: number, alpha: number) {
      points.push(
        origin.x + width * cross.x,
        origin.y + width * cross.y,
        origin.z + width * cross.z,
      );
      shades.push(colour.r, colour.g, colour.b, alpha);
    }
    for (const mesh of group.children) {
      if (
        !(mesh instanceof Mesh) ||
        mesh instanceof InstancedMesh ||
        !(mesh.material instanceof MeshStandardMaterial) ||
        !["felt", "wool", "bassCut", "leather"].includes(mesh.name)
      )
        continue;
      const attr = mesh.geometry.getAttribute("position");
      const hammer = group.name === "hammer";
      const light = mesh.name === "wool";
      const hide = mesh.name === "bassCut" || mesh.name === "leather";
      for (let i = 0; i < attr.count; i += 3) {
        a.fromBufferAttribute(attr, i);
        b.fromBufferAttribute(attr, i + 1).sub(a);
        c.fromBufferAttribute(attr, i + 2).sub(a);
        normal.crossVectors(b, c);
        const area = normal.length() * 0.5;
        if (!area) continue;
        normal.normalize();
        // Emphasise the visible edge of pressed layers and rolled leather.
        const edge = 1 - Math.abs(normal.x);
        const count = Math.floor(
          area *
            (hammer ? (a.z > 370 ? 6.7 : light ? 2.19 : 1.44) : 2.44) *
            (0.51 + edge) +
            rand(),
        );
        for (let j = 0; j < count; j++) {
          const t = Math.sqrt(rand()),
            s = rand();
          p.copy(a)
            .addScaledVector(b, t * (1 - s))
            .addScaledVector(c, t * s);
          if (
            hammer &&
            (p.y > tangent - 0.58 ||
              (p.z > 370 && p.y < 795 && Math.abs(p.x - x) < 4.92))
          )
            continue;
          if (group.name === "damper" && p.y < 888.83) continue;
          if (group.name === "fork" && normal.y > 0.3) continue;
          if (group.name === "jack" && Math.abs(normal.z) > 0.94) continue;
          const length =
            (light ? (hammer ? 0.37 : 0.321) : hide ? 0.135 : 0.221) *
            (0.32 + rand() ** 1.55);
          cross
            .set(rand() - 0.5, rand() - 0.5, rand() - 0.5)
            .cross(normal)
            .normalize()
            .multiplyScalar((hide ? 0.01 : 0.012) + 0.014 * rand());
          tip
            .set(rand() - 0.5, rand() - 0.5, rand() - 0.5)
            .multiplyScalar(length * 1.65)
            .addScaledVector(normal, length)
            .add(p);
          p.addScaledVector(normal, -0.021);
          // Never silhouette a loose tip in the actual strike footprint.
          if (hammer && p.z < 342 && tip.y > tangent - 0.06) continue;
          if (group.name === "damper" && tip.y < 888.83) continue;
          const tint = 0.49 + rand() * 0.837;
          if (hammer && p.z > 370 && crossesPlug(p, tip)) continue;
          colour.copy(mesh.material.color).multiplyScalar(tint);
          // Keep the short nap on the suede. Longer wool fibres curve as
          // they leave the mat; the root sits just below the solid cut.
          if (!hide && length > 0.246 && (!hammer || p.z < 342)) {
            curve
              .lerpVectors(p, tip, 0.51)
              .addScaledVector(
                cross,
                ((rand() - 0.5) * 0.49 * length) / cross.length(),
              );
            if (hammer && curve.y > tangent - 0.08) continue;
            if (group.name === "damper" && curve.y < 888.86) continue;
            vertex(p, -1, 0.71);
            vertex(p, 1, 0.71);
            vertex(curve, -0.63, 0.526);
            vertex(curve, -0.63, 0.526);
            vertex(p, 1, 0.71);
            vertex(curve, 0.63, 0.526);
            vertex(curve, -0.63, 0.526);
            vertex(curve, 0.63, 0.526);
          } else {
            vertex(p, -1, 0.68);
            vertex(p, 1, 0.68);
          }
          vertex(tip, 0, 0.112);
        }
      }
    }
    if (!points.length) continue;
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(points, 3));
    geo.setAttribute("color", new Float32BufferAttribute(shades, 4));
    const fibres = new Mesh(geo, material);
    fibres.name = "pile";
    fibres.visible = false;
    fibres.raycast = () => {};
    group.add(fibres);
    tips.push(fibres);
  }
  return {
    display(pixels: number) {
      const alpha = ease((pixels - 5.2) / 10.1);
      material.opacity = alpha;
      for (const m of tips) m.visible = alpha > 0;
    },
    dispose() {
      material.dispose();
    },
  };
}
