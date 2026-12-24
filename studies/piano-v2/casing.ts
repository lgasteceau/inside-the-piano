import {
  ConstantAlphaFactor,
  CustomBlending,
  Group,
  type Material,
  Mesh,
  OneMinusConstantAlphaFactor,
  Quaternion,
  Vector3,
} from "three";
import {
  aperture,
  cover,
  desk,
  foldAxis,
  foldZ,
  lidPivot,
  prop,
  propBase,
  propTip,
  storedTip,
} from "../grand-d/cabinet";
import type { Finish } from "../grand-d/surfaces";
import { Workshop } from "../grand-d/workshop";
import { clamp, ease } from "../grand-key/motion";
import { type Palette, release } from "../grand-key/partition";

export type LayoutPose = { opening: number; lifted: number; spread: number };
type Plan = { open: boolean; exposed: boolean; spread: boolean };
type Path = { start: number; ms: number; from: LayoutPose; target: LayoutPose };
const same = (a: LayoutPose, b: LayoutPose) =>
  a.opening === b.opening && a.lifted === b.lifted && a.spread === b.spread;

// Also used by the projection and labels, so a tab change cannot advance
// one frame before the movable groups. Interrupted flights resume in place.
export class CasingMotion {
  pose: LayoutPose = { opening: 1, lifted: 0, spread: 0 };
  private path: Path | null = null;
  private first = true;
  get moving() {
    return !!this.path;
  }
  set(plan: Plan, now: number, snap = false, delay = 0) {
    const target = {
      opening: +plan.open,
      lifted: +plan.exposed,
      spread: +plan.spread,
    };
    if (snap || this.first || same(this.pose, target)) {
      this.first = false;
      this.pose = target;
      this.path = null;
      return;
    }
    if (this.path && same(this.path.target, target)) return;
    const from = this.pose;
    const ms = Math.max(
      220,
      Math.abs(from.opening - target.opening) * 970,
      Math.abs(from.spread - target.spread) * 670,
      Math.abs(from.lifted - target.lifted) * 540,
    );
    this.path = { from, target, start: now + delay, ms };
  }
  tick(now: number) {
    if (!this.path) return false;
    const { start, ms, from, target } = this.path;
    const p = clamp((now - start) / ms);
    if (p === 1) {
      this.pose = target;
      this.path = null;
      return false;
    }
    const t = ease(p);
    // Finish folding before carrying the detached lid upwards.
    const u =
      from.opening === target.opening
        ? t
        : target.opening === 1
          ? ease((p - 0.34) / 0.66)
          : ease(p / 0.66);
    this.pose = {
      opening: from.opening + (target.opening - from.opening) * t,
      lifted: from.lifted + (target.lifted - from.lifted) * u,
      spread: from.spread + (target.spread - from.spread) * u,
    };
    return true;
  }
  finish() {
    if (this.path) this.pose = this.path.target;
    this.path = null;
  }
}

// Reuse the exact D cutting list. Separate the moving pieces *before*
// Workshop batches by finish. The original two complete covers are used
// at rest, including the planar reflection on the open one.
class Hinged extends Workshop {
  leaf = new Workshop();
  clevis = new Workshop();
  constructor(private part: "lid" | "desk" | "prop") {
    super();
  }
  override place(...args: Parameters<Workshop["place"]>) {
    const [f, , center = [0, 0, 0], rotation] = args;
    const [, y, z] = center;
    const hinged =
      this.part === "lid"
        ? z > foldZ
        : this.part === "desk"
          ? f === "lacquer" && y === 949 && z === 461
          : rotation instanceof Quaternion &&
            y === propBase[1] &&
            z === propBase[2] &&
            center[0] === propBase[0] &&
            (f === "lacquer" || f === "brass");
    if (hinged) this.leaf.place(...args);
    else if (this.part === "prop" && y !== 918) this.clevis.place(...args);
    else super.place(...args);
  }
}
const pivot = new Vector3(...lidPivot).multiplyScalar(0.001);
const foldAt = new Vector3(0, foldAxis * 0.001, foldZ * 0.001);
const rackAt = new Vector3(0, 0.949, 0.461);
const postAt = new Vector3(...propBase).multiplyScalar(0.001);
const up = new Vector3(0, 1, 0);
const stowed = new Vector3(...storedTip)
  .sub(new Vector3(...propBase))
  .normalize();
const raised = new Vector3(...propTip)
  .sub(new Vector3(...propBase))
  .normalize();
