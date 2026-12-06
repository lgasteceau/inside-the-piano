import { CAMERA_ORBIT, CAMERA_PAN, type CameraAction } from "../../lib/preferences";
import type { CameraPreset } from "../../types/piano";
import type { Vector } from "./anatomy";

export interface AnatomyView {
  preset: CameraPreset;
  theta: number;
  phi: number;
  zoom: number;
  pan: Vector;
}

export const MIN_PHI = 0.06;
export const MAX_PHI = Math.PI * 0.55;

export const PRESET_ANGLES = {
  "three-quarter": { theta: 0.57, phi: 1.04 },
  profile: { theta: Math.PI / 2, phi: Math.PI / 2 },
  top: { theta: 0, phi: MIN_PHI },
} as const satisfies Record<CameraPreset, { theta: number; phi: number }>;

function presetView(preset: CameraPreset): AnatomyView {
  return { preset, ...PRESET_ANGLES[preset], zoom: 1, pan: [0, 0, 0] };
}

function alignedPreset(view: AnatomyView) {
  const { theta, phi } = PRESET_ANGLES[view.preset];
  return Math.abs(Math.sin((view.theta - theta) / 2)) < 0.0001 && Math.abs(view.phi - phi) < 0.0001
    ? view.preset : null;
}

export function createAnatomyCamera() {
  let view = presetView("three-quarter");
  const listeners = new Set<(next: AnatomyView) => void>();

  function publish(next: AnatomyView) {
    view = next;
    for (const listener of listeners) listener(next);
  }

  return {
    getView: () => view,
    getPreset: () => alignedPreset(view),
    publish,
    subscribe(listener: (next: AnatomyView) => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    move(action: CameraAction, distance = 1) {
      if (action === "reset") {
        publish(presetView("three-quarter"));
      } else if (action === "zoom-in" || action === "zoom-out") {
        const zoom = view.zoom * 1.2 ** (action === "zoom-in" ? distance : -distance);
        publish({ ...view, zoom: Math.min(2.4, Math.max(0.65, zoom)) });
      } else if (action === "left" || action === "right" || action === "up" || action === "down") {
        const [theta, phi] = CAMERA_ORBIT[action];
        publish({
          ...view, theta: view.theta + theta * 0.22 * distance,
          phi: Math.max(MIN_PHI, Math.min(MAX_PHI, view.phi + phi * 0.16 * distance)),
        });
      } else {
        const [x, y] = CAMERA_PAN[action];
        const [px, py, pz] = view.pan;
        const step = 0.085 * distance / view.zoom;
        publish({
          ...view, pan: [px + Math.cos(view.theta) * x * step, py + y * step, pz - Math.sin(view.theta) * x * step],
        });
      }
    },
    choosePreset(preset: CameraPreset) {
      publish(presetView(preset));
    },
    toggleTop() {
      publish(presetView(alignedPreset(view) === "top" ? "three-quarter" : "top"));
    },
  };
}

export type AnatomyCamera = ReturnType<typeof createAnatomyCamera>;
