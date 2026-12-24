import {
  Mesh,
  type Group,
  Scene,
  MeshStandardMaterial,
  HemisphereLight,
  DirectionalLight,
  type WebGLRenderer,
} from "three";
import { vignette } from "./vignette";

// The D model batches the three spoons into a single finish. Rotate only the
// right spoon about the lyre's axle, in millimetres. Travel is illustrative.
export function footCamera(body: Group) {
  const lyre = body.getObjectByName("lyre");
  const pedal = lyre?.getObjectByName("pedal");
  if (!lyre || !(pedal instanceof Mesh)) throw Error("Lyre absente");
  const { position, normal } = pedal.geometry.attributes;
  const rest = position.clone(),
    normals = normal.clone();
  const right: number[] = [];
  for (let i = 0; i < position.count; i++)
    if (position.getX(i) > 32) right.push(i);
  const draw = vignette(true);
  // Share D geometry, with dedicated lighting independent of the action shadow map.
  const scene = new Scene(),
    copy = lyre.clone();
  const finishes = new Map<string, MeshStandardMaterial>();
  for (const mesh of copy.children) {
    if (!(mesh instanceof Mesh)) continue;
    mesh.visible = true;
    const gold = ["pedal", "gold", "brass"].includes(mesh.name);
    const finish =
      finishes.get(mesh.name) ??
      new MeshStandardMaterial({
        color: gold ? 0xe8b55e : mesh.name === "nickel" ? 0x9d8c76 : 0x211c1a,
        roughness: gold ? 0.25 : 0.46,
        metalness: gold ? 0.38 : 0.08,
      });
    finishes.set(mesh.name, finish);
    mesh.material = finish;
    mesh.castShadow = mesh.receiveShadow = false;
  }
  // The inset stays assembled even when entering from an exploded view.
  copy.position.set(0, 0, 0);
  copy.visible = true;
  const key = new DirectionalLight(0xfff8ec, 3.8);
  key.position.set(1, 2, 1.3);
  const rim = new DirectionalLight(0xfff6d5, 3);
  rim.position.set(-1, 1, -1);
  scene.add(copy, key, rim, new HemisphereLight(0xffffff, 0xcca47f, 1.5));
  let pressed = false,
    stamp = "";
  let last: HTMLCanvasElement | null = null;
  return {
    move(down: boolean) {
      if (pressed === down) return;
      pressed = down;
      const a = down ? 0.065 : 0,
        s = Math.sin(a),
        c = Math.cos(a);
      for (const i of right) {
        const y = rest.getY(i) - 71,
          z = rest.getZ(i) - 398;
        position.setY(i, 71 + y * c - z * s);
        position.setZ(i, 398 + y * s + z * c);
        normal.setY(i, normals.getY(i) * c - normals.getZ(i) * s);
        normal.setZ(i, normals.getY(i) * s + normals.getZ(i) * c);
      }
      normal.needsUpdate = position.needsUpdate = true;
      stamp = "";
    },
    dispose() {
      for (const mat of finishes.values()) mat.dispose();
    },
    render(gl: WebGLRenderer, target?: HTMLCanvasElement | null) {
      if (!target?.clientWidth) return;
      const next = target.clientWidth + "/" + target.clientHeight;
      if (last === target && stamp === next) return;
      draw(gl, scene, target);
      last = target;
      stamp = next;
    },
  };
}
