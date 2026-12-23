import type { Vector3Tuple } from "three";
import type { Pose as Angle } from "../grand/camera";
import { preset } from "../grand-d/camera";
import type { Part } from "./assembly";
import {
  balance,
  checkPoint,
  course,
  key,
  type Pose,
  turn,
  wireX,
  x,
} from "./motion";

export const views = {
  action: {
    name: "Mécanique",
    target: [-0.039, 0.793, 0.456],
    az: 1.215,
    el: 0.187,
    width: 0.626,
    height: 0.338,
  },
  ghost: {
    name: "Fantôme",
    target: [-0.039, 0.806, 0.464],
    az: 1.027,
    el: 0.364,
    width: 0.77,
    height: 0.431,
  },
  ensemble: preset("ensemble", true),
  clavier: preset("clavier", true),
  cordes: preset("cordes", true),
  escape: {
    name: "Échappement",
    target: [x / 1000, 0.777, 0.413],
    az: 1.35,
    el: 0.087,
    width: 0.169,
    height: 0.104,
  },
  strike: {
    name: "Frappe",
    target: [x / 1000, 0.853, 0.339],
    az: 1.01,
    el: 0.146,
    width: 0.224,
    height: 0.175,
  },
  check: {
    name: "Attrape",
    target: [x / 1000, 0.803, 0.313],
    az: -1.273,
    el: 0.126,
    width: 0.132,
    height: 0.117,
  },
  mute: {
    name: "Étouffoir",
    target: [-0.049, 0.833, 0.276],
    az: -1.493,
    el: 0.117,
    width: 0.252,
    height: 0.228,
  },
  balance: {
    name: "Balancier",
    target: [-0.049, 0.731, 0.501],
    az: 1.17,
    el: 0.245,
    width: 0.249,
    height: 0.142,
  },
  front: {
    name: "Nez de touche",
    target: [-0.059, 0.736, 0.7],
    az: 0.833,
    el: 0.212,
    width: 0.218,
    height: 0.128,
  },
  vibration: {
    name: "Vibration",
    target: [course.at(0) * 0.001, 0.888, 0],
    az: 1.291,
    el: 0.556,
    width: 0.132,
    height: 0.075,
  },
  lane: {
    name: "Rang de cordes",
    target: [-0.047, 0.883, 0.321],
    az: 2.464,
    el: 0.684,
    width: 0.288,
    height: 0.202,
  },
  profile: {
    name: "Profil",
    target: [-0.038, 0.795, 0.455],
    az: Math.PI / 2,
    el: 0,
    width: 0.62,
    height: 0.318,
  },
  top: {
    name: "Dessus",
    target: [-0.04, 0.8, 0.447],
    az: 0,
    el: 1.568,
    width: 0.641,
    height: 0.307,
  },
  length: {
    name: "Jusqu’au chevalet",
    target: [-0.149, 0.802, 0.201],
    az: 1.195,
    el: 0.537,
    width: 1.29,
    height: 0.664,
  },
} as const satisfies Record<string, Angle>;
export type View = keyof typeof views;
export const full = (view: View) =>
  ["ensemble", "clavier", "cordes", "front", "lane"].includes(view);
