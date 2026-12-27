import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { instrument } from "../grand-d/instrument";
import { studioMap } from "../grand-d/surfaces";
import { pitch } from "../grand-d/layout";
import { createView as schematic } from "../jouer/render";
import type { Piano } from "../jouer/piano";
import { rig, whiteAt, type Poses } from "./rig";
import { fallMirror, markers } from "./details";
import "./studio.css";

type Controller = {
  piano: Piano;
  play: (id: string, n: number, t: number) => void;
  release: (id: string) => void;
  wake: () => void;
};
let controller: Controller;
export function connect(c: Controller) {
  controller = c;
}
function el(id: string) {
  const element = document.getElementById(id);
  if (!element) throw Error(id);
  return element;
}
const names = { c: "Au clavier", d: "Mécanique", e: "Piano entier" };
type View = keyof typeof names;
let view: View = location.pathname.endsWith("e-3d.html")
  ? "e"
  : location.pathname.endsWith("d-3d.html")
    ? "d"
    : "c";
const panel = document.createElement("fieldset");
panel.className = "switch modes";
panel.setAttribute("aria-label", "Point de vue");
for (const [id, title] of Object.entries(names)) {
  const b = document.createElement("button");
  b.id = id;
  b.type = "button";
  b.innerHTML = `<small>${id.toUpperCase()}</small> ${title}`;
  panel.append(b);
}
const reset = document.createElement("button");
reset.type = "button";
reset.id = "home";
reset.textContent = "Recentrer";
const tools = document.createElement("div");
tools.id = "lens";
tools.innerHTML =
  '<button type="button" id="left" aria-label="Tourner à gauche">←</button><button type="button" id="right" aria-label="Tourner à droite">→</button><button type="button" id="out" aria-label="Éloigner">−</button><button type="button" id="in" aria-label="Rapprocher">+</button>';
tools.append(reset);
const hint = document.createElement("p");
hint.id = "hint";
const stage = el("stage");
const box = document.createElement("div");
box.className = "display";
stage.replaceWith(box);
box.append(hint, tools, stage);
const toggle = el("a").parentElement;
el("a").textContent = "Schéma";
el("b").textContent = "Piano";
toggle?.setAttribute("aria-label", "Rendu");
document.querySelector(".head")?.append(panel);
if (toggle) document.querySelector("footer")?.prepend(toggle);
const help = document.querySelector("details p:last-child");
if (help)
  help.textContent =
    "Sur le piano, touchez les touches visibles en C et D. En E, glissez pour tourner, pincez ou utilisez la molette pour zoomer. Déplacez le cadre avec deux doigts ou le bouton droit. Les flèches orientent la caméra quand elle a le focus. Maj et les flèches déplacent le cadre. Début recentre la caméra. Le clavier inférieur reste disponible dans chaque vue. Fa6 à Do8 n’ont pas d’étouffoir.";
