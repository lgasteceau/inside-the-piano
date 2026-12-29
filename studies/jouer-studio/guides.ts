import { Vector3, type PerspectiveCamera } from "three";
import { pitch, scalePlan, strike } from "../grand-d/layout";
import { layout, type Poses } from "../jouer-d/rig";
import { keys } from "../jouer/piano";

const courses = scalePlan();
export function guides(
  host: HTMLElement,
  camera: PerspectiveCamera,
  wake: () => void,
) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  host.replaceChildren(svg);
  const v = new Vector3();
  let w = 0,
    h = 0,
    hover = 0,
    lastPaint = "";
  function point(x: number, y: number, z: number) {
    v.set(x * 0.001, y * 0.001, z * 0.001).project(camera);
    return [Math.round(((v.x + 1) * w) / 2), Math.round(((1 - v.y) * h) / 2)];
  }
  function onKey(i: number, down: boolean) {
    const k = layout[i];
    return point(
      k.x,
      (k.sharp ? 753 : 741) - (down ? 9 : 0),
      k.sharp ? 651 : 707,
    );
  }
  const tip = document.createElement("span");
  tip.className = "tip";
  host.append(tip);
  const tags = keys.map((k) => {
    const b = document.createElement("span");
    b.className = k.black ? "accidental" : "natural";
    b.textContent = k.name;
    host.append(b);
    return b;
  });
  function place(el: HTMLElement, x: number, y: number) {
    el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
  }
  function badge(label: string, [x, y]: number[], side: number, dy: number) {
    const bw = label.length * 6.7 + 17,
      tx = Math.max(
        bw / 2 + 5,
        Math.min(w - bw / 2 - 5, x + side * (bw / 2 + 23)),
      ),
      ty = Math.max(15, Math.min(h - 15, y + dy));
    return `<path d="M${x} ${y} L${tx} ${ty}" stroke="#fff9ed" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="4" fill="#24dab0" stroke="#083a32" stroke-width="2"/><rect x="${tx - bw / 2}" y="${ty - 11}" width="${bw}" height="22" rx="5" fill="#103f37"/><text x="${tx}" y="${ty + 4}" text-anchor="middle" fill="white">${label}</text>`;
  }
  function draw(
    view: string,
    poses: Poses,
    last: number,
    width: number,
    height: number,
  ) {
    const active = document.activeElement;
    const focus =
      active instanceof HTMLElement &&
      active.matches("#board button:focus-visible")
        ? Number(active.dataset.midi)
        : 0;
    const names = document.body.classList.contains("named");
    const i = (hover || focus || last) - 21;
    const pos = poses[i];
    const sig = [
      view,
      width,
      height,
      camera.position.x,
      hover,
      focus,
      i,
      names,
      pos.hammer,
      pos.down,
      pos.lift,
      poses.map((p) => +p.down).join(""),
    ].join("/");
    if (sig === lastPaint) return;
    lastPaint = sig;
    w = width;
    h = height;
    svg.replaceChildren();
    const annotated = view === "d",
      show = view !== "e";
    for (const [j, label] of tags.entries()) {
      label.hidden =
        !names ||
        !show ||
        (j === i && (annotated || !!hover || !!focus)) ||
        poses[j].down;
      if (!label.hidden) {
        const [x, y] = onKey(j, false);
        // Keep accidentals legible in perspective. Below the spacing needed
        // for full labels, leave octave landmarks and use the exact hover tip.
        const k = layout[j];
        const adjacent = point(
          k.x + pitch,
          k.sharp ? 753 : 741,
          k.sharp ? 651 : 707,
        )[0];
        const spacing = Math.abs(adjacent - x);
        label.hidden =
          x < 11 ||
          x > w - 11 ||
          y > h - 5 ||
          (spacing < 19 && keys[j].midi % 12 !== 0);
        if (layout[j].sharp)
          label.textContent =
            spacing < 29 ? keys[j].name.slice(0, -1) : keys[j].name;
        if (!label.hidden)
          place(label, x, k.sharp && [3, 8].includes(k.midi % 12) ? y - 12 : y);
      }
    }
    tip.hidden = annotated || !show || !(hover || focus);
    const xy = onKey(i, pos.down);
    if (!tip.hidden) {
      tip.textContent = keys[i].name;
      place(
        tip,
        Math.max(28, Math.min(w - 28, xy[0])),
        Math.max(22, xy[1] - 26),
      );
    }
    if (!annotated) return;
    const c = courses[i];
    const angle =
      pos.hammer *
      (Math.asin(
        (c.level - c.r - 798) /
          Math.hypot(c.level - 858 + 15 * (1 - i / 188), 448 - strike),
      ) -
        Math.atan2(c.level - 858 + 15 * (1 - i / 188), 448 - strike));
    const y = c.level - 858;
    const head = point(
      c.x,
      798 + y * Math.cos(angle) + (448 - strike) * Math.sin(angle),
      448 + y * Math.sin(angle) + (strike - 448) * Math.cos(angle),
    );
    const felt = point(
      c.at(281),
      c.level + c.r + 17 + (pos.lift ? 10 : 0),
      281,
    );
    if (xy[0] < 0 || xy[0] > w || head[0] < 0 || head[0] > w) return;
    const anchors = [xy, head];
    if (keys[i].fitted) anchors.push(felt);
    const line = anchors.map((p) => p.join(",")).join(" ");
    const side = head[0] < w * 0.5 ? 1 : -1;
    svg.innerHTML =
      `<polyline points="${line}" stroke="#153830" stroke-width="4" fill="none"/><polyline points="${line}" stroke="#72ffde" stroke-width="2" fill="none" stroke-dasharray="5 3"/>` +
      badge(keys[i].name, xy, xy[0] < w / 2 ? 1 : -1, -15) +
      badge("Marteau", head, side, 16) +
      (keys[i].fitted
        ? badge("Étouffoir", felt, side, -10)
        : badge("Sans étouffoir", head, side, -26));
  }
  return {
    draw,
    hover(n: number) {
      if (hover !== n) {
        hover = n;
        wake();
      }
    },
    dispose() {
      host.replaceChildren();
    },
  };
}
