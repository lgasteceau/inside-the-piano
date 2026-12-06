import { resolveShortcut, type CameraAction, type Preferences } from "../lib/preferences";

type CameraListener = (action: CameraAction, distance: number) => void;

export function createCameraNavigation() {
  const listeners = new Set<CameraListener>();
  return {
    move(action: CameraAction, distance = 1) {
      for (const listener of listeners) listener(action, distance);
    },
    subscribe(listener: CameraListener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}

export type CameraNavigation = ReturnType<typeof createCameraNavigation>;

const HOLD_DELAY_MS = 140;
const STEP_DURATION_MS = 130;

export function bindCameraKeyboard(
  host: Window,
  move: CameraListener,
  runAction: (action: "reset" | "top" | "play") => void,
  getPreferences: () => Preferences,
  allowPlayback = true,
  activeDialog?: () => HTMLDialogElement | null,
) {
  const held = new Map<string, { action: CameraAction; since: number }>();
  let frame: number | null = null;
  let previousFrame = 0;

  function tick(now: number) {
    const elapsed = Math.min(now - previousFrame, 50);
    previousFrame = now;
    const repeatedActions = new Set<CameraAction>();
    for (const { action, since } of held.values()) {
      if (now - since >= HOLD_DELAY_MS) repeatedActions.add(action);
    }
    for (const action of repeatedActions) move(action, elapsed / STEP_DURATION_MS);
    frame = held.size ? host.requestAnimationFrame(tick) : null;
  }

  function keydown(event: KeyboardEvent) {
    if (event.defaultPrevented) return;
    const action = resolveShortcut(event.code, getPreferences());
    if (!action || (action === "play" && !allowPlayback) || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof Element) {
      if (event.target.closest("input, select, textarea, [contenteditable=true]")) return;
      const dialog = event.target.closest("dialog[open]");
      if (dialog && dialog !== activeDialog?.()) return;
      if (event.code.startsWith("Arrow") && event.target.closest("[role=tablist]")) return;
      if (event.code === "Space" && event.target.closest("button, a[href], summary, [role=button], [role=tab]")) return;
    }
    event.preventDefault();
    if (event.repeat || held.has(event.code)) return;
    if (action === "reset" || action === "top" || action === "play") {
      runAction(action);
      return;
    }
    move(action, 1);
    const now = host.performance.now();
    held.set(event.code, { action, since: now });
    if (frame === null) {
      previousFrame = now;
      frame = host.requestAnimationFrame(tick);
    }
  }

  function clear() {
    held.clear();
    if (frame !== null) host.cancelAnimationFrame(frame);
    frame = null;
  }

  function keyup(event: KeyboardEvent) {
    if (held.delete(event.code) && !held.size) clear();
  }

  // Capture before controls further down the page can handle the arrow keys.
  host.addEventListener("keydown", keydown, true);
  host.addEventListener("keyup", keyup, true);
  host.addEventListener("blur", clear);

  return () => {
    host.removeEventListener("keydown", keydown, true);
    host.removeEventListener("keyup", keyup, true);
    host.removeEventListener("blur", clear);
    clear();
  };
}
