import { type Group, type Mesh, type Object3D, Vector3 } from "three";
import type { Rig } from "../grand-key/assembly";
import { CasingMotion, movingLid } from "./casing";
import type { Item } from "./course";
import type { Mask, Nav } from "./visit";

export function casing(n: Nav) {
  const obs = n.mode === "observer";
  const focus = n.macro || n.isolated;
  const internal =
    focus && ["frame", "strings", "board", "pins"].includes(n.piece);
  return {
    open: !obs || n.setting !== "ferme" || (focus && n.piece === "cover"),
    exposed:
      !obs ||
      internal ||
      (n.setting === "demonte" && !(focus && n.piece === "cover")),
    // An isolated assembly is shown in its mounting position.
    spread: obs && n.setting === "eclate" && !focus,
  };
}
const separation: Record<string, [number, number, number]> = {
  keyboard: [0.025, 0.016, 0.495],
  soundboard: [-0.193, 0.448, -0.085],
  plate: [-0.025, 0.838, -0.045],
  courses: [0.145, 1.237, 0.013],
  cover: [-0.065, 1.641, -0.107],
  desk: [0.034, 0.341, 0.375],
  lyre: [-0.2, 0.006, 0.252],
  prop: [-0.065, 1.641, -0.107],
};
const family: Record<string, number> = {
  plate: 1,
  courses: 2,
  soundboard: 3,
  keyboard: 4,
  lyre: 4,
};
function pieceOf(name: string, finish: string): Item | null {
  switch (name) {
    case "keyboard":
    case "fallboard":
    case "backRail":
      return "keys";
    case "cover":
    case "prop":
    case "desk":
      return "cover";
    case "soundboard":
      return "board";
    case "plate":
      return "frame";
    case "lyre":
      return "lyre";
    case "courses":
      return ["steel", "pinTop", "thread", "walnut"].includes(finish)
        ? "pins"
        : "strings";
    default:
      return null;
  }
}
type Node = {
  obj: Object3D;
  home: Vector3;
  role: string;
  on: boolean;
  initial: boolean;
  mask: Mask;
};
export function attach(body: Group, rig: Rig) {
  const binding = rig.install(body);
  const piano = body.getObjectByName("keyboard")?.parent;
  if (!piano) throw Error("Corps du piano absent");
  const stages: Node[] = piano.children.map((obj) => ({
    obj,
    home: obj.position.clone(),
    role: obj.name.replace(/^key-/, ""),
    on: true,
    initial: obj.visible,
    mask: 0,
  }));
  const motion = new CasingMotion();
  const lid = movingLid(piano as Group);
  let lidMask: Mask = 0,
    wasObserver = true;
  const swapped = new Map<Object3D, boolean>();
  for (const { original, context } of binding.swaps) {
    swapped.set(original, true);
    swapped.set(context, false);
  }
  // Individual pin finishes share a batched group with the courses.
  const member = new Map<Object3D, Item | null>();
  const extras = body.children.filter(
    (obj) =>
      obj !== piano &&
      obj.type === "Mesh" &&
      ((obj as Mesh).material as { type?: string }).type ===
        "MeshStandardMaterial",
  );
  for (const node of stages)
    for (const obj of node.obj.children)
      member.set(obj, pieceOf(node.role, obj.name));
  const ground = () => body.children.find((g) => g.name.startsWith("ground-"));
  let active = true,
    background = false,
    housing = true,
    isolate = false,
    explode = false,
    visible = true;
  let dim = false,
    nakedStrings = false,
    asCase = false;
  function restore() {
    lid.joint.visible = false;
    binding.switchModel(true);
    for (const node of stages) {
      if (
        node.role === "cover" ||
        node.role === "prop" ||
        node.role === "desk"
      ) {
        node.obj.visible = node.initial;
        continue;
      }
      node.obj.visible =
        node.obj.name === node.role && node.role !== "keycover";
    }
    for (const node of stages) {
      node.obj.position.copy(node.home);
      for (const obj of node.obj.children) obj.visible = true;
    }
    const floor = ground();
    if (floor) floor.visible = true;
    for (const obj of extras) obj.visible = true;
    for (const o of Object.values(rig.parts)) o.visible = true;
  }
  function prepare(n: Nav, snap = false) {
    const show = n.mode === "observer",
      { spread } = casing(n);
    const movingToStudy = wasObserver && !show;
    const arriving = show && !wasObserver;
    wasObserver = show;
    const plan = casing({ ...n, mode: "observer" });
    // Bring an exploded piano back together before crossing into the
    // isolated action. On the way back let the ghost clear first.
    if (!show) {
      plan.spread = false;
      if (n.reading === "ghost") plan.exposed = true;
    }
    motion.set(
      plan,
      performance.now(),
      snap || (!show && !movingToStudy) || n.isolated,
      arriving && spread ? 575 : 0,
    );
    active = !spread;
    nakedStrings = n.piece === "strings";
    housing = show;
    isolate = n.isolated && show;
    explode = spread;
    visible = !show || (isolate ? n.piece === "keys" : n.masks[4] === 0);
    asCase = show && !isolate;
    binding.switchModel(spread, asCase);
    lidMask = n.masks[0];
    background = !!(show && (isolate || n.masks.some((s) => s === 1)));
    for (const row of stages) {
      const { obj, role } = row;
      row.initial = row.on = obj.visible;
      row.mask = show ? n.masks[family[role] ?? 0] : 0;
      if (isolate) {
        const isPart =
          (role === "keyboard" && n.piece === "keys") ||
          (role === "lyre" && n.piece === "lyre") ||
          (role === "cover" && n.piece === "cover") ||
          (role === "courses" &&
            (n.piece === "strings" || n.piece === "pins")) ||
          (role === "soundboard" && n.piece === "board") ||
          (role === "plate" && n.piece === "frame");
        row.mask = isPart ? 0 : role === "cabinet" || role === "legs" ? 1 : 2;
        if (isPart && role === "courses") {
          for (const child of obj.children)
            child.visible = member.get(child) === n.piece;
        }
      }
      if (spread && role === "prop") row.on = false;
      if (role === "desk" && spread) row.on = false;
    }
    dim = !!(show && (isolate || n.masks[0] !== 0));
    locate();
    present(false, false);
  }
  const away = new Vector3();
  function locate() {
    const f = motion.pose.spread;
    const split = explode || f > 0;
    if (active === split) {
      active = !split;
      binding.switchModel(split, asCase);
    }
    for (const row of stages) {
      const vector = separation[row.role];
      if (vector)
        row.obj.position
          .copy(row.home)
          .addScaledVector(away.fromArray(vector), f);
      const original = swapped.get(row.obj);
      if (original !== undefined) row.on = original === split;
    }
    if (motion.moving) lid.apply(motion.pose);
  }
  function tick(now: number, snap = false) {
    if (!motion.moving) return false;
    if (snap) motion.finish();
    else motion.tick(now);
    locate();
    return motion.moving;
  }
  // In a separate depth pass, masked parts never intercept inspection rays.
  function present(behind: boolean, section: boolean) {
    if (asCase !== (!section && !isolate)) {
      asCase = !section && !isolate;
      binding.switchModel(!active, asCase);
    }
    const moving = motion.moving;
    lid.joint.visible =
      moving && (section ? behind : lidMask === (behind ? 1 : 0));
    for (const row of stages) {
      const lifted =
        moving &&
        (row.role === "cover" || row.role === "desk" || row.role === "prop");
      row.obj.visible =
        !lifted && row.on && (section ? behind : row.mask === (behind ? 1 : 0));
    }
    for (const obj of extras)
      obj.visible = !dim && (section ? behind : !behind);
    const floor = ground();
    if (floor)
      floor.visible =
        !dim && motion.pose.spread < 0.012 && (section ? behind : !behind);
    rig.root.visible = !behind && (section || active);
    for (const [name, obj] of Object.entries(rig.parts)) {
      obj.visible = section
        ? name !== "stand"
        : name !== "stand" &&
          (name === "strings" || name === "damper"
            ? (!isolate || nakedStrings) &&
              stages.some((r) => r.role === "courses" && r.on && r.mask === 0)
            : visible && (!isolate || name === "key"));
    }
  }
  return {
    prepare,
    // Compilation traverses the materials bound right now. Use the actual
    // cutaway finishes for the key, strings and damper, then put back both
    // the housing finish and the current layer masks before yielding.
    warmSection(compile: () => void) {
      const shown = binding.swaps.map(({ original, context }) => [
        original.visible,
        context.visible,
      ]);
      try {
        binding.switchModel(!active, false);
        compile();
      } finally {
        binding.switchModel(!active, asCase);
        binding.swaps.forEach(({ original, context }, i) => {
          [original.visible, context.visible] = shown[i];
        });
      }
    },
    tick,
    get pose() {
      return motion.pose;
    },
    get moving() {
      return motion.moving;
    },
    present,
    restore,
    get hasUnderlay() {
      return background && housing;
    },
    part: (obj: Object3D) => member.get(obj),
    dispose() {
      restore();
      lid.dispose();
      binding.detach();
    },
  };
}
export type Layout = ReturnType<typeof attach>;
