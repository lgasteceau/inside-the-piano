import "../../docs/piano-v2/base.css";
import "../jouer/style.css";
import "./studio.css";
import { sampleFrame } from "./contact";
import { shortcutsEnabled } from "../piano-v2/keyboard";
import { Piano, keys, key, natural, visible } from "../jouer/piano";
import { createView } from "./scene";
function el(id: string) {
  const element = document.getElementById(id);
  if (!element) throw Error(`Missing #${id}`);
  return element;
}
const board = el("board"),
  stage = el("stage"),
  range = el("range") as HTMLInputElement;
const layout = el("layout") as HTMLSelectElement,
  latch = el("latch") as HTMLInputElement;
const codes = "AWSEDFTGYHUJK";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const params = new URLSearchParams(location.search);
const requested = Number(params.get("delay") ?? 0);
const piano = new Piano([0, 12, 24].includes(requested) ? requested : 0);
const now = () => performance.now();
let view: ReturnType<typeof createView>,
  mode = "",
  start = 23,
  count = 0,
  focus = 60,
  base = 60,
  frame = 0,
  timer = 0;
const test = params.has("measure");
const samples = {
  frames: [] as number[],
  poses: [] as number[],
  draw: [] as number[],
  response: [] as number[],
  impact: [] as number[],
  event: [] as number[],
  missed: 0,
};
const pending: { t: number; impact: number; n: number; seen: boolean }[] = [];
let previous = 0,
  lastFrame = -Infinity;