const turnPost = new Quaternion().setFromUnitVectors(stowed, raised);
const yaw = Math.atan2(-stowed.z, stowed.x);
function fix(o: Group, point: Vector3) {
  o.position.copy(point).applyQuaternion(o.quaternion).negate().add(point);
}
export function movingLid(piano: Group) {
  const colours = {} as Palette;
  piano.traverse((o) => {
    if (o instanceof Mesh && o.name && !Array.isArray(o.material))
      colours[o.name as Finish] = o.material;
  });
  const lid = new Hinged("lid"),
    deskTop = new Hinged("desk"),
    support = new Hinged("prop");
  cover(lid, false);
  desk(deskTop, false);
  prop(support, false);
  const joint = new Group();
  joint.name = "transition";
  const materials: Material[][] = [[], []];
  function part(stock: Workshop, index: number) {
    const part = stock.group(colours, "joint");
    for (const node of part.children) {
      if (!(node instanceof Mesh)) continue;
      // At intermediate angles use D's studio map. A frozen reflection in
      // the old lid plane would slide over the wood during this movement.
      const source =
        node.name === "lid" ? colours.lacquer : (node.material as Material);
      const m = source.clone();
      m.onBeforeCompile = source.onBeforeCompile;
      m.customProgramCacheKey = () => source.customProgramCacheKey();
      // Keep the compiled opaque D shaders, including the iridescent
      // pins. Constant alpha fades without rebuilding shader variants.
      m.blending = CustomBlending;
      m.blendSrc = ConstantAlphaFactor;
      m.blendDst = OneMinusConstantAlphaFactor;
      node.renderOrder = 5;
      node.material = m;
      if (index) node.layers.enable(2);
      node.layers.enable(4);
      materials[index].push(m);
    }
    return part;
  }
  const raisedLid = new Group(),
    deskAndProp = new Group();
  const flap = part(lid.leaf, 0),
    rack = part(deskTop.leaf, 1);
  const pole = part(support.leaf, 1),
    clevis = part(support.clevis, 1);
  // Only for the moving cover. The endpoint geometry stays in D.
  const along = new Vector3();
  flap.name = "leaf";
  rack.name = "rack";
  pole.name = "stick";
  clevis.name = "clevis";
  raisedLid.name = "hinge";
  raisedLid.add(part(lid, 0), flap);
  deskAndProp.add(part(deskTop, 1), rack, part(support, 1), pole, clevis);
  joint.add(raisedLid, deskAndProp);
  joint.visible = false;
  piano.add(joint);
  // Fold the front leaf first, lift on the side hinges, then unfold
  // the desk and set the prop in its cup. Reverse for closing.
  function apply({ opening: p, lifted, spread }: LayoutPose) {
    const swing = ease((p - 0.325) / 0.565);
    flap.rotation.x = -Math.PI * ease(p / 0.415);
    fix(flap, foldAt);
    // Allow the stick to clear the retaining lip by lifting the cover
    // above its playing angle. Lower the cup only after axial alignment.
    const extra =
      0.023 * ease((p - 0.641) / 0.215) * (1 - ease((p - 0.944) / 0.056));
    raisedLid.rotation.z = aperture * swing + extra;
    fix(raisedLid, pivot);
    raisedLid.position.x -= 0.065 * spread + 0.07 * lifted;
    raisedLid.position.z -= 0.107 * spread + 0.196 * lifted;
    raisedLid.position.y += 1.641 * spread + 0.78 * lifted;
    rack.rotation.x = (Math.PI * 0.5 - 0.305) * ease((p - 0.46) / 0.51);
    fix(rack, rackAt);
    const poleRise = ease((p - 0.645) / 0.299);
    pole.quaternion.identity().slerp(turnPost, poleRise);
    fix(pole, postAt);
    // Interpolating azimuth separately can skew this cross-pin by 6°.
    // Recover it from the actual stick axis on every submitted pose.
    along.copy(stowed).applyQuaternion(pole.quaternion);
    clevis.quaternion.setFromAxisAngle(up, Math.atan2(-along.z, along.x) - yaw);
    fix(clevis, postAt);
    // The prop and rack lift out separately from the six-way exhibition.
    const removal = 1 - (1 - lifted) * (1 - ease(spread * 2.7));
    deskAndProp.position.set(0, 0.13 * removal, 0.22 * removal);
    const alpha = [1 - ease((lifted - 0.175) / 0.792), 1 - ease(removal)];
    for (let i = 0; i < 2; i++)
      for (const material of materials[i]) material.blendAlpha = alpha[i];
    raisedLid.visible = alpha[0] > 0.001;
    deskAndProp.visible = alpha[1] > 0.001;
  }
  return {
    joint,
    apply,
    dispose() {
      joint.removeFromParent();
      release(joint);
      for (const m of materials.flat()) m.dispose();
    },
  };
}
