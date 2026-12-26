import { boardView } from "./trail";
import type { OrbitControls } from "@react-three/drei";
import type { ComponentRef } from "react";
import { type OrthographicCamera, Spherical, Vector3 } from "three";
import type { Pose } from "../grand/camera";
import { preset } from "../grand-d/camera";
import { clamp, ease } from "../grand-key/motion";
import { views } from "../grand-key/views";
import type { Item } from "./course";
import {
  type Controls,
  type Framing,
  frameKey,
  type Nav,
  type Visit,
} from "./visit";

export type Orbit = ComponentRef<typeof OrbitControls>;
const half = Math.PI / 2;
const detail: Record<Item, Pose> = {
  action: views.action,
  casework: preset("ensemble", true),
  keys: {
    ...preset("clavier", true),
    target: [-0.056, 0.78, 0.641],
    height: 0.296,
    width: 0.67,
    az: -0.48,
  },
  strings: { ...preset("cordes", true), height: 0.93, width: 1.43 },
  board: { ...preset("table", true), height: 0.61, width: 1.18 },
  pins: { ...preset("chevilles", true), height: 0.237, width: 0.47 },
  cover: { ...preset("charniere", true), height: 0.352, width: 0.71 },
  frame: { ...preset("fonte", true), height: 0.41, width: 0.75 },
  lyre: { ...preset("lyre", true), height: 0.29, width: 0.54 },
};
export function cameraPose(n: Nav): Pose {
  if (n.mode === "comprendre") {
    if (n.sustain && n.panorama)
      return {
        name: "Pédale forte",
        target: [-0.16, 0.77, 0.22],
        az: 0.66,
        el: 0.23,
        width: 2.96,
        height: 2.08,
      };
    if (boardView(n))
      return {
        name: "Table d’harmonie",
        target: [0, 0.67, 0],
        az: 0.38,
        el: 1.04,
        width: 2.06,
        height: 2.18,
      };
    if (n.after === "cordes" && n.reading === "detail")
      return {
        ...views.vibration,
        target: [-0.05, 0.864, 0.208],
        az: 1.4,
        el: 0.55,
        width: 0.415,
        height: 0.23,
      };
    if (n.reading === "ghost")
      return {
        ...views.ghost,
        target: [-0.043, 0.8, 0.462],
        az: 1.101,
        el: 0.328,
        width: 0.733,
        height: 0.422,
      };
    if (n.reading === "detail") {
      // Preserve the approved escape field for external reference frames.
      // Let the working cameras include the lower mount, top of the hammer
      // and guide rail during their full travel, leaving room for callouts.
      if (n.detail === "balance")
        return {
          ...views.balance,
          target: [-0.048, 0.737, 0.48],
          az: 1.261,
          el: 0.213,
          width: 0.296,
          height: 0.168,
        };
      if (n.detail === "check")
        return {
          ...views.check,
          target: [-0.039, 0.82, 0.313],
          az: -1.291,
          el: 0.14,
          width: 0.157,
          height: 0.155,
        };
      if (n.detail === "strike")
        return {
          ...views.strike,
          target: [-0.038, 0.852, 0.33],
          az: 1.187,
          el: 0.168,
          width: 0.225,
          height: 0.169,
        };
      if (n.detail === "mute")
        return {
          ...views.mute,
          target: [-0.049, 0.831, 0.292],
          az: -1.392,
          el: 0.119,
          width: 0.27,
          height: 0.234,
        };
      if (n.detail === "top")
        return {
          ...views.top,
          az: half,
          el: half - 0.012,
          width: 0.685,
          height: 0.267,
        };
      return views[n.detail ?? "escape"];
    }
    return {
      ...views.action,
      target: [-0.04, 0.79, 0.466],
      width: 0.619,
      height: 0.341,
      el: 0.148,
      az: 1.335,
    };
  }
  if (n.audition)
    return {
      name: "Clavier remonté",
      target: [-0.04, 0.771, 0.572],
      height: 0.437,
      width: 0.752,
      az: 0.36,
      el: 0.476,
    };
  if (n.macro || n.isolated) {
    if (n.piece === "action" || n.piece === "casework") return detail[n.piece];
    if (n.isolated) {
      if (n.piece === "keys")
        return {
          ...detail.keys,
          target: [0, 0.727, 0.615],
          az: 0.49,
          el: 0.48,
          width: 1.5,
          height: 0.765,
        };
      if (n.piece === "cover")
        return {
          ...preset("ensemble", true),
          target: [-0.09, 1.255, -0.142],
          el: 0.57,
          width: 1.87,
          height: 1.24,
        };
      if (n.piece === "lyre")
        return {
          ...detail.lyre,
          target: [0, 0.365, 0.404],
          height: 0.79,
          width: 0.62,
        };
      return {
        ...detail.strings,
        target: [-0.01, 0.88, -0.11],
        az: 0.2,
        el: 1.17,
        width: 1.65,
        height: 1.38,
      };
    }
    return detail[n.piece];
  }
  const side = n.angle === "profil",
    above = n.angle === "dessus";
  // Centred on the projection of the case, from the caster tread to the folded flap.
  if (n.setting === "eclate")
    return {
      name: "Éclaté",
      target: side
        ? [-0.061, 1.57, 0.182]
        : above
          ? [-0.044, 1.46, 0.182]
          : [-0.212, 1.543, 0.29],
      az: side ? half : above ? 0 : 0.68,
      el: side ? 0.145 : above ? half - 0.002 : 0.34,
      width: side ? 2.35 : above ? 1.89 : 1.9,
      height: above ? 2.378 : side ? 3.735 : 3.61,
    };
  if (above)
    return {
      ...preset("dessus", true),
      target: [-0.008, 0.86, 0.002],
      height: 1.718,
      width: 1.745,
    };
  const full = n.setting === "ouvert",
    removed = n.setting === "demonte";
  if (side)
    return {
      ...preset("profil", full),
      target: full
        ? [0.002, 0.808, 0]
        : removed
          ? [0.001, 0.484, 0.005]
          : [0, 0.496, 0],
      height: full ? 1.921 : 1.235,
      width: 1.735,
    };
  return {
    ...preset("ensemble", full),
    // Centre the projected outline, including the lid and the front casters.
    az: 0.68,
    target: full
      ? [-0.156, 0.722, 0.21]
      : removed
        ? [-0.156, 0.547, 0.21]
        : [-0.15, 0.53, 0.21],
    width: 1.67,
    height: full ? 1.89 : removed ? 1.75 : 1.5,
    el: removed ? 0.494 : 0.272,
  };
}
export function blend(a: Framing, b: Framing, p: number): Framing {
  const t = ease(p);
  const mix = (x: number, y: number) => x + (y - x) * t;
  const delta = b.az - a.az;
  const theta = a.az + Math.atan2(Math.sin(delta), Math.cos(delta)) * t;
  return {
    target: [
      mix(a.target[0], b.target[0]),
      mix(a.target[1], b.target[1]),
      mix(a.target[2], b.target[2]),
    ],
    az: t === 1 ? b.az : Math.atan2(Math.sin(theta), Math.cos(theta)),
    el: mix(a.el, b.el),
    zoom: t === 1 ? b.zoom : Math.exp(mix(Math.log(a.zoom), Math.log(b.zoom))),
  };
}
export function surface(n: Nav) {
  if (n.mode !== "comprendre" || boardView(n) || (n.sustain && n.panorama))
    return 0;
  if (n.reading === "ghost") return 0.69;
  return 1;
}
type Travel = {
  from: Framing;
  to: Framing;
  start: number;
  duration: number;
  fromLevel: number;
  gather: number;
  clearance: number;
  toLevel: number;
};
export class Director {
  level = 0;
  width = 1;
  height = 1;
  private fitted = 1;
  private last = "";
  private lastNav: Nav | null = null;
  private travel: Travel | null = null;
  private base: Framing | null = null;
  private applying = false;
  private visit: Visit;
  private controls: Orbit;
  private cam: OrthographicCamera;
  private wake: () => void;
  constructor(
    visit: Visit,
    c: Orbit,
    cam: OrthographicCamera,
    wake: () => void,
  ) {
    this.visit = visit;
    this.controls = c;
    this.cam = cam;
    this.wake = wake;
    visit.api.send = this.send;
    visit.api.orbit = this.orbit;
    visit.api.settle = this.settle;
    c.addEventListener("change", this.changed);
    c.addEventListener("start", this.interrupt);
  }
  dispose() {
    this.controls.removeEventListener("change", this.changed);
    this.controls.removeEventListener("start", this.interrupt);
    this.visit.api.send = undefined;
    this.visit.api.orbit = undefined;
    this.visit.api.settle = undefined;
  }
  get moving() {
    return this.travel !== null;
  }
  inspect() {
    const c = this.controls;
    return {
      target: c.target.toArray() as Framing["target"],
      az: c.getAzimuthalAngle(),
      el: half - c.getPolarAngle(),
      zoom: this.cam.zoom / this.fitted,
    };
  }
  private changed = () => {
    if (this.applying || !this.last || this.travel) return;
    this.visit.frames.set(this.last, this.inspect());
    this.wake();
  };
  private put(frame: Framing) {
    this.applying = true;
    const c = this.controls,
      cam = this.cam;
    cam.zoom = clamp(frame.zoom * this.fitted, c.minZoom, c.maxZoom);
    cam.updateProjectionMatrix();
    c.target.fromArray(frame.target);
    cam.position
      .setFromSpherical(new Spherical(5, half - frame.el, frame.az))
      .add(c.target);
    c.update();
    if (this.visit.path === "ensemble") {
      const theta = c.getAzimuthalAngle(),
        phi = c.getPolarAngle();
      const offset =
        0.028 * Math.sin(phi) +
        (0.225 * Math.sin(theta) + 0.144 * Math.cos(theta)) *
          Math.min(0.3, Math.cos(phi));
      cam.setViewOffset(
        this.width,
        this.height,
        0,
        offset * this.fitted,
        this.width,
        this.height,
      );
    } else if (cam.view?.enabled) cam.clearViewOffset();
    cam.updateMatrixWorld();
    this.applying = false;
  }
  private interrupt = () => {
    if (this.travel) {
      // A drag during the transfer starts in the destination instrument.
      this.settle();
    }
  };
  settle = () => {
    if (!this.travel) return;
    this.level = this.travel.toLevel;
    this.put(this.travel.to);
    this.travel = null;
    this.wake();
  };
  configure(n: Nav, width: number, height: number) {
    const ref = this.visit.path;
    const key = ref ? `temoin-${ref}` : frameKey(n);
    const pose = ref ? views[ref] : cameraPose(n);
    const same = key === this.last;
    const resized = width !== this.width || height !== this.height;
    const c = this.controls;
    const last = this.lastNav;
    const toLevel = surface(n);
    this.lastNav = n;
    if (!resized && same && last && surface(last) === toLevel) return;
    const prev = this.inspect();
    const previousFit = this.fitted;
    this.width = width;
    this.height = height;
    const room = n.mode !== "comprendre" && !n.isolated && !n.macro;
    const action =
      n.mode === "comprendre" &&
      (n.reading === "action" || n.reading === "coupe");
    const margin = !ref && width < 570 ? (room ? 22 : action ? 29 : 0) : 0;
    this.fitted = Math.min(width / pose.width, (height - margin) / pose.height);
    const dest = {
      target: [...pose.target] as Framing["target"],
      az: pose.az,
      el: pose.el,
      zoom: 1,
    };
    c.minZoom = Math.min(this.fitted * 0.65, Math.min(width, height) / 4.3);
    c.maxZoom = Math.min(width, height) / 0.032;
    c.maxPolarAngle = n.mode !== "comprendre" && room ? half - 0.01 : 2.66;
    c.minPolarAngle = 0.001;
    this.base = dest;
    const saved = this.visit.frames.get(key);
    const target = ref
      ? { ...dest, az: dest.az + this.visit.openingRotation }
      : (saved ?? dest);
    const from = { ...prev, zoom: this.cam.zoom / this.fitted };
    this.last = key;
    // A new toolbar height can reach the renderer a frame after the tab.
    // Refit the ongoing path without skipping, repeating or speeding it up.
    if (
      this.travel &&
      same &&
      resized &&
      this.travel.toLevel === toLevel &&
      !this.visit.clock.reduced &&
      n.reading !== "coupe"
    ) {
      this.travel.from.zoom *= previousFit / this.fitted;
      this.travel.to = target;
    } else if (
      !last ||
      this.visit.clock.reduced ||
      this.visit.capture ||
      same ||
      (n.reading === "coupe" && n.mode === "comprendre") ||
      (last.mode === "comprendre" && last.reading === "coupe")
    ) {
      this.travel = null;
      this.level = toLevel;
      this.put(target);
    } else {
      const changingCase =
        last.mode === n.mode &&
        room &&
        !last.isolated &&
        !last.macro &&
        last.setting !== n.setting;
      const pair = [last.setting, n.setting];
      this.travel = {
        // Leave room for the folding flap and the rising lid between stops.
        // Apply only to the transfer, keeping both saved views untouched.
        clearance: !changingCase
          ? 0
          : pair.includes("ferme") && pair.includes("eclate")
            ? 0.27
            : pair.includes("demonte")
              ? 0.23
              : pair.includes("ferme")
                ? 0.16
                : 0,
        start: performance.now(),
        from,
        to: target,
        fromLevel: this.level,
        toLevel,
        gather:
          last.mode !== n.mode &&
          last.setting === "eclate" &&
          !last.isolated &&
          !last.macro
            ? n.mode !== "comprendre"
              ? -1
              : 1
            : 0,
        duration:
          last.mode !== n.mode
            ? last.setting === "eclate" && !last.isolated && !last.macro
              ? 1290
              : 930
            : n.mode !== "comprendre" && last.setting !== n.setting
              ? last.setting === "ferme" || n.setting === "ferme"
                ? 970
                : last.setting === "eclate" || n.setting === "eclate"
                  ? 670
                  : 540
              : 490,
      };
    }
    this.wake();
  }
  tick(now: number) {
    const tr = this.travel;
    if (!tr) return false;
    const p = clamp((now - tr.start) / tr.duration);
    const q =
      tr.gather > 0 ? (p - 0.428) / 0.572 : tr.gather < 0 ? p / 0.572 : p;
    this.level = tr.fromLevel + (tr.toLevel - tr.fromLevel) * ease(q);
    const frame = blend(tr.from, tr.to, p);
    frame.zoom *= 1 - tr.clearance * Math.sin(Math.PI * p) ** 2;
    this.put(frame);
    if (p === 1) this.travel = null;
    return this.moving;
  }
  // Inspect can rotate about an exact photographic pose. The controls and
  // the reset gesture always use the instrument's original base view.
  orbit = (delta: number, anchor = this.base) => {
    this.settle();
    if (!anchor) return;
    this.put({ ...anchor, az: anchor.az + delta });
    this.changed();
  };
  send = (action: Controls) => {
    this.settle();
    if (!this.base) return;
    const f = this.inspect();
    if (action === "reset") {
      this.put(this.base);
      this.visit.frames.delete(this.last);
      this.visit.api.shareFrame?.();
      this.wake();
      return;
    }
    if (action === "in" || action === "out")
      f.zoom *= action === "in" ? 1.24 : 1 / 1.24;
    else if (action.startsWith("pan-")) {
      const k = action.slice(4);
      const vec = new Vector3(
        ["left", "right"].includes(k) ? 1 : 0,
        ["up", "down"].includes(k) ? 1 : 0,
        0,
      ).applyQuaternion(this.cam.quaternion);
      const offset = vec.multiplyScalar(
        (["left", "down"].includes(k) ? -24 : 24) / this.cam.zoom,
      );
      f.target = new Vector3(...f.target).add(offset).toArray();
    } else {
      if (action === "left" || action === "right")
        f.az += action === "left" ? -0.207 : 0.207;
      if (action === "up" || action === "down")
        f.el += action === "up" ? 0.143 : -0.143;
    }
    this.put(f);
    this.changed();
  };
}