function wake() {
  if (!frame) frame = requestAnimationFrame(paint);
}
function paint() {
  frame = 0;
  const t = now();
  piano.collect(t);
  const poses = sampleFrame(piano, t, lastFrame, reduced.matches);
  lastFrame = t;
  const ready = now();
  view.draw(poses);
  // End of CPU submission, not the physical display time.
  const done = now();
  if (test) {
    if (previous) samples.frames.push(t - previous);
    samples.poses.push(ready - t);
    samples.draw.push(done - ready);
    for (let i = pending.length - 1; i >= 0; i--) {
      const p = pending[i];
      if (!p.seen) {
        samples.response.push(done - p.t);
        p.seen = true;
      }
      if (t >= p.impact) {
        samples.impact.push(done - p.impact);
        if (poses[p.n - 21].hammer !== 1 || piano.hits.get(p.n) !== p.impact)
          samples.missed++;
        pending.splice(i, 1);
      }
    }
  }
  const moving =
    !reduced.matches && [...piano.hits.values()].some((at) => t < at + 120);
  previous = moving ? t : 0;
  if (moving) wake();
  clearTimeout(timer);
  expire();
}
function expire() {
  piano.collect(now());
  if (piano.voices.length)
    timer = window.setTimeout(
      expire,
      Math.max(1, Math.min(...piano.voices.map((v) => v.end)) - now()),
    );
}
let activation = 0;
const buttons = keys.map((k) => {
  const b = document.createElement("button");
  b.dataset.midi = String(k.midi);
  b.className = k.black ? "black" : "white";
  b.setAttribute("aria-label", k.name);
  b.innerHTML = `<small></small><span>${k.name}</span>`;
  board.append(b);
  const mini = document.createElement("i");
  mini.className = b.className;
  mini.style.left = `${(k.x / 52) * 100}%`;
  el("mini").append(mini);
  b.onfocus = () => roving(k.midi);
  b.onclick = (e) => {
    if (e.detail !== 0) return;
    const owner = `assist${++activation}`;
    play(owner, k.midi, e.timeStamp);
    if (!latch.checked)
      setTimeout(() => {
        if (piano.held.has(owner)) release(owner);
      }, 160);
  };
  return { b, mini, k };
});
function roving(n: number) {
  focus = n;
  wake();
  for (const { b, k } of buttons) b.tabIndex = k.midi === n ? 0 : -1;
}
function refresh() {
  const held = new Set(piano.held.values());
  document.body.classList.toggle("played", piano.strikes > 0);
  let outside = 0;
  for (const { b, k, mini } of buttons) {
    const pressed = held.has(k.midi);
    if (pressed && b.hidden) outside++;
    if (b.getAttribute("aria-pressed") !== String(pressed)) {
      b.setAttribute("aria-pressed", String(pressed));
      mini.classList.toggle("on", pressed);
    }
  }
  el("summary").textContent =
    held.size +
    " touche" +
    (held.size === 1 ? "" : "s") +
    (outside ? ` · ${outside} hors champ` : "");
  const last = key(piano.last);
  el("detail").textContent =
    last.name +
    " · " +
    (held.has(last.midi) ? "enfoncée" : "libre") +
    " · " +
    (!last.fitted
      ? "sans étouffoir"
      : piano.lifted(last.midi)
        ? "étouffoir levé"
        : "étouffoir posé");
  el("pedal").setAttribute("aria-pressed", String(piano.pedals.size > 0));
  wake();
}
function windowAt(first: number, target?: number) {
  start = Math.max(0, Math.min(52 - count, first));
  range.max = String(52 - count);
  range.value = String(start);
  const span = `${natural[start].name} – ${natural[start + count - 1].name}`;
  range.setAttribute("aria-valuetext", span);
  el("span").textContent = span;
  el("window").style.cssText =
    `left:${(start / 52) * 100}%;width:${(count / 52) * 100}%`;
  base = natural[start].midi;
  const labels = layout.value === "AZERTY" ? "QZSEDFTGYHUJK" : codes;
  for (const { b, k } of buttons) {
    b.hidden = !visible(k, start, count);
    b.style.left = `${((k.x - start) / count) * 100}%`;
    b.children[0].textContent = layout.value
      ? (labels[k.midi - base] ?? "")
      : "";
  }
  roving(target ?? (visible(key(focus), start, count) ? focus : base));
  view.resize(start, count);
  refresh();
}
function resize() {
  if (!board.clientWidth) return;
  const old = count;
  count = Math.max(2, Math.min(21, Math.floor(board.clientWidth / 44)));
  board.style.setProperty("--w", `${100 / count}%`);
  const first = old
    ? old === count
      ? start
      : Math.floor(key(piano.last).x - count / 2)
    : 23 - (count === 21 ? 7 : 0);
  windowAt(
    board.contains(document.activeElement) && !visible(key(focus), first, count)
      ? Math.floor(key(focus).x - count / 2)
      : first,
  );
}
function select(next: string) {
  if (next === mode) return;
  view?.dispose();
  try {
    view = createView(stage, next === "3d", { piano, play, release, wake });
  } catch (error) {
    if (next !== "3d") throw error;
    mode = "";
    select("svg");
    el("notice").textContent = "3D indisponible. Coupe SVG active.";
    return;
  }
  mode = next;
  if (next === "3d")
    stage.firstElementChild?.addEventListener(
      "webglcontextlost",
      (event) => {
        if (event.target !== stage.firstElementChild) return;
        select("svg");
        el("notice").textContent = "Contexte 3D perdu. Coupe SVG active.";
      },
      { once: true },
    );
  document.body.classList.toggle("paper", next === "svg");
  displayBoard();
  el("a").setAttribute("aria-pressed", String(next === "svg"));
  el("b").setAttribute("aria-pressed", String(next === "3d"));
  resize();
}
function play(owner: string, n: number, eventTime = now()) {
  const t = now();
  if (latch.checked) {
    owner = `hold${n}`;
    if (piano.held.has(owner)) {
      release(owner);
      return;
    }
  }
  const impact = piano.down(owner, n, t);
  if (test && impact !== undefined) {
    samples.event.push(t - eventTime);
    pending.push({ t, impact, n, seen: false });
  }
  refresh();
}
function release(owner: string) {
  piano.up(owner, now());
  refresh();
}
function pedal(owner: string, on: boolean) {
  piano.pedal(owner, on, now());
  refresh();
}
const pointers = new Map<number, number>();
function stop() {
  pointers.clear();
  piano.stop();
  el("notice").textContent = "";
  pending.length = 0;
  clearTimeout(timer);
  refresh();
}
function hit(e: PointerEvent) {
  const button = document
    .elementFromPoint(e.clientX, e.clientY)
    ?.closest("button");
  return button && board.contains(button) ? Number(button.dataset.midi) : 0;
}
board.onpointerdown = (e) => {
  if (e.button !== 0) return;
  const n = hit(e);
  if (!n) return;
  e.preventDefault();
  board.setPointerCapture(e.pointerId);
  buttons[n - 21].b.focus({ preventScroll: true });
  pointers.set(e.pointerId, n);
  play(`p${e.pointerId}`, n, e.timeStamp);
};
board.onpointermove = (e) => {
  if (!pointers.has(e.pointerId) || latch.checked) return;
  const n = hit(e);
  if (n === pointers.get(e.pointerId)) return;
  pointers.set(e.pointerId, n);
  if (n) play(`p${e.pointerId}`, n, e.timeStamp);
  else release(`p${e.pointerId}`);
};
board.onlostpointercapture =
  board.onpointerup =
  board.onpointercancel =
    (e: PointerEvent) => {
      if (pointers.delete(e.pointerId)) release(`p${e.pointerId}`);
    };
