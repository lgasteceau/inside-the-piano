import { type Group, Mesh, Shape } from "three";
import { panel, Workshop } from "../grand-d/workshop";
import { assembly, type Part } from "../grand-key/assembly";
import { finishSet } from "../grand-key/finishes";
import { course, tangent } from "../grand-key/motion";
import { release } from "../grand-key/partition";
import * as builders from "./linkage";
import { Mill } from "./maple";
import { fitPilot } from "./pilot";
import { type Pose, sample, stringPhase } from "./regulation";
import { springArms } from "./repetition";

// Form a single lacquered block with a soft return at each end. The
// height of the upper arris and the seat on the felt are inherited from D.
// This is the Do4 only. Its two grooved pads still bear on the original wires.
function damperBlock(group: Group) {
  const block = group.children.find((o) => o.name === "damper"),
    cap = group.getObjectByName("damperCap");
  if (!(block instanceof Mesh) || !(cap instanceof Mesh))
    throw Error("Étouffoir du Do4 introuvable");
  const s = new Shape();
  s.moveTo(-26.37, 0.63);
  s.lineTo(26.37, 0.63);
  s.lineTo(26.37, 7.36);
  s.quadraticCurveTo(26.37, 9.77, 23.2, 9.77);
  s.lineTo(-23.2, 9.77);
  s.quadraticCurveTo(-26.37, 9.77, -26.37, 7.36);
  s.closePath();
  const body = panel(s, 10, 0.63, 3);
  body.rotateY(Math.atan(course.slope) - Math.PI / 2);
  body.translate(course.at(281), course.level + course.r + 12, 281);
  block.geometry.dispose();
  block.geometry = body;
  cap.removeFromParent();
  cap.geometry.dispose();
}

// Keep the validated D insert, key, strings, frame, supports and pivots. The
// new castings reuse their transform nodes, IDs, pick targets and camera data.
// Dispose the superseded geometry before it can enter the GPU cache.
export function action() {
  const rig = assembly();
  const alternate = new Workshop();
  damperBlock(rig.parts.damper);
  fitPilot(rig.parts.key);
  const palettes = new Map<Part, ReturnType<typeof finishSet>>();
  for (const [part, build] of Object.entries(builders) as [
    keyof typeof builders,
    (work: Workshop) => void,
  ][]) {
    const work =
      part === "lever" || part === "hammer" ? new Mill() : new Workshop();
    const materials = finishSet(part, rig.ao.sky);
    const bone = rig.parts[part];
    palettes.set(part, materials);
    if (part === "hammer") builders.hammer(work, alternate);
    else build(work);
    const geometry = work.group(materials.palette, part);
    release(bone);
    bone.clear();
    bone.add(...geometry.children.slice());
    if (part === "hammer")
      for (const mesh of bone.children) mesh.layers.enable(2);
  }
  const wire = palettes.get("lever")?.palette.drawn;
  if (!wire) throw Error("Ressort sans matériau");
  const arms = springArms(wire);
  rig.parts.lever.add(arms.mesh);
  arms.update(sample(0));
  return {
    ...rig,
    cover() {
      const set = palettes.get("hammer");
      if (!set) throw Error("Finition du marteau absente");
      const wool = alternate
        .group(set.palette, "cover")
        .getObjectByName("wool");
      if (!(wool instanceof Mesh)) throw Error("Garniture du marteau absente");
      // Extrusion mitres can overshoot the analytic apex by a fraction
      // of a micron. Trim them to the shared plane of the three wires.
      const p = wool.geometry.getAttribute("position");
      for (let i = 0; i < p.count; i++)
        if (p.getY(i) > tangent) p.setY(i, tangent);
      return wool.geometry;
    },
    select(part: string) {
      rig.select(part);
      for (const [name, set] of palettes)
        set.select(name === part || (name === "lift" && part === "damper"));
    },
    move(pose: Pose, seconds: number) {
      arms.update(pose);
      // Only the unison reads phase in this geometric binding.
      rig.move({ ...pose, phase: stringPhase(pose.phase) }, seconds);
    },
    dispose() {
      rig.dispose();
      for (const set of palettes.values())
        for (const material of set.made) material.dispose();
    },
  };
}
