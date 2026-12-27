import * as T from "three";
import { layout, type Poses } from "./rig";
import type { instrument } from "../grand-d/instrument";

// One planar reflection, following the original D fallboard plane and layer.
export function fallMirror(model: ReturnType<typeof instrument>) {
  const normal = new T.Vector3(0, -Math.sin(0.062), Math.cos(0.062));
  const origin = new T.Vector3(0, 0.838, 0.58887);
  const renderTarget = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType });
  const virtual = new T.PerspectiveCamera();
  const map = model.mirrors.fall;
  map.mirrorNormal.value.copy(normal);
  const eye = new T.Vector3();
  function render(
    gl: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.PerspectiveCamera,
  ) {
    const size = map.canvasSize.value;
    renderTarget.setSize(Math.ceil(size.x * 0.8), Math.ceil(size.y * 0.8));
    virtual.copy(camera);
    virtual.layers.set(1);
    virtual.position.sub(origin).reflect(normal).add(origin);
    virtual.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(normal);
    virtual.lookAt(
      camera.getWorldDirection(eye).reflect(normal).add(virtual.position),
    );
    gl.setRenderTarget(renderTarget);
    gl.render(scene, virtual);
    gl.setRenderTarget(null);
    map.reflected.value = renderTarget.texture;
  }
  return { render, dispose: () => renderTarget.dispose() };
}

export function markers() {
  const dots = new T.InstancedMesh(
    new T.CircleGeometry(1, 18),
    new T.MeshBasicMaterial({ color: "#19dfba", toneMapped: false }),
    88,
  );
  dots.frustumCulled = false;
  const m = new T.Matrix4();
  function move(poses: Poses) {
    let count = 0;
    for (const [i, p] of poses.entries()) {
      if (!p.down) continue;
      const k = layout[i];
      const radius = k.sharp ? 0.0038 : 0.0055;
      m.makeRotationX(-Math.PI / 2 + 0.04).scale(
        new T.Vector3(radius, radius, 1),
      );
      m.setPosition(
        k.x / 1000,
        k.sharp ? 0.747 : 0.734,
        k.sharp ? 0.661 : 0.706,
      );
      dots.setMatrixAt(count++, m);
    }
    dots.count = count;
    dots.visible = count > 0;
    if (count) dots.instanceMatrix.needsUpdate = true;
  }
  return {
    dots,
    move,
    dispose() {
      dots.material.dispose();
      dots.geometry.dispose();
      dots.dispose();
    },
  };
}
