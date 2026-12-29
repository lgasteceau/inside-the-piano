import { Group, type Material, Mesh, type Object3D } from "three";
import type { Finish } from "../grand-d/surfaces";
import { Workshop } from "../grand-d/workshop";
import { fly, fork, hammer, lever, rails, trestle } from "./action";
import { anchors } from "./anchors";
import { finishSet } from "./finishes";
import { makeDamper, makeFrame, makeKey, makeUnderlever } from "./keywork";
import { proximity } from "./light";
import {
  balance,
  centre,
  jack,
  type Pose,
  repetition,
  sample,
  turn,
  underlever,
  wippen,
  type ZY,
} from "./motion";
import { type Palette, release, split } from "./partition";
import { oscillation, unison } from "./unison";

function axis(piece: Object3D, origin: ZY, a: number, to = origin) {
  const p = turn(origin, [0, 0], a);
  piece.rotation.x = -a;
  piece.position.set(0, to[1] - p[1], to[0] - p[0]);
}
export function assembly() {
  const bins = split();
  const ao = proximity();
  const root = new Group();
  root.name = "Do4";
  root.scale.setScalar(0.001);
  const sets = new Map<string, ReturnType<typeof finishSet>>();
  function build(name: string, fn: (w: Workshop) => void, w = new Workshop()) {
    const set = finishSet(name, ao.sky);
    sets.set(name, set);
    fn(w);
    const obj = w.group(set.palette, name);
    obj.scale.setScalar(1);
    obj.userData.part = name;
    for (const node of obj.children) {
      if (name === "key") node.layers.enable(1);
      if (name === "key" || name === "damper" || name === "hammer")
        node.layers.enable(2);
    }
    root.add(obj);
    return obj;
  }
  const witness = new Group();
  const base = finishSet("D", ao.sky);
  sets.set("D", base);
  const guides = bins.courses.guides.group(base.palette, "D-guide");
  const rest = new Workshop();
  anchors(rest);
  const anchorsOnly = rest.group(base.palette, "support");
  witness.add(
    bins.keyboard.staticNote.group(base.palette, "key-D"),
    bins.courses.staticNote.group(base.palette, "train-D"),
  );
  const parts = {
    frame: build("frame", makeFrame),
    rails: build("rails", rails),
    stand: build("stand", trestle),
    key: build("key", makeKey, bins.keyboard.front),
    lever: build("lever", lever),
    jack: build("jack", fly),
    fork: build("fork", fork),
    hammer: build("hammer", hammer),
    lift: build("lift", makeUnderlever),
    damper: build("damper", makeDamper, bins.courses.head),
    strings: build("strings", () => {}),
  };
  const strings = unison();
  const depth = { value: 0 };
  const stringSet = sets.get("strings");
  if (!stringSet) throw Error("No wire palette");
  const wire = new Mesh(strings.geometry, stringSet.palette.wire);
  wire.name = "wire";
  wire.layers.enable(2);
  wire.receiveShadow = true;
  wire.castShadow = true;
  parts.strings.add(wire);
  function move(p: Pose, secs: number) {
    axis(parts.key, balance, p.key);
    depth.value = p.travel * 0.001;
    axis(parts.lever, wippen, p.wippen);
    axis(parts.jack, jack, p.fly, p.jack);
    axis(parts.fork, repetition, p.forkAngle, p.repetition);
    axis(parts.hammer, centre, p.hammer);
    axis(parts.lift, underlever, p.under);
    parts.damper.position.y = p.lifter;
    strings.update(oscillation(p.phase, secs), secs);
  }
  move(sample(0), 0);
  function select(part: string) {
    for (const [name, set] of sets)
      set.select(name === part || (part === "damper" && name === "lift"));
  }
  // D remains available unmodified in place. These four corresponding
  // sections exchange visibility as a unit, without relocating the instrument.
  function install(housing: Group) {
    const palette = {} as Palette;
    const piano = housing.getObjectByName("keyboard")?.parent;
    if (!piano) throw Error("D keyboard not found");
    piano.traverse((node) => {
      if (node instanceof Mesh && node.name)
        palette[node.name as Finish] = node.material as Material;
    });
    const shells: [Mesh, Material, Material][] = [];
    // Match D’s lacquer, pad finish and the subtle edge grime of the other
    // white keys. Keep the lip shadow registered to the moving key top.
    for (const name of ["key", "damper", "strings"] as const) {
      for (const m of parts[name].children) {
        if (!(m instanceof Mesh)) continue;
        const f = m.name as Finish;
        if (
          !["ivory", "ivorySide", "damper", "damperCap", "wire"].includes(f) &&
          !(name === "damper" && ["felt", "wool"].includes(f))
        )
          continue;
        const source = palette[f];
        const finish = source.clone();
        finish.customProgramCacheKey = () =>
          `${source.customProgramCacheKey()}-moving-${f}`;
        finish.onBeforeCompile = (shader, renderer) => {
          source.onBeforeCompile(shader, renderer);
          if (f === "ivorySide") {
            shader.uniforms.keyDepth = depth;
            shader.fragmentShader = `uniform float keyDepth;\n${shader.fragmentShader.replace("abs(ivoryPoint.y-.7382)", "abs(ivoryPoint.y+keyDepth-.7382)")}`;
          }
        };
        shells.push([m, m.material, finish]);
      }
    }
    // Each batch already uses local millimetres. Retain the flat finish
    // list expected by layers, picking and the felt shader.
    const row = [...bins.courses.row.group(palette, "dampers").children];
    const swaps = Object.entries(bins).map(([name, work]) => {
      const original = piano.getObjectByName(name);
      if (!original) throw Error(name);
      const context = work.group(palette, `key-${name}`);
      if (name === "courses") context.add(...row);
      for (const node of context.children) {
        const reference = original.children.find((o) => o.name === node.name);
        if (!reference || !palette[node.name as Finish])
          throw Error(`Unknown finish ${node.name}`);
        node.layers.mask = reference.layers.mask;
      }
      piano.add(context);
      return { original, context };
    });
    const switchModel = (witness: boolean, context = true, picked = "") => {
      for (const [m, studio, housing] of shells)
        m.material = context && m.parent?.name !== picked ? housing : studio;
      for (const { original, context } of swaps) {
        original.visible = witness;
        context.visible = !witness;
      }
    };
    let textured = false;
    return {
      swaps,
      switchModel,
      get collectiveLift() {
        return row[0].position.y;
      },
      liftOthers(mm: number) {
        if (row[0].position.y === mm) return false;
        for (const batch of row) batch.position.y = mm;
        return true;
      },
      // In the assembled view the moving Do4 wires use a clone of D's
      // material. Refresh that clone when the workshop changes its finish.
      updateStrings(active: boolean) {
        if (active === textured) return;
        textured = active;
        for (const [, , surface] of shells)
          if (surface.name === "wire") surface.needsUpdate = true;
      },
      detach() {
        for (const [m, studio, material] of shells) {
          m.material = studio;
          material.dispose();
        }
        for (const { original, context } of swaps) {
          original.visible = true;
          context.removeFromParent();
          release(context);
        }
      },
    };
  }
  return {
    root,
    witness,
    guides,
    anchorsOnly,
    move,
    parts,
    install,
    select,
    ao,
    dispose() {
      release(anchorsOnly);
      release(guides);
      ao.dispose();
      release(witness);
      release(root);
      for (const set of sets.values())
        for (const material of set.made) material.dispose();
    },
  };
}
export type Rig = ReturnType<typeof assembly>;
export type Part = keyof Rig["parts"];
