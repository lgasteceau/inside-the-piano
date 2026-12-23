import { Group, InstancedMesh, Mesh, Vector3 } from "three";
import { cover, desk, shell, prop, lidPivot, aperture } from "./cabinet";
import { supports, lyre } from "./hardware";
import { keyboard } from "./keyboard";
import { board, plate, stringing } from "./strings";
import { Workshop } from "./workshop";
import { reflection, surfaces } from "./surfaces";

import { visibility } from "./visibility";
export function instrument(tile = 768) {
  const ao = visibility(tile);
  const mirrors = { fall: reflection(), lid: reflection(), lyre: reflection() };
  const materials = surfaces(mirrors, ao.uniforms);
  const piano = new Group();
  function assemble(name: string, build: (w: Workshop) => void) {
    const w = new Workshop();
    build(w);
    const piece = w.group(materials, name);
    for (const mesh of piece.children) {
      if (name === "keyboard" && mesh.name !== "fall") mesh.layers.enable(1);
      // The underside sees the bed, woodwork and string plane. Sub-millimetre
      // windings and hardware below the strings don't warrant a second draw.
      const reflectedCourse = [
        "copper",
        "wire",
        "damper",
        "felt",
        "bassFelt",
        "trebleFelt",
        "wool",
      ].includes(mesh.name);
      if (
        ["cabinet", "keyboard", "soundboard", "plate", "prop", "desk"].includes(
          name,
        ) ||
        (name === "courses" && reflectedCourse)
      )
        mesh.layers.enable(2);
      if (name === "lyre" && mesh.name === "pedal") mesh.layers.enable(3);
    }
    piano.add(piece);
    return piece;
  }
  assemble("cabinet", shell);
  assemble("legs", supports);
  assemble("lyre", lyre);
  assemble("keyboard", keyboard);
  assemble("soundboard", board);
  assemble("plate", plate);
  assemble("courses", stringing);
  const pivot = new Vector3(...lidPivot).multiplyScalar(0.001);
  const states = [false, true].map((open) => {
    const lid = assemble("cover", (w) => cover(w, open));
    lid.rotation.z = open ? aperture : 0;
    lid.position.copy(pivot).sub(pivot.clone().applyEuler(lid.rotation));
    return [
      lid,
      assemble("desk", (w) => desk(w, open)),
      assemble("prop", (w) => prop(w, open)),
    ];
  });
  function pose(open: boolean, exposed = false) {
    states.forEach((items, i) => {
      for (const g of items) g.visible = !exposed && i === Number(open);
    });
  }
  function dispose() {
    ao.dispose();
    piano.traverse((mesh) => {
      if (mesh instanceof Mesh) mesh.geometry.dispose();
      if (mesh instanceof InstancedMesh) mesh.dispose();
    });
    for (const m of Object.values(materials)) m.dispose();
  }
  return { piano, pose, dispose, mirrors, ao };
}
