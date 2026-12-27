import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { notes, wave } from "./scale";

import { metal } from "./metal";
class Coil extends T.Curve<T.Vector3> {
  constructor(
    readonly start: number,
    readonly turns: number,
    readonly pitch: number,
    readonly radius: number,
  ) {
    super();
    this.arcLengthDivisions = turns * 24;
  }
  getPoint(t: number, out = new T.Vector3()) {
    const a = Math.PI * 2 * this.turns * t + (this.pitch > 1.8 ? 1.93 : 1.24);
    return out.set(
      this.start + this.turns * this.pitch * t,
      this.radius * Math.cos(a),
      this.radius * Math.sin(a),
    );
  }
}
export function studio(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000);
  eye.position.z = 2500;
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment(),
    env = pm.fromScene(room, 0.03);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.9;
  room.dispose();
  pm.dispose();
  const sun = new T.DirectionalLight(0xfff1de, 2.1);
  sun.position.set(1, 3, 2);
  scene.add(sun);
  const steel = metal(0x85909d, true),
    copper = metal(0xc57144),
    inner = metal(0xaf5933);
  const strip = new T.DirectionalLight(0xffe6d3, 1.3);
  strip.position.set(-1, -0.3, 1.8);
  scene.add(strip);
  const brass = new T.MeshStandardMaterial({
    color: 0xc1984c,
    metalness: 0.8,
    roughness: 0.29,
  });
  const dark = new T.MeshStandardMaterial({ color: 0x544238, roughness: 0.55 });
  function rod(
    parent: T.Group,
    x: number,
    r: number,
    length: number,
    mat: T.Material,
    steps = 1,
  ) {
    const geo = new T.CylinderGeometry(r, r, length, 32, steps).rotateZ(
      -Math.PI / 2,
    );
    const m = new T.Mesh(geo, mat);
    m.position.x = x;
    parent.add(m);
    return m;
  }
  const whole = new T.Group(),
    macro = new T.Group();
  scene.add(whole, macro);
  const deformers: ((time: number) => void)[] = [];
  const guide = new T.MeshBasicMaterial({
    color: 0x9e7756,
    transparent: true,
    opacity: 0.45,
  });
  const marker = new T.MeshBasicMaterial({ color: 0x932f26 });
  const rows = notes.map((n) => {
    const g = new T.Group(),
      detail = new T.Group();
    whole.add(g);
    const baseline = rod(g, n.length / 2, 0.85, n.length, guide);
    baseline.position.z = -10;
    const point = new T.Mesh(new T.SphereGeometry(5.5, 16, 12), marker);
    g.add(point);
    macro.add(detail);
    for (let i = 0; i < n.count; i++) {
      const offset = i - (n.count - 1) / 2;
      const wire = rod(
        g,
        n.length / 2,
        [5, 2.6, 2.1][n.count - 1],
        n.length,
        n.wrap ? copper : steel,
        80,
      );
      wire.position.y = offset * 16;
      const pos = wire.geometry.attributes.position,
        rest = pos.clone();
      wire.frustumCulled = false;
      deformers.push((time) => {
        for (let j = 0; j < pos.count; j++)
          pos.setY(
            j,
            rest.getY(j) +
              24 * wave(n.midi, rest.getX(j) / n.length + 0.5, time),
          );
        pos.needsUpdate = true;
      });
      const part = new T.Group();
      part.position.y = offset * 3.35;
      detail.add(part);
      rod(part, 0, n.core / 2, 36, steel);
      let radius = n.core / 2;
      // Schematic split of the published 3.70 mm sum. No measured layer widths.
      for (const [index, d] of (n.count === 1
        ? [1.65, 2.05]
        : n.wrap
          ? [n.wrap]
          : []
      ).entries()) {
        const turns = n.count === 1 ? (index === 0 ? 13 : 7) : 112;
        const curve = new Coil(-18 + d / 2, turns, d * 1.012, radius + d / 2);
        const coil = new T.Mesh(
          new T.TubeGeometry(
            curve,
            turns * (d > 1 ? 64 : 28),
            d / 2,
            d > 1 ? 32 : 12,
            false,
          ),
          n.count === 1 && !index ? inner : copper,
        );
        part.add(coil);
        for (const t of [0, 1]) {
          const cap = new T.Mesh(
            new T.CircleGeometry(d / 2, 32),
            coil.material,
          );
          cap.position.copy(curve.getPoint(t));
          cap.quaternion.setFromUnitVectors(
            new T.Vector3(0, 0, 1),
            curve.getTangent(t).multiplyScalar(t ? 1 : -1),
          );
          part.add(cap);
        }
        radius += d;
      }
    }
    for (const x of [0, n.length]) {
      const foot = new T.Mesh(
        new T.BoxGeometry(8, 26 + 16 * (n.count - 1), 10),
        dark,
      );
      foot.position.set(x, 0, -6);
      g.add(foot);
      for (let i = 0; i < n.count; i++) {
        const stud = new T.Mesh(new T.SphereGeometry(6.7, 18, 12), brass);
        stud.position.set(x, (i - (n.count - 1) / 2) * 16, 3);
        g.add(stud);
      }
    }
    return { g, detail, baseline, point, n };
  });
  let width = 0,
    height = 0,
    reserved = 0,
    frames = 0;
  function draw(close: boolean, angle: number, time: number, focus = -1) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (width !== w || height !== h) {
      width = w;
      height = h;
      // Stacked labels and the listening control share the same space in
      // each row. Limit all three groups equally, only on a real resize.
      reserved =
        parseFloat(
          getComputedStyle(canvas).getPropertyValue("--row-reserved"),
        ) || 0;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
      renderer.setSize(w, h, false);
      Object.assign(eye, {
        left: -w / 2,
        right: w / 2,
        top: h / 2,
        bottom: -h / 2,
      });
      eye.updateProjectionMatrix();
    }
    whole.visible = !close;
    macro.visible = close;
    const span = w - 20;
    const available = h / 3 - reserved;
    const unit =
      focus >= 0
        ? Math.min(span / (focus === 0 ? 20 : 14), h / (focus === 1 ? 7 : 11))
        : Math.min(span / 40, h / (w <= 560 ? 45 : 36), available / 10);
    rows.forEach(({ g, detail, baseline, point, n }, i) => {
      const top = ((1 - i) * h) / 3;
      g.position.set(-span / 2, top, 0);
      g.scale.set(
        span / 1300,
        Math.min(Math.max(span / 720, 0.62), h / 345, available / 92),
        span / 1300,
      );
      baseline.visible = point.visible = time > 0;
      point.position.set(n.length / 2, 24 * wave(n.midi, 0.5, time), 9);
      point.scale.x = g.scale.y / g.scale.x;
      detail.visible = focus < 0 || focus === i;
      detail.position.y = focus < 0 ? top : 0;
      detail.scale.setScalar(unit);
      detail.rotation.y = (-angle * Math.PI) / 180;
    });
    if (!close) for (const deform of deformers) deform(time);
    renderer.render(scene, eye);
    frames++;
    return {
      unit,
      frames,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    };
  }
  return {
    draw,
    dispose() {
      scene.traverse((m) => {
        if (m instanceof T.Mesh) m.geometry.dispose();
      });
      for (const m of [steel, copper, inner, brass, dark, guide, marker])
        m.dispose();
      env.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
