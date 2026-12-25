import { Group, InstancedMesh, Mesh, Vector3 } from "three";
import { visibility } from "../grand/visibility";
import { aperture, cover, desk, lidPivot, prop, shell } from "./cabinet";
import { lyre, supports } from "./hardware";
import { keyboard, keyCover, keys } from "./keyboard";
import { board, plate, stringing } from "./strings";
import { grainField, reflection, surfaces } from "./surfaces";
import { Workshop } from "./workshop";
export function instrument(tile = 768) {
  const ao = visibility(tile);
  const mirrors = {
    floor: reflection(),
    fall: reflection(),
    lid: reflection(),
    lyre: reflection(),
  };
  const room = { showroom: { value: false }, grain: grainField() };
  const { materials, setLook } = surfaces(mirrors, ao.uniforms, room);
  const piano = new Group();
  function assemble(name: string, build: (w: Workshop) => void) {
    const w = new Workshop();
    build(w);
    const piece = w.group(materials, name);
    for (const mesh of piece.children) {
      if (name === "keyboard" || name === "keycover") mesh.layers.enable(1);
      // The underside sees the bed, woodwork and string plane. Sub-millimetre
      // windings and hardware below the strings don't warrant a second draw.
      const reflectedCourse = [
        "copper",
        "wire",
        "damper",
        "damperCap",
        "felt",
        "bassFelt",
        "trebleFelt",
        "wool",
      ].includes(mesh.name);
      if (
        [
          "cabinet",
          "backRail",
          "fallboard",
          "keyboard",
          "soundboard",
          "plate",
          "prop",
          "desk",
        ].includes(name) ||
        (name === "courses" && reflectedCourse)
      )
        mesh.layers.enable(2);
      if (name === "lyre" && mesh.name === "pedal") mesh.layers.enable(3);
      if (
        [
          "legs",
          "lyre",
          "cabinet",
          "backRail",
          "fallboard",
          "keycover",
          "cover",
          "desk",
        ].includes(name)
      )
        mesh.layers.enable(4);
    }
    piano.add(piece);
    return piece;
  }
  assemble("cabinet", shell);
  const rail = assemble("backRail", (w) =>
    w.box("lacquer", [0, 855, 508], [1358, 208, 37], 2),
  );
  assemble("legs", supports);
  assemble("lyre", lyre);
  const keysInFrame = assemble("keyboard", keys);
  const fall = assemble("fallboard", keyboard),
    protect = assemble("keycover", keyCover);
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
  function pose(open: boolean, exposed = false, covered = false) {
    protect.visible = !open && !exposed && covered;
    fall.visible = !protect.visible;
    // The closed cylinder replaces the keys in the reflection on the rail.
    for (const mesh of keysInFrame.children) {
      if (protect.visible) mesh.layers.disable(1);
      else mesh.layers.enable(1);
    }
    for (const mesh of rail.children)
      if (mesh instanceof Mesh)
        mesh.material = protect.visible ? materials.fall : materials.lacquer;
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
  return { piano, pose, dispose, mirrors, ao, room, setLook };
}