export const nameOf: Record<Part, string> = {
  key: "Touche",
  lever: "Chevalet de mécanique",
  jack: "Bâton",
  fork: "Levier de répétition",
  hammer: "Marteau",
  damper: "Étouffoir",
  strings: "Cordes",
  lift: "Levier d’étouffoir",
  stand: "Socle de démonstration",
  rails: "Supports",
  frame: "Châssis",
};
export const focus: Record<Part, View> = {
  key: "balance",
  lever: "escape",
  jack: "escape",
  fork: "escape",
  hammer: "strike",
  damper: "mute",
  strings: "lane",
  lift: "mute",
  stand: "action",
  rails: "action",
  frame: "action",
};
type Label = [Part, string, number, number]; // label’s offset, in fractions of the smaller dimension
export const tags: Partial<Record<View, Label[]>> = {
  action: [
    ["key", "Touche", -0.07, -0.19],
    ["lever", "Chevalet", 0.03, 0.185],
    ["jack", "Bâton", -0.095, 0.224],
    ["hammer", "Marteau", -0.083, -0.14],
    ["damper", "Étouffoir", 0.093, -0.126],
  ],
  ghost: [
    ["key", "Do4", -0.071, 0.145],
    ["lever", "Chevalet", 0.082, 0.175],
    ["hammer", "Marteau", -0.136, -0.144],
    ["damper", "Étouffoir", 0.15, -0.139],
  ],
  profile: [
    ["key", "Touche", -0.08, -0.159],
    ["lever", "Chevalet", 0.083, 0.165],
    ["jack", "Bâton", -0.052, 0.228],
    ["hammer", "Marteau", -0.083, -0.176],
    ["damper", "Étouffoir", 0.093, -0.148],
  ],
  escape: [
    ["jack", "Bâton", -0.131, 0.092],
    ["hammer", "Rouleau", 0.057, -0.122],
    ["fork", "Levier de répétition", 0.138, -0.204],
    ["lever", "Chevalet", 0.099, 0.14],
  ],
  strike: [
    ["strings", "Cordes", -0.144, -0.149],
    ["damper", "Étouffoir", 0.164, -0.084],
    ["hammer", "Marteau", -0.129, 0.141],
  ],
  check: [
    ["key", "Attrape", -0.218, 0.11],
    ["hammer", "Queue du marteau", 0.192, -0.155],
  ],
  mute: [
    ["lift", "Levier", -0.09, 0.14],
    ["damper", "Étouffoir", 0.101, -0.12],
  ],
  balance: [
    ["key", "Balancier", -0.05, -0.21],
    ["lever", "Pilote", -0.055, 0.218],
  ],
  length: [
    ["hammer", "Marteau", -0.068, -0.152],
    ["strings", "Cordes", 0.078, -0.15],
    ["key", "Touche", 0.027, 0.149],
  ],
  clavier: [["key", "Do4", 0.0, 0.151]],
  ensemble: [["key", "Do4", -0.058, 0.151]],
  front: [["key", "Do4", 0.067, 0.169]],
  vibration: [["strings", "Do4 · 3 cordes", -0.236, -0.188]],
  cordes: [["strings", "Do4 · 3 cordes", -0.083, -0.151]],
  lane: [["damper", "Étouffoir", 0.102, -0.163]],
  top: [
    ["key", "Do4", -0.036, 0.175],
    ["damper", "Étouffoir", 0.104, -0.158],
  ],
};
export function pin(view: View, part: Part, p: Pose): Vector3Tuple {
  let xx = x;
  let point: [number, number];
  switch (part) {
    case "key":
      xx = key.x;
      point = turn([713, 742], balance, p.key);
      if (["profile", "action", "length"].includes(view))
        point = turn([641, 741], balance, p.key);
      if (view === "balance") {
        xx = -44.34;
        point = [502, 744];
      }
      if (view === "check") {
        xx = x;
        point = turn(
          [checkPoint[0] - 7.8, checkPoint[1] - 2.9],
          balance,
          p.key,
        );
      }
      break;
    case "lever":
      point = turn([398, 755], [350, 758], p.wippen);
      if (view === "balance") point = turn([401, 741], balance, p.key);
      break;
    case "jack":
      point = turn([p.jack[0] + 2, p.jack[1] + 18], p.jack, p.fly);
      break;
    case "fork":
      point = turn(
        [p.repetition[0] + 22, p.repetition[1]],
        p.repetition,
        p.forkAngle,
      );
      break;
    case "hammer":
      point = turn([312, 869], [448, 802], p.hammer);
      if (view === "escape") point = p.roller;
      if (view === "check") point = p.checking;
      break;
    case "damper":
      xx = course.at(281);
      point = [281, 905 + p.lifter];
      break;
    case "lift":
      xx = wireX;
      point = turn([246, 744], [205, 742], p.under);
      break;
    default: {
      const z =
        view === "vibration"
          ? 16
          : view === "strike"
            ? 332
            : view === "cordes" || view === "length"
              ? 63
              : 308;
      xx = course.at(z);
      point = [z, 888];
    }
  }
  return [xx / 1000, point[1] / 1000, point[0] / 1000];
}