board.oncontextmenu = (e) => e.preventDefault();
board.onkeydown = (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
  const target = (
    {
      Home: 21,
      End: 108,
      ArrowLeft: focus - 1,
      ArrowRight: focus + 1,
    } as Record<string, number>
  )[e.key];
  if (target !== undefined) {
    e.preventDefault();
    if (!key(target)) return;
    if (!visible(key(target), start, count))
      windowAt(Math.floor(key(target).x - count / 2), target);
    buttons[target - 21].b.focus();
    return;
  }
  const mapped =
    layout.value && /^Key[A-Z]$/.test(e.code)
      ? codes.indexOf(e.code.slice(3))
      : -1;
  if (layout.value && e.code === "ShiftLeft") {
    if (!e.repeat) pedal("shift", true);
    return;
  }
  const n =
    e.key === "Enter" || e.code === "Space"
      ? focus
      : mapped >= 0
        ? base + mapped
        : 0;
  if (!key(n)) return;
  e.preventDefault();
  if (!e.repeat) play(`k${e.code}`, n, e.timeStamp);
};
window.onkeyup = (e) => {
  if (e.code === "ShiftLeft") pedal("shift", false);
  if (piano.held.has(`k${e.code}`)) release(`k${e.code}`);
};
// Key owners survive local camera changes. Keyup and window blur still clear them.
window.onkeydown = (e) => {
  if (
    e.defaultPrevented ||
    e.isComposing ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    document.querySelector(":popover-open")
  )
    return;
  if (e.key === "Escape") {
    if (document.body.classList.contains("clean")) {
      el("hide").click();
      return;
    }
    if (
      !document.fullscreenElement &&
      !document.body.classList.contains("expanded")
    )
      stop();
    else leaveFull();
    return;
  }
  if (
    layout.value &&
    !board.contains(e.target as Node) &&
    !(e.target instanceof HTMLSelectElement)
  ) {
    if (e.code === "ShiftLeft") {
      pedal("shift", true);
      return;
    }
    const i = /^Key[A-Z]$/.test(e.code) ? codes.indexOf(e.code.slice(3)) : -1;
    if (i >= 0 && key(base + i) && !e.repeat) {
      e.preventDefault();
      play(`k${e.code}`, base + i, e.timeStamp);
    }
  }
};
reduced.addEventListener("change", wake);
window.onblur = stop;
window.onpagehide = stop;
document.onvisibilitychange = () => {
  if (document.hidden) stop();
};
el("stop").onclick = stop;
el("pedal").onclick = () => pedal("button", !piano.pedals.has("button"));
el("a").onclick = () => {
  select("svg");
  el("settings").hidePopover();
};
el("b").onclick = () => {
  select("3d");
  el("settings").hidePopover();
};
el("prev").onclick = () => windowAt(start - 7);
el("next").onclick = () => windowAt(start + 7);
range.oninput = () => windowAt(+range.value);
layout.value = shortcutsEnabled() ? "AZERTY" : "";
layout.onchange = () => {
  windowAt(start);
  mapping();
};
latch.onchange = () => {
  for (const owner of piano.held.keys())
    if (owner.startsWith("hold")) release(owner);
};
el("report").onclick = () => {
  el("notice").textContent =
    ([...new Set(piano.held.values())].map((n) => key(n).name).join(", ") ||
      "Aucune touche") +
    ". Forte " +
    (piano.pedals.size ? "active" : "inactive") +
    ". " +
    el("detail").textContent;
};
const compact = matchMedia(
  "(max-width: 760px), (pointer:coarse), (max-height:500px)",
);
let userBoard: boolean | undefined;
function displayBoard() {
  const show =
    mode === "svg" ||
    compact.matches ||
    (userBoard ?? document.body.dataset.view === "e");
  document.body.classList.toggle("tactile", show);
  el("keyboard").setAttribute("aria-pressed", String(show));
}
compact.onchange = displayBoard;
new MutationObserver(displayBoard).observe(document.body, {
  attributes: true,
  attributeFilter: ["data-view"],
});
el("keyboard").onclick = () => {
  userBoard = !document.body.classList.contains("tactile");
  displayBoard();
};
const names = el("names") as HTMLInputElement;
names.onchange = () => {
  document.body.classList.toggle("named", names.checked);
  wake();
};
const letters = el("letters") as HTMLInputElement;
letters.onchange = () =>
  document.body.classList.toggle("letters", letters.checked);
