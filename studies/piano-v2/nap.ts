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
import { indexBatch } from "./vertices";
import {
  centre,
  course,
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

// Reserve the short curls for the edges of a cut. In the damper frame
// these are the two ends of each of the 17.8 mm pads, not two vertical
// planes in the room. Keep every strand outside the bearing surfaces.
function fringe(p: Vector3, pad: boolean) {
  if (!pad) {
    if (p.y > tangent - 0.95 || Math.abs(p.x - x) < 4.57) return false;
    const h = p.y - tangent + 15.35;
    return (
      Math.hypot(p.z - 312, Math.max(h, 0)) > 14.19 + Math.min(h, 0) * 0.137
    );
  }
  if (p.y < 889.38 || p.y > 898.51) return false;
  const norm = Math.hypot(1, course.slope);
  const a = p.x - course.at(281),
    b = p.z - 281;
  const cross = Math.abs(a - b * course.slope) / norm;
  const end = Math.abs(Math.abs(b + a * course.slope) / norm - 10.4);
  return cross > 3.94 && end > 8.04;
}

// Sparse tips on the exposed cuts. The pile has no depth or shadow pass,
// cannot intercept a pointer, and fades before a fibre becomes subpixel.
// The contact surfaces stay at the calibrated solid radius.
export function nap(groups: Group[], shaped?: BufferGeometry) {
  const tips: Mesh[] = [];
  const variants = new Map<Mesh, [BufferGeometry, BufferGeometry]>();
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
  // Preserve the very same suede and lining even where the roller and
  // crown share a wool batch. Only the two exposed cuts get new tips.
  const seeds = new Map<Mesh, Uint32Array>();
  function scatter(group: Group, brushed = false) {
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
      const hammer = group.name === "hammer";
      const geometry =
        brushed && hammer && mesh.name === "wool" && shaped
          ? shaped
          : mesh.geometry;
      const attr = geometry.getAttribute("position");
      const pad = group.name === "damper";
      if ((hammer || pad) && !brushed)
        seeds.set(mesh, new Uint32Array(attr.count / 3));
      const starts = seeds.get(mesh);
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
        const crown = hammer && a.z < 342;
        const brush = brushed && light && (crown || pad);
        if (starts) {
          if (!brushed) starts[i / 3] = seed;
          else if (!brush) seed = starts[i / 3];
        }
        const density = brush
          ? (pad ? 4.12 : 3.18) * (0.65 + edge)
          : (hammer ? (a.z > 370 ? 6.7 : light ? 2.19 : 1.44) : 2.44) *
            (0.51 + edge);
        const count = Math.floor(area * density + rand());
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
          // Stray ends on a compacted cheek lie closer to the cut than
          // those of the open pad. These are visible locks, not individual
          // fibres at a claimed diameter or an estimate of bulk density.
          const scale = brush
            ? pad
              ? 0.58
              : 0.29 + 0.152 * edge
            : light
              ? hammer
                ? 0.37
                : 0.321
              : hide
                ? 0.135
                : 0.221;
          const length = scale * (0.32 + rand() ** 1.55);
          cross
            .set(rand() - 0.5, rand() - 0.5, rand() - 0.5)
            .cross(normal)
            .normalize()
            .multiplyScalar(
              (brush ? 0.028 : hide ? 0.01 : 0.012) + 0.014 * rand(),
            );
          tip
            .set(rand() - 0.5, rand() - 0.5, rand() - 0.5)
            .multiplyScalar(length * 1.65)
            .addScaledVector(normal, length)
            .add(p);
          if (brush) {
            // Sweep along the surface instead of extruding straight spikes.
            const curl = (rand() - 0.5) * length;
            tip.addScaledVector(normal, -0.22 * length);
            if (pad) tip.y -= length * 0.31;
            else tip.z += curl;
          }
          p.addScaledVector(normal, -0.021);
          // Never silhouette a loose tip in the actual strike footprint.
          if (hammer && p.z < 342 && tip.y > tangent - 0.06) continue;
          if (group.name === "damper" && tip.y < 888.83) continue;
          const tint = 0.49 + rand() * 0.837;
          if (hammer && p.z > 370 && crossesPlug(p, tip)) continue;
          if (brush) colour.set(pad ? "#ede7dc" : "#d5c79e");
          else colour.copy(mesh.material.color);
          colour.multiplyScalar(tint);
          // Keep the short nap on the suede. Longer wool fibres curve as
          // they leave the mat; the root sits just below the solid cut.
          if (!hide && length > 0.246 && (!hammer || p.z < 342)) {
            curve
              .lerpVectors(p, tip, 0.51)
              .addScaledVector(
                cross,
                ((rand() - 0.5) * (brush ? 0.93 : 0.49) * length) /
                  cross.length(),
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
          vertex(tip, 0, brush ? 0.176 : 0.112);
          // A few shorter, paired wisps break up the hard die-cut line.
          // Reuse a single draw and taper both to a point. Every vertex
          // remains below the strike or above the top of the neutral wire.
          if (brush && fringe(p, pad)) {
            for (const sign of [-1, 1]) {
              curve
                .lerpVectors(p, tip, 0.45 + 0.25 * rand())
                .addScaledVector(cross, sign * (2 + 3 * rand()));
              if (pad ? curve.y < 888.87 : curve.y > tangent - 0.11) continue;
              vertex(p, sign * 0.67, 0.62);
              vertex(p, sign * 2.08, 0.53);
              vertex(curve, 0, 0.103);
            }
          }
        }
      }
    }
    if (!points.length) return;
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(points, 3));
    geo.setAttribute("color", new Float32BufferAttribute(shades, 4));
    return geo;
  }
  for (const group of groups) {
    const geo = scatter(group);
    if (!geo) continue;
    const fibres = new Mesh(geo, material);
    fibres.name = "pile";
    fibres.visible = false;
    fibres.raycast = () => {};
    group.add(fibres);
    tips.push(fibres);
  }
  // Scatter before the static batch is indexed. Reuse one mesh and one
  // draw per part, including when alternating the comparison indefinitely.
  for (const fibres of tips) {
    const group = fibres.parent as Group;
    if (!shaped || (group.name !== "hammer" && group.name !== "damper"))
      continue;
    const alt = scatter(group, true);
    if (!alt) continue;
    if (group.name === "hammer") {
      const head = group.getObjectByName("wool") as Mesh;
      indexBatch(shaped);
      variants.set(head, [head.geometry, shaped]);
    }
    variants.set(fibres, [fibres.geometry, alt]);
  }
  seeds.clear();
  function profile(brushed: boolean) {
    for (const [mesh, choices] of variants)
      mesh.geometry = choices[brushed ? 1 : 0];
  }
  return {
    profile,
    display(pixels: number) {
      const alpha = ease((pixels - 5.2) / 10.1);
      material.opacity = alpha;
      for (const m of tips) m.visible = alpha > 0;
    },
    dispose() {
      profile(false);
      for (const [, alt] of variants.values()) alt.dispose();
      variants.clear();
      material.dispose();
    },
  };
}