function labels() {
  document.body.dataset.view = view;
  for (const b of panel.children)
    b.setAttribute("aria-pressed", String(b.id === view));
  document.title = `${names[view]} · Inside the Piano`;
  hint.textContent = {
    c: "Jouez directement sur les touches du piano.",
    d: "La façade est retirée. Suivez les marteaux sous les cordes.",
    e: "Glissez pour tourner. Jouez sur le clavier inférieur.",
  }[view];
}
labels();
function floor() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  if (!ctx) throw Error("Canvas");
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "#2d1f1766");
  g.addColorStop(0.52, "#37261a40");
  g.addColorStop(1, "#37261a00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const map = new T.CanvasTexture(c);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(3.2, 2.7),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  return shadow;
}
export function createView(host: HTMLElement, three: boolean) {
  if (!three) {
    document.body.classList.add("paper");
    panel.disabled = true;
    return schematic(host, false);
  }
  const gl = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  document.body.classList.remove("paper");
  panel.disabled = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.012, 20);
  gl.toneMapping = T.ACESFilmicToneMapping;
  const d = instrument(288);
  const action = rig(d.piano);
  const mirror = fallMirror(d),
    marks = markers();
  // Omit the two wire segments beyond each agraffe in the cutaway.
  const tails = new Map<T.InstancedMesh, Map<number, T.Matrix4>>();
  for (const mesh of d.piano.getObjectByName("courses")?.children ?? []) {
    if (!(mesh instanceof T.InstancedMesh) || mesh.name !== "wire") continue;
    const list = new Map<number, T.Matrix4>();
    for (let i = 0; i < mesh.count; i++) {
      const m = new T.Matrix4();
      mesh.getMatrixAt(i, m);
      if (m.elements[14] > 352) list.set(i, m);
    }
    if (list.size) tails.set(mesh, list);
  }
  gl.info.autoReset = false;
  scene.add(marks.dots);
  const env = studioMap();
  scene.environment = env;
  scene.environmentIntensity = 0.61;
  const shadow = floor();
  const key = new T.DirectionalLight("#fffaf6", 2.53);
  key.position.set(3.85, 7.8, 1.42);
  const fill = new T.DirectionalLight("#d7e8ff", 0.81);
  fill.position.set(-3, 4, -3);
  for (const light of [key, fill]) light.layers.enableAll();
  scene.add(
    key,
    fill,
    new T.HemisphereLight("#e5edfc", "#f6d5ad", 0.47),
    d.piano,
    shadow,
  );
  const canvas = gl.domElement;
  host.replaceChildren(canvas);
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = 0.28;
  controls.maxDistance = 9;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.enablePan = true;
  controls.addEventListener("change", () => controller?.wake());
  let first = 0,
    count = 0,
    w = 0,
    h = 0;
  function frame() {
    const narrow = camera.aspect < 1.6;
    const span = ((first + count / 2 - 26) * pitch) / 1000;
    const cx = narrow ? T.MathUtils.clamp(span, -0.39, 0.39) : 0;
    if (view === "c") {
      camera.position.set(cx, 1.19, 1.26);
      controls.target.set(cx, 0.761, 0.655);
    } else if (view === "d") {
      camera.position.set(cx + 0.195, 0.961, 1.26);
      controls.target.set(cx, 0.796, 0.473);
    } else {
      controls.target.set(0, 0.68, 0);
      camera.position.set(2.42, 2.08, 3.16);
    }
    const width =
      view === "c"
        ? narrow
          ? 0.61
          : 1.43
        : view === "d"
          ? narrow
            ? 0.52
            : 1.22
          : Math.max(2.3, camera.aspect * (w < 650 ? 2.66 : 2.39));
    const distance = camera.position.distanceTo(controls.target);
    camera.fov = T.MathUtils.radToDeg(
      2 * Math.atan(width / (2 * distance * camera.aspect)),
    );
    camera.updateProjectionMatrix();
    controls.update();
    camera.updateMatrixWorld();
    controller?.wake();
  }
  function change(next: View) {
    view = next;
    labels();
    const open = view === "d";
    d.pose(true, open);
    d.setLook("interieur");
    for (const part of d.piano.children) {
      if (["fallboard", "backRail"].includes(part.name)) part.visible = !open;
      if (part.name === "plate") part.visible = view === "e";
      if (["soundboard", "courses"].includes(part.name))
        part.visible = view !== "c";
    }
    for (const m of d.piano.getObjectByName("courses")?.children ?? []) {
      if (
        ["thread", "pinTop", "brass", "gold"].includes(m.name) ||
        (m instanceof T.InstancedMesh &&
          ["steel", "walnut"].includes(m.name) &&
          m.count === 212)
      )
        m.visible = !open;
    }
    const zero = new T.Matrix4().makeScale(0, 0, 0);
    for (const [mesh, list] of tails) {
      for (const [i, m] of list) mesh.setMatrixAt(i, open ? zero : m);
      mesh.instanceMatrix.needsUpdate = true;
    }
    shadow.visible = view === "e";
    d.mirrors.fall.reflected.value = null;
    controls.enabled = view === "e";
    host.setAttribute("aria-hidden", String(view !== "e"));
    canvas.tabIndex = view === "e" ? 0 : -1;
    canvas.setAttribute("aria-label", "Caméra libre du piano à queue");
    d.ao.update(gl, d.piano);
    frame();
  }
  for (const b of panel.children)
    if (b instanceof HTMLButtonElement) b.onclick = () => change(b.id as View);
  function move(code: string) {
    const offset = camera.position.clone().sub(controls.target);
    const s = new T.Spherical().setFromVector3(offset);
    if (code === "left") s.theta -= 0.22;
    if (code === "right") s.theta += 0.22;
    if (code === "up") s.phi -= 0.16;
    if (code === "down") s.phi += 0.16;
    if (code === "in") s.radius *= 0.83;
    if (code === "out") s.radius /= 0.83;
    camera.position.copy(controls.target).add(offset.setFromSpherical(s));
    controls.update();
  }
  for (const b of tools.children)
    if (b instanceof HTMLButtonElement)
      b.onclick = () => (b === reset ? frame() : move(b.id));
  canvas.onkeydown = (e) => {
    const code = (
      {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
        "+": "in",
        "-": "out",
        Home: "home",
      } as Record<string, string>
    )[e.key];
    if (!code) return;
    e.preventDefault();
    if (code === "home") frame();
    else if (e.shiftKey && e.key.startsWith("Arrow")) {
      const offset = new T.Vector3(
        code === "left" ? -0.1 : code === "right" ? 0.1 : 0,
        code === "up" ? 0.1 : code === "down" ? -0.1 : 0,
        0,
      ).applyQuaternion(camera.quaternion);
      camera.position.add(offset);
      controls.target.add(offset);
      controls.update();
    } else move(code);
  };
  const ray = new T.Raycaster(),
    uv = new T.Vector2();
  function pick(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    uv.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    );
    if (Math.max(Math.abs(uv.x), Math.abs(uv.y)) > 1) return 0;
    ray.setFromCamera(uv, camera);
    const hit = ray.intersectObjects(action.picks, false)[0];
    if (!hit) return 0;
    return hit.instanceId === undefined
      ? whiteAt(hit.point.x * 1000)
      : (action.hit.get(hit.object as T.Mesh)?.[hit.instanceId] ?? 0);
  }
  const held = new Map<number, number>();
  const cancel = () => held.clear();
  const onEscape = (e: KeyboardEvent) => {
    if (e.key === "Escape") cancel();
  };
  el("stop").addEventListener("click", cancel);
  window.addEventListener("blur", cancel);
  window.addEventListener("keydown", onEscape);
  document.addEventListener("visibilitychange", cancel);
  function touch(e: PointerEvent) {
    const n = pick(e),
      id = `model${e.pointerId}`;
    if (n === held.get(e.pointerId)) return;
    held.set(e.pointerId, n);
    if (n) controller.play(id, n, e.timeStamp);
    else controller.release(id);
  }
  canvas.onpointerdown = (e) => {
    if (view === "e" || e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    touch(e);
  };
  canvas.onpointermove = (e) => {
    if (held.has(e.pointerId) && !(el("latch") as HTMLInputElement).checked)
      touch(e);
  };
  canvas.onpointercancel =
    canvas.onlostpointercapture =
    canvas.onpointerup =
      (e: PointerEvent) => {
        if (held.delete(e.pointerId)) controller.release(`model${e.pointerId}`);
      };
  canvas.oncontextmenu = (e) => e.preventDefault();
  change(view);
  const observer = new ResizeObserver(() => resize(first, count));
  observer.observe(host);
  function resize(start: number, size: number) {
    const resetFrame = w !== host.clientWidth || h !== host.clientHeight;
    w = host.clientWidth;
    h = host.clientHeight;
    first = start;
    count = size;
    if (resetFrame) {
      gl.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      gl.setSize(w, h);
      camera.aspect = w / h;
      for (const m of Object.values(d.mirrors))
        gl.getDrawingBufferSize(m.canvasSize.value);
    }
    if (resetFrame || view !== "e") frame();
  }
  return {
    resize,
    draw(poses: Poses) {
      gl.info.reset();
      action.apply(poses, controller.piano.pedals.size > 0);
      marks.move(poses);
      if (view === "c") mirror.render(gl, scene, camera);
      gl.render(scene, camera);
    },
    stats() {
      return {
        view,
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        ...gl.info.memory,
        eye: camera.position.toArray(),
      };
    },
    dispose() {
      observer.disconnect();
      controls.dispose();
      el("stop").removeEventListener("click", cancel);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("keydown", onEscape);
      document.removeEventListener("visibilitychange", cancel);
      for (const b of [...panel.children, ...tools.children])
        if (b instanceof HTMLButtonElement) b.onclick = null;
      shadow.geometry.dispose();
      shadow.material.map?.dispose();
      shadow.material.dispose();
      mirror.dispose();
      marks.dispose();
      env.dispose();
      d.dispose();
      gl.dispose();
    },
  };
}
