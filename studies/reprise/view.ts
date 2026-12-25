import {
  DirectionalLight,
  HemisphereLight,
  OrthographicCamera,
  PCFShadowMap,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { x, turn, type ZY } from "../grand-key/motion";
import type { Pose } from "../piano-v2/regulation";
import { mechanism } from "../piano-v2/surfaces";
import { catchSeat } from "./motion";

export function studio(canvas: HTMLCanvasElement, overlay: SVGSVGElement) {
  const gl = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new Scene(),
    camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 2);
  const rig = mechanism();
  rig.parts.stand.visible = false;
  const sun = new DirectionalLight(0xfff4e9, 2.38);
  sun.position.set(0.5, 1.58, 0.11);
  sun.target.position.set(x * 0.001, 0.79, 0.38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -0.24,
    right: 0.24,
    top: 0.24,
    bottom: -0.24,
    near: 0.1,
    far: 2,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00004;
  sun.shadow.normalBias = 0.00007;
  const fill = new DirectionalLight(0xe2efff, 0.64);
  fill.position.set(-0.51, 1.32, 0.72);
  fill.target = sun.target;
  scene.add(
    rig.root,
    sun,
    sun.target,
    fill,
    new HemisphereLight(0xfffef3, 0x775043, 0.5),
  );
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFShadowMap;
  gl.setPixelRatio(Math.min(2, window.devicePixelRatio));
  let width = 0,
    height = 0;
  function draw(p: Pose, angle = 0, zoom = false, tags = true) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      gl.setSize(w, h, false);
      width = w;
      height = h;
    }
    const narrow = w < 650;
    const target = new Vector3(
      x * 0.001,
      zoom ? 0.787 : 0.801,
      zoom ? 0.421 : 0.378,
    );
    camera.position
      .copy(target)
      .add(new Vector3(Math.cos(angle), 0.065, Math.sin(angle)));
    camera.lookAt(target);
    Object.assign(camera, {
      left: -w / 2,
      right: w / 2,
      top: h / 2,
      bottom: -h / 2,
      zoom: Math.min(
        w / (zoom ? 0.095 : narrow ? 0.29 : 0.48),
        (h - 56) / (zoom ? 0.077 : 0.239),
      ),
    });
    camera.setViewOffset(w, h, 0, 24, w, h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // The strings are the fixed contact plane of this silent study.
    rig.move({ ...p, phase: 0 }, 0);
    rig.fibres(0);
    rig.ao.draw(gl, scene, camera, w, h, true);
    rig.fibres(camera.zoom * gl.getPixelRatio() * 0.001);
    gl.render(scene, camera);
    const fork = turn(
      [p.repetition[0] + 30, p.repetition[1] + 1],
      p.repetition,
      p.forkAngle,
    );
    function xy(point: ZY) {
      const pos = new Vector3(
        x * 0.001,
        point[1] * 0.001,
        point[0] * 0.001,
      ).project(camera);
      const u = (w * (pos.x + 1)) / 2,
        v = (h * (1 - pos.y)) / 2;
      return [u, v];
    }
    function callout(label: string, point: ZY, left: boolean, row: number) {
      const [u, v] = xy(point);
      const dx = left ? 1 : -1;
      const margin = narrow
        ? 10
        : Math.max(28, w / 2 - camera.zoom * (zoom ? 0.063 : 0.174));
      const tx = left ? margin : w - margin,
        ty = 14 + row * (h - 93);
      return `<path d="M${tx} ${ty + 7} h${dx * Math.min(Math.abs(tx - u) * 0.55, 72)} L${u} ${v}"/><circle cx="${u}" cy="${v}" r="4"/><text x="${tx}" y="${ty}" text-anchor="${left ? "start" : "end"}">${label}</text>`;
    }
    const [a, b] = xy(p.tip),
      [c, d] = xy(p.roller),
      [e, f] = xy(p.jack);
    const scale = camera.zoom * 0.001;
    const guide = zoom
      ? `<path class="axis" d="M${c} ${d} v${19 * scale}"/><path class="tip" style="stroke-width:${scale * 2.7}" d="M${a} ${b} L${e} ${f}"/><circle class="ring" cx="${c}" cy="${d}" r="${5.6 * scale}"/>`
      : "";
    overlay.innerHTML = tags
      ? guide +
        callout("Rouleau", p.roller, true, 0.13) +
        callout("Bâton", p.tip, true, 0.8) +
        callout("Levier", fork, false, 0.77) +
        (zoom ? "" : callout("Attrape", catchSeat(p), false, 0.19))
      : "";
  }
  return draw;
}