function mapping() {
  el("mapping").textContent = layout.value
    ? `Depuis la première note de la fenêtre · ${layout.value === "AZERTY" ? "Q Z S E D F T G Y H U J K" : "A W S E D F T G Y H U J K"}`
    : "";
}
mapping();
function toggleLabel(id: string, on: boolean, title: string) {
  el(id).setAttribute("aria-pressed", String(on));
  el(id).setAttribute("aria-label", title);
  el(id).title = title;
}
el("hide").onclick = () => {
  const hidden = document.body.classList.toggle("clean");
  toggleLabel(
    "hide",
    hidden,
    hidden ? "Afficher les commandes" : "Masquer les commandes",
  );
};
function syncFull() {
  const full =
    !!document.fullscreenElement ||
    document.body.classList.contains("expanded");
  document.body.classList.toggle("wide", full);
  toggleLabel("full", full, full ? "Quitter le plein écran" : "Plein écran");
}
function leaveFull() {
  if (document.fullscreenElement) void document.exitFullscreen();
  document.body.classList.remove("expanded");
  syncFull();
}
el("full").onclick = async () => {
  if (document.body.classList.contains("wide")) {
    leaveFull();
    return;
  }
  try {
    await el("lab").requestFullscreen();
  } catch {
    document.body.classList.add("expanded");
    el("notice").textContent = "Plein écran indisponible. Vue agrandie.";
  }
  syncFull();
};
document.addEventListener("fullscreenchange", syncFull);
board.addEventListener("focusout", wake);
el("report").addEventListener("click", () => el("settings").hidePopover());
select("3d");
new ResizeObserver(resize).observe(board);
if (test)
  Object.assign(window, {
    probe: {
      piano,
      samples,
      play,
      release,
      stop,
      pedal,
      read: () => ({ mode, start, count, ...view.stats() }),
    },
  });
