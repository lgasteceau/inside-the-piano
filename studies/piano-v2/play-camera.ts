import type { PerspectiveCamera } from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
export function travel(
  camera: PerspectiveCamera,
  controls: OrbitControls,
  wake: () => void,
) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const snapshot = () => ({
    eye: camera.position.clone(),
    target: controls.target.clone(),
    fov: camera.fov,
    aspect: camera.aspect,
  });
  let frame = 0;
  function cancel() {
    cancelAnimationFrame(frame);
    delete document.body.dataset.moving;
  }
  controls.addEventListener("start", cancel);
  return {
    cancel,
    move(change: () => void) {
      cancel();
      const from = snapshot();
      change();
      if (reduce.matches || location.search.includes("fixe")) return;
      const to = snapshot();
      document.body.dataset.moving = "true";
      const start = performance.now();
      function step() {
        // The optional keyboard changes the viewport after the view switch.
        // resize() has already reframed the destination for this aspect.
        if (to.aspect !== camera.aspect) {
          to.aspect = camera.aspect;
          to.fov = camera.fov;
          if (!controls.enabled) {
            to.eye.copy(camera.position);
            to.target.copy(controls.target);
          }
        }
        const t = reduce.matches
          ? 1
          : Math.min(1, (performance.now() - start) / 360);
        const u = t * t * (3 - 2 * t);
        camera.position.lerpVectors(from.eye, to.eye, u);
        controls.target.lerpVectors(from.target, to.target, u);
        camera.fov = from.fov + (to.fov - from.fov) * u;
        camera.updateProjectionMatrix();
        controls.update();
        camera.updateMatrixWorld();
        wake();
        if (t < 1) frame = requestAnimationFrame(step);
        else cancel();
      }
      step();
    },
  };
}
