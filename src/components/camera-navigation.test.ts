import { afterEach, expect, it, vi } from "vitest";
import { DEFAULT_PREFERENCES } from "../lib/preferences";
import { bindCameraKeyboard, createCameraNavigation } from "./camera-navigation";

afterEach(() => vi.unstubAllGlobals());

function keyboardHarness(preferences = DEFAULT_PREFERENCES) {
  const view = new EventTarget();
  let time = 0;
  let nextId = 0;
  const frames = new Map<number, FrameRequestCallback>();

  const host = Object.assign(view, {
    performance: { now: () => time },
    requestAnimationFrame(callback: FrameRequestCallback) {
      frames.set(++nextId, callback);
      return nextId;
    },
    cancelAnimationFrame(id: number) { frames.delete(id); },
  });

  function advance(ms: number) {
    time += ms;
    const pending = [...frames.values()];
    frames.clear();
    for (const callback of pending) callback(time);
  }

  class Field {
    closest(selector: string) { return selector.startsWith("input, select") ? this : null; }
  }
  vi.stubGlobal("Element", Field);
  function press(type: "keydown" | "keyup", code: string, key: string, field?: boolean) {
    const event = Object.assign(new Event(type, { cancelable: true }), { code, key });
    if (field) Object.defineProperty(event, "target", { value: new Field() });
    view.dispatchEvent(event);
    return event.defaultPrevented;
  }

  const navigation = createCameraNavigation();
  const grand = vi.fn();
  const upright = vi.fn();
  const preset = vi.fn();
  navigation.subscribe(grand);
  navigation.subscribe(upright);
  const unbind = bindCameraKeyboard(host as unknown as Window, navigation.move, preset, () => preferences);
  return { press, advance, grand, upright, preset, unbind };
}

it("transmet la position physique AZERTY aux deux vues et poursuit le mouvement jusqu’au relâchement", () => {
  const { press, advance, grand, upright, unbind } = keyboardHarness();
  expect(press("keydown", "KeyW", "z")).toBe(true);
  expect(grand).toHaveBeenLastCalledWith("pan-up", 1);
  expect(upright).toHaveBeenLastCalledWith("pan-up", 1);
  advance(160);
  expect(grand.mock.calls).toHaveLength(2);
  expect(upright.mock.calls).toEqual(grand.mock.calls);
  press("keyup", "KeyW", "z");
  advance(200);
  expect(grand.mock.calls).toHaveLength(2);
  unbind();
});

it("réserve les flèches à la caméra hors des champs et utilise la touche physique pour la rotation", () => {
  const { press, grand, preset, unbind } = keyboardHarness();
  expect(press("keydown", "ArrowRight", "ArrowRight", true)).toBe(false);
  expect(grand).not.toHaveBeenCalled();
  expect(press("keydown", "ArrowRight", "ArrowRight")).toBe(true);
  expect(grand).toHaveBeenLastCalledWith("right", 1);
  press("keydown", "KeyQ", "a");
  expect(grand).toHaveBeenLastCalledWith("left", 1);
  press("keydown", "KeyT", "t");
  expect(preset).toHaveBeenCalledWith("top");
  unbind();
});

it("applique le mode translation, les touches personnalisées, le zoom et la lecture", () => {
  const { press, grand, preset, unbind } = keyboardHarness({
    ...DEFAULT_PREFERENCES, arrowMode: "pan", bindings: { play: "KeyF" },
  });
  press("keydown", "ArrowUp", "ArrowUp");
  expect(grand).toHaveBeenLastCalledWith("pan-up", 1);
  press("keydown", "NumpadAdd", "+");
  expect(grand).toHaveBeenLastCalledWith("zoom-in", 1);
  expect(press("keydown", "Space", " ")).toBe(false);
  press("keydown", "KeyF", "f");
  expect(preset).toHaveBeenCalledWith("play");
  unbind();
});
