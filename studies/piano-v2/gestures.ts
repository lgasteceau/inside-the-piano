import { inWorkspace } from "./keyboard";
import {
  type Group,
  Mesh,
  type OrthographicCamera,
  Raycaster,
  Vector2,
} from "three";
import type { Part, Rig } from "../grand-key/assembly";
import { clamp } from "../grand-key/motion";
import type { Item } from "./course";
import type { Layout } from "./layers";
import type { Visit } from "./visit";

export function touch(
  v: Visit,
  el: HTMLCanvasElement,
  camera: OrthographicCamera,
  rig: Rig,
  body: Group,
  cabinet: Layout,
  redraw: () => void,
) {
  const ray = new Raycaster(),
    origin = new Vector2(),
    spot = new Vector2(0.5, 0.53);
  let pointer: number | null = null,
    held = false,
    timer = 0;
  type Hit = { pedal?: boolean; part?: Part; piece?: Item };
  function hit(e: PointerEvent): Hit {
    const r = el.getBoundingClientRect();
    ray.setFromCamera(
      new Vector2(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      camera,
    );
    const visible: Mesh[] = [];
    for (const g of [body, rig.root])
      g.traverseVisible((obj) => {
        if (
          obj instanceof Mesh &&
          obj.layers.isEnabled(0) &&
          (obj.parent?.userData.part || cabinet.part(obj) !== undefined)
        )
          visible.push(obj);
      });
    const first = ray.intersectObjects(visible, false)[0];
    // A sub-pixel pedal on a phone still needs a stable touch target when
    // depressed. A direct hit on either neighbouring spoon takes precedence.
    if (
      v.nav.mode === "comprendre" &&
      v.nav.sustain &&
      v.nav.panorama &&
      first?.object.name !== "pedal"
    ) {
      const marker = v.api.tags?.querySelector<HTMLElement>('[data-id="lyre"]');
      if (marker && marker.style.visibility === "visible") {
        const point = marker.getBoundingClientRect();
        if (
          Math.hypot(e.clientX - point.left, e.clientY - point.top) <
          (e.pointerType === "touch" ? 20 : 8)
        )
          return { pedal: true };
      }
    }
    if (!first) return {};
    return {
      pedal: first.object.name === "pedal" && first.point.x > 0.03,
      part: first.object.parent?.userData.part as Part | undefined,
      piece: cabinet.part(first.object) ?? undefined,
    };
  }
  function clear() {
    if (timer) window.clearTimeout(timer);
    if (held) v.clock.release();
    timer = 0;
    pointer = null;
    held = false;
  }
  let clicked: Hit = {};
  const lens = (e: PointerEvent) => {
    const rect = el.getBoundingClientRect();
    spot.set(
      clamp((e.clientX - rect.x) / rect.width),
      clamp((e.clientY - rect.y) / rect.height),
    );
    redraw();
  };
  const start = (e: PointerEvent) => {
    clear();
    if (!e.isPrimary || e.button !== 0) return;
    if (v.nav.loupe) {
      lens(e);
      return;
    }
    pointer = e.pointerId;
    origin.set(e.clientX, e.clientY);
    clicked = hit(e);
    if (
      clicked.part === "key" &&
      !(v.nav.mode === "comprendre" && (v.nav.after || v.nav.sustain))
    ) {
      timer = window.setTimeout(() => {
        if (pointer === e.pointerId) {
          held = true;
          v.play(true);
        }
      }, 185);
    }
  };
  const move = (e: PointerEvent) => {
    if (v.nav.loupe) {
      lens(e);
      return;
    }
    if (
      e.pointerId === pointer &&
      Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 6
    )
      clear();
  };
  const end = (e: PointerEvent) => {
    move(e);
    if (pointer !== e.pointerId) return;
    const p = held ? {} : clicked;
    clear();
    if (p.pedal && v.nav.mode === "comprendre" && v.nav.sustain)
      v.clock.setPedal(!v.clock.pedal);
    else if (p.part) v.inspectPart(p.part);
    else if (p.piece && v.nav.mode !== "comprendre") {
      v.part(p.piece);
      if (p.piece === "keys")
        v.onMessage(
          "La touche active est le Do4, près du centre. Utilisez la commande Écouter Do4.",
        );
    }
  };
  const keys = (e: KeyboardEvent) => {
    if (!inWorkspace(e) || !v.nav.loupe || !e.key.startsWith("Arrow")) return;
    const d = e.key.substring(5);
    spot.set(
      clamp(spot.x + (d === "Left" ? -0.045 : d === "Right" ? 0.045 : 0)),
      clamp(spot.y + (d === "Up" ? -0.045 : d === "Down" ? 0.045 : 0)),
    );
    redraw();
  };
  el.addEventListener("pointerdown", start);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", clear);
  window.addEventListener("blur", clear);
  window.addEventListener("keydown", keys);
  return {
    cancel: clear,
    magnify(w: number, h: number) {
      const glass = v.api.lens,
        ctx = glass?.getContext("2d");
      if (!ctx || !glass || !v.nav.loupe) return;
      const size = Math.min(h * 0.62, w * 0.42, 211);
      const src = (size * el.width) / w / 2.1;
      const cx = clamp(spot.x * el.width, src / 2, el.width - src / 2);
      const cy = clamp(spot.y * el.height, src / 2, el.height - src / 2);
      glass.style.width = glass.style.height = `${size}px`;
      glass.style.left = `${clamp(spot.x * w - size / 2, 4, w - size - 4)}px`;
      glass.style.top = `${clamp(spot.y * h - size / 2, 4, h - size - 4)}px`;
      // Read after the current 3D draw, while the WebGL framebuffer is live.
      ctx.clearRect(0, 0, glass.width, glass.height);
      ctx.drawImage(
        el,
        cx - src / 2,
        cy - src / 2,
        src,
        src,
        0,
        0,
        glass.width,
        glass.height,
      );
    },
    dispose() {
      clear();
      el.removeEventListener("pointerdown", start);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", end);
      el.removeEventListener("pointercancel", clear);
      window.removeEventListener("blur", clear);
      window.removeEventListener("keydown", keys);
    },
  };
}
