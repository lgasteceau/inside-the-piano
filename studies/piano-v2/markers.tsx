import { useLayoutEffect, useSyncExternalStore } from "react";
import type { OrthographicCamera, Vector3Tuple } from "three";
import { Vector3 } from "three";
import { aperture, leafCentre, lidPivot } from "../grand-d/cabinet";
import type { Part } from "../grand-key/assembly";
import { boardView } from "./trail";
import { course, crown, clamp } from "../grand-key/motion";
import { pin, tags, type View } from "../grand-key/views";
import { atlas, type Item, items, keyNames, number } from "./course";
import { casing } from "./layers";
import type { Nav, Visit } from "./visit";

const lid = new Vector3(287, leafCentre, -84)
  .sub(new Vector3(...lidPivot))
  .applyAxisAngle(new Vector3(0, 0, 1), aperture)
  .add(new Vector3(...lidPivot))
  .multiplyScalar(0.001);
type Mark = {
  id: Item | Part;
  text: string;
  left: boolean;
  placement?: Vector3Tuple;
  serial?: string;
  view?: View;
};
const targets: Record<Item, Vector3Tuple> = {
  action: [-0.04, 0.8, 0.44],
  casework: [0.715, 0.82, 0.11],
  keys: [-0.0593, 0.741, 0.686],
  cover: lid.toArray(),
  lyre: [0.062, 0.062, 0.533],
  strings: [0.377, 0.893, 0.115],
  frame: [0.123, 0.932, -0.271],
  board: [-0.39, 0.836, -0.27],
  pins: [-0.253, 0.912, 0.388],
};
const off: Record<Item, Vector3Tuple> = {
  action: [0, 0, 0],
  casework: [0, 0, 0],
  keys: [0.025, 0.016, 0.495],
  board: [-0.193, 0.448, -0.085],
  frame: [-0.025, 0.838, -0.045],
  strings: [0.145, 1.237, 0.013],
  cover: [-0.065, 1.641, -0.107],
  lyre: [-0.2, 0.006, 0.252],
  pins: [0.145, 1.237, 0.013],
};
function markers(n: Nav, spot: Part): Mark[] {
  if (n.mode !== "comprendre") {
    const { exposed, open, spread } = casing(n);
    if (n.macro || n.isolated)
      return n.piece === "keys" && (n.isolated || n.masks[4] !== 2)
        ? [{ id: "key", text: "Do4", left: true, view: "clavier" }]
        : [];
    const active: Item[] = spread
      ? ["cover", "strings", "frame", "board", "keys", "lyre"]
      : exposed
        ? ["keys", "strings", "frame", "pins"]
        : n.angle === "dessus"
          ? open
            ? ["keys", "cover", "strings", "pins"]
            : ["keys", "cover"]
          : open
            ? ["keys", "strings", "cover", "lyre"]
            : ["keys", "cover", "lyre"];
    if (
      n.mode === "anatomie" &&
      !active.includes(n.piece) &&
      !(exposed && n.piece === "cover") &&
      !(spread && n.piece === "action")
    )
      active.push(n.piece);
    return active
      .filter((k) => n.masks[atlas[k].layer] !== 2)
      .map((id) => {
        const v = new Vector3(...targets[id]);
        if (id === "cover" && !open) v.set(-0.102, 0.988, -0.077);
        if (
          id === "strings" &&
          n.angle === "dessus" &&
          open &&
          !spread &&
          !exposed
        )
          v.set(0.596, 0.894, 0.145);
        if (spread) v.add(new Vector3(...off[id]));
        return {
          id,
          text: atlas[id].label,
          serial: number(items.indexOf(id)),
          left: ["cover", "keys", "board", "pins"].includes(id),
          placement: v.toArray(),
        };
      });
  }
  if (n.sustain) {
    if (n.panorama)
      return [
        {
          id: "lyre",
          left: false,
          text: "Pédale forte",
          placement: [0.065, 0.065, 0.531],
        },
        { id: "key", left: true, text: "Do4", placement: targets.keys },
      ];
    return [
      { id: "damper", view: "mute", left: true, text: "Étouffoir" },
      { id: "strings", view: "mute", left: false, text: "Cordes du Do4" },
    ];
  }
  if (boardView(n)) {
    const voice = course.voices[1],
      z = voice.pins[0].z;
    return [
      {
        id: "strings",
        text: "A · Point d’appui",
        placement: [
          (course.at(z) + voice.dx) / 1000,
          course.level / 1000,
          z / 1000,
        ],
        left: false,
      },
      {
        id: "board",
        text: "Table d’harmonie",
        placement: [-0.39, 0.836, 0.032],
        left: true,
      },
    ];
  }
  if (n.after === "cordes")
    return [
      {
        id: "strings",
        text: "Trois cordes",
        left: false,
        placement: [course.at(115) / 1000, course.level / 1000, 0.115],
      },
      {
        id: "hammer",
        text: "Point de frappe",
        left: true,
        placement: [
          course.at(crown[0]) / 1000,
          course.level / 1000,
          crown[0] / 1000,
        ],
      },
    ];
  const view =
    n.reading === "detail"
      ? (n.detail ?? "escape")
      : n.reading === "ghost"
        ? "ghost"
        : "action";
  return (tags[view] ?? []).map(([id, label, dx]) => {
    if (
      id === "lever" &&
      (view === "action" || view === "profile" || view === "ghost") &&
      (spot === "fork" || (spot === "jack" && view === "ghost"))
    ) {
      return { id: spot, view, left: false, text: keyNames[spot] ?? label };
    }
    return {
      id,
      view,
      left: dx < 0,
      text:
        label === "Bâton" || label === "Chevalet" || label === "Levier"
          ? (keyNames[id] ?? label)
          : label,
    };
  });
}
// In the overview these two pins operate the instrument. A selected
// anatomy part or a phase label cannot tell whether a control is down.
function pedalPress(v: Visit, id?: string) {
  const n = v.nav;
  if (n.mode !== "comprendre" || !n.sustain || !n.panorama) return;
  if (id === "lyre") return v.clock.pedal;
  if (id === "key") return v.clock.keyDown;
}

