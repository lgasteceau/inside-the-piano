import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from "three";
import { expect, it } from "vitest";
import { capstan, x } from "../grand-key/motion";
import { piercedPilot } from "./pilot";
import { action } from "./rig";

it("laisse passer une tige de réglage de 1,3 mm à travers la tête du pilote au repos", () => {
  const rig = action();
  const [z, y] = capstan;
  const metal = rig.parts.key.children.find((n) => n.name === "gold") as Mesh;
  const core = rig.parts.key.children.find((n) => n.name === "brass") as Mesh;
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const meshes = [metal, core].map((mesh) => new Mesh(mesh.geometry, material));
  const ray = new Raycaster(new Vector3(), new Vector3(1, 0, 0), 0, 8);
  function crossings(a: number, r: number) {
    ray.ray.origin.set(x - 4, y - 1.118 + r * Math.cos(a), z + r * Math.sin(a));
    return ray.intersectObjects(meshes, false);
  }
  for (let i = 0; i < 36; i++) {
    const a = (i / 18) * Math.PI;
    expect(crossings(a, 0.65)).toHaveLength(0);
    expect(crossings(a, 0.891).length).toBeGreaterThanOrEqual(2);
  }
  ray.set(new Vector3(x, y + 5, z), new Vector3(0, -1, 0));
  expect(ray.intersectObject(meshes[0])[0].point.y).toBeCloseTo(y + 3, 4);
  material.dispose();
  rig.dispose();
});

it("oriente les normales de la paroi et de la fraisure vers la lumière", () => {
  const g = piercedPilot().toNonIndexed(),
    p = g.attributes.position,
    n = g.attributes.normal;
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    avg = new Vector3(),
    v = new Vector3();
  let min = 1;
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    avg.set(0, 0, 0);
    for (let j = 0; j < 3; j++) avg.add(v.fromBufferAttribute(n, i + j));
    min = Math.min(min, b.cross(c).normalize().dot(avg.normalize()));
  }
  expect(min).toBeGreaterThan(0.94);
  g.dispose();
});