export function Flags({ v, n, list }: { v: Visit; n: Nav; list: boolean }) {
  const spot = useSyncExternalStore(v.clock.subscribe, () => v.spot.part);
  const pedal = n.mode === "comprendre" && n.sustain;
  const foot = useSyncExternalStore(v.clock.subscribe, () =>
    pedalPress(v, "lyre"),
  );
  const key = useSyncExternalStore(v.clock.subscribe, () =>
    pedalPress(v, "key"),
  );

  function pressed(id: Mark["id"], view?: View) {
    if (pedal) return id === "lyre" ? foot : id === "key" ? key : undefined;
    if (view === "clavier") return;
    if (n.mode === "comprendre") return n.selected === id;
    return n.mode === "anatomie" && n.piece === id;
  }
  // Reproject freshly mounted pins even when a step stops the demand loop.
  useLayoutEffect(() => {
    if (spot && n.labels) v.clock.wake();
  }, [spot, n.labels, v]);
  return (
    <div
      ref={(el) => {
        v.api.tags = list ? null : el;
      }}
      className={list ? "pin-list" : "references"}
      data-sheet={n.mode === "comprendre"}
    >
      {(n.labels || n.mode === "anatomie") &&
        !n.loupe &&
        markers(n, spot)
          .filter((m) => n.labels || m.id === n.piece)
          .map(({ id, view, text, placement, serial, left }) => (
            <div
              key={`${id}-${placement?.join(",") ?? view}`}
              className={list ? undefined : "reference"}
              data-id={id}
              data-side={left ? "left" : "right"}
              data-point={placement?.join(",")}
              data-view={view}
            >
              <svg aria-hidden="true" focusable="false">
                <path />
              </svg>
              <button
                type="button"
                className={list ? undefined : "note-line"}
                title={text}
                aria-label={
                  pedal
                    ? n.panorama
                      ? `${text} sur le piano`
                      : `${text} · voir le piano entier`
                    : view === "clavier"
                      ? "Jouer le Do4"
                      : serial
                        ? text
                        : `Examiner · ${text}`
                }
                aria-pressed={pressed(id, view)}
                onClick={() => {
                  if (pedal) {
                    if (id === "lyre") v.clock.setPedal(!v.clock.pedal);
                    else if (id === "key") v.clock.toggleKey();
                    else v.patch({ panorama: true });
                  } else if (boardView(n))
                    v.follow(id === "strings" ? "chevalet" : "table");
                  else if (n.mode === "comprendre" && n.after)
                    v.inspectPart(id as Part);
                  else if (view === "clavier") v.play();
                  else if (n.mode !== "comprendre") v.part(id as Item);
                  else if (id === "key" && view !== "check")
                    v.read("detail", "balance");
                  else
                    v.read(
                      "detail",
                      view === "check"
                        ? "check"
                        : view === "escape" && id === "hammer"
                          ? "escape"
                          : (
                              {
                                hammer: "strike",
                                fork: "escape",
                                lever: "balance",
                                jack: "escape",
                                damper: "mute",
                                strings: "vibration",
                                lift: "mute",
                                key: "balance",
                              } as Record<string, View>
                            )[id],
                    );
                }}
              >
                <i />
                {serial && <b>{serial}</b>}
                <span>{text}</span>
              </button>
            </div>
          ))}
    </div>
  );
}
const point = new Vector3();
const fixed = new WeakMap<HTMLElement, Vector3Tuple>();
const last = new WeakMap<HTMLElement, string>();
function anchor(el: HTMLElement, v: Visit) {
  if (
    v.nav.mode === "comprendre" &&
    v.nav.sustain &&
    el.dataset.id === "lyre"
  ) {
    const toe: Vector3Tuple = [0.065, v.clock.pedal ? 0.058 : 0.067, 0.531];
    return toe;
  }
  if (!el.dataset.point)
    return pin(el.dataset.view as View, el.dataset.id as Part, v.clock.pose);
  let p = fixed.get(el);
  if (!p) {
    p = el.dataset.point.split(",").map(Number) as Vector3Tuple;
    fixed.set(el, p);
  }
  return p;
}
export function locate(
  v: Visit,
  cam: OrthographicCamera,
  w: number,
  h: number,
  moving: boolean,
) {
  const holder = v.api.tags;
  if (!holder) return;
  const refs = holder.children;
  if (!refs.length) return;
  const mechanics = v.nav.mode === "comprendre";
  const boxes = Array.from(refs).map((child, i) => {
    const el = child as HTMLElement,
      button = el.children[1] as HTMLButtonElement;
    const id = el.dataset.id;
    const size = button.offsetWidth;
    point.fromArray(anchor(el, v)).project(cam);
    const left = el.dataset.side === "left";
    const x = ((point.x + 1) * w) / 2,
      y = ((1 - point.y) * h) / 2;
    const emphasis =
      pedalPress(v, id) ??
      (mechanics
        ? (v.nav.selected ?? v.spot.part) === id
        : (v.nav.mode === "anatomie" && v.nav.piece === id) || id === "key");
    const screen = w < 620;
    let side = left;
    if (mechanics && !screen && w < 770 && x < w * 0.36) side = true;
    if (mechanics && !screen && w < 770 && x > w * 0.64 && id !== "hammer")
      side = false;
    const safe =
      point.z >= -1 && point.z <= 1 && x > 8 && x < w - 8 && y > 9 && y < h - 9;
    const pad = w > 815 ? 15 : 5;
    const top =
      (id === "hammer" && el.dataset.view !== "strike") ||
      (id === "strings" && (mechanics || screen)) ||
      id === "damper" ||
      id === "cover" ||
      id === "frame" ||
      (id === "jack" && el.dataset.view !== "escape") ||
      (id === "fork" && el.dataset.view === "escape") ||
      id === "pins";
    const nearEdge = screen || mechanics;
    const aim =
      nearEdge && mechanics && !(v.nav.sustain && v.nav.panorama)
        ? clamp(
            x + (side ? -1 : 1) * (0.145 * w),
            pad + size / 2,
            w - pad - size / 2,
          )
        : side
          ? pad + size / 2
          : w - pad - size / 2;
    const offset = mechanics
      ? 0
      : id === "strings"
        ? -33
        : id === "keys"
          ? 38
          : id === "key"
            ? 70
            : 0;
    const border = screen ? 24 : Math.max(25, h * 0.108);
    const labelY = nearEdge
      ? top
        ? border
        : h - border
      : clamp(y + offset, 27, h - 27);
    return {
      i,
      el,
      id,
      x,
      y,
      size,
      aim,
      labelY,
      safe,
      emphasis,
      top,
      nearEdge,
      button,
    };
  });
  boxes.sort((a, b) => Number(b.emphasis) - Number(a.emphasis) || a.i - b.i);
  const occupied: { x: number; y: number; width: number }[] = [];
  for (const k of boxes) {
    const { el, button, x, y, size, emphasis, id, nearEdge } = k;
    const pad = 4 + size / 2;
    const available = (cx: number, cy: number) =>
      cx >= pad &&
      cx <= w - pad &&
      cy >= 21 &&
      cy <= h - 21 &&
      !occupied.some(
        (o) =>
          Math.abs(o.x - cx) < (o.width + size) / 2 + 7 &&
          Math.abs(o.y - cy) < 43,
      );
    const choices = nearEdge
      ? [0, -size * 0.66, size * 0.66, -size - 4, size + 4, -w * 0.46, w * 0.46]
      : [0];
    let tx = k.aim,
      ty = k.labelY,
      show = false;
    if (k.safe && !moving) {
      const rows = nearEdge ? [0] : [0, -51, 51, -102, 102];
      outer: for (const d of rows)
        for (const step of choices) {
          const cx = clamp(k.aim + step, pad, w - pad),
            cy = k.labelY + d;
          if (available(cx, cy)) {
            tx = cx;
            ty = cy;
            show = true;
            break outer;
          }
        }
      if (
        w < 510 &&
        !emphasis &&
        ((mechanics && ["lever", "fork"].includes(id ?? "")) ||
          (!mechanics && occupied.length >= 4))
      )
        show = false;
    }
    const stamp = show
      ? [
          x.toFixed(2),
          y.toFixed(2),
          tx.toFixed(2),
          ty.toFixed(2),
          emphasis,
          size,
        ].join(":")
      : "";
    if (show) occupied.push({ x: tx, y: ty, width: size });
    if (last.get(el) === stamp) continue;
    last.set(el, stamp);
    el.style.visibility = show ? "visible" : "hidden";
    if (!show) continue;
    el.dataset.active = String(emphasis);
    const dx = tx - x,
      dy = ty - y;
    el.style.transform = `translate3d(${x}px,${y}px,0)`;
    button.style.transform = `translate3d(${dx}px,${dy}px,0) translate(-50%,-50%)`;
    const s = Math.sign(dx) * Math.min(Math.abs(dy) + 6, Math.abs(dx));
    const m = nearEdge ? `L${dx} ${dy * 0.7}` : `L${s} ${dy}`;
    el.firstElementChild?.firstElementChild?.setAttribute(
      "d",
      `M0 0 ${m} L${dx} ${dy}`,
    );
  }
}
