import { Vector3 } from "three";
import {
  type View as Common,
  preset as common,
  views as controls,
  interior as isInterior,
  type Pose,
} from "../grand/camera";

// A calibrated view has a common origin, measured image centre and focal
// length in pixels. No film rescaling, object transform or keystone correction.
type Exposure = {
  name: string;
  open: boolean;
  fit: [
    azimuth: number,
    elevation: number,
    distance: number,
    focal: number,
    x: number,
    y: number,
    roll: number,
  ];
  origin?: [number, number, number];
};
export const plates: Record<
  `gb${300 | 302 | 304 | 305 | 306 | 307 | 308}`,
  Exposure
> = {
  gb300: {
    name: "Trois quarts",
    open: true,
    fit: [
      36.99455, 15.05923, 2474.85681, 780.9832, 498.3608, 356.50926, -0.84235,
    ],
  },
  gb302: {
    name: "Clavier",
    open: true,
    origin: [0, 0.78, 0.628],
    fit: [35.148, 18.9859, 454.2266, 820.8936, 495.4382, 418.664, -1.8182],
  },
  gb304: {
    name: "Cadre intérieur",
    open: true,
    origin: [0, 0.89, 0.09],
    fit: [-0.254, 65.5754, 644.8782, 628.1376, 486.3822, 354.4649, -0.6449],
  },
  gb305: {
    name: "Pédalier",
    open: true,
    origin: [0, 0.085, 0.47],
    fit: [-19.4139, 30.5844, 532.5788, 1042.0412, 523.0511, 358.073, -2.7115],
  },
  gb306: {
    name: "Côté grave",
    open: false,
    fit: [
      -39.51187, 8.83227, 2349.08756, 803.07394, 574.7391, 289.01421, -1.34793,
    ],
  },
  gb307: {
    name: "Couvercle",
    open: false,
    fit: [
      -84.36845, 37.25939, 1883.59288, 825.00361, 537.16417, 168.21748,
      -2.25164,
    ],
  },
  gb308: {
    name: "Côté aigu",
    open: false,
    fit: [
      93.64396, 8.71534, 2717.88306, 797.52285, 560.79486, 296.45392, -1.04488,
    ],
  },
};
export type Plate = keyof typeof plates;
export const magnified = {
  fonte: {
    name: "Fonte",
    target: [0.168, 0.876, -0.352],
    az: -0.724,
    el: 1.065,
    width: 0.378,
    height: 0.287,
  },
  attaches: {
    name: "Attaches",
    target: [-0.164, 0.903, -0.5],
    az: 2.75,
    el: 0.89,
    width: 0.128,
    height: 0.088,
  },
  spires: {
    name: "Bobinage",
    target: [-0.167, 0.908, -0.431],
    az: -0.603,
    el: 0.715,
    width: 0.073,
    height: 0.044,
  },
  feutre: {
    name: "Étouffoirs",
    target: [-0.122, 0.909, 0.279],
    az: 2.69,
    el: 0.425,
    width: 0.182,
    height: 0.099,
  },
  touches: {
    name: "Biseaux",
    target: [0.034, 0.747, 0.67],
    az: 0.81,
    el: 0.352,
    width: 0.159,
    height: 0.084,
  },
  table: {
    name: "Table",
    target: [0.051, 0.845, 0.014],
    az: 0.27,
    el: 1.074,
    width: 0.566,
    height: 0.33,
  },
  roulette: {
    name: "Patin et roue",
    target: [0.618, 0.081, 0.485],
    az: 0.932,
    el: 0.268,
    width: 0.315,
    height: 0.209,
  },
  nervure: {
    name: "Nervure",
    target: [-0.232, 0.926, 0.194],
    az: -0.8,
    el: 0.881,
    width: 0.218,
    height: 0.128,
  },
  socle: {
    name: "Console",
    target: [0.638, 0.322, 0.438],
    az: 0.815,
    el: 0.07,
    width: 0.537,
    height: 0.721,
  },
} satisfies Record<string, Pose>;
export const views = { ...controls, ...magnified, ...plates };
type Macro = keyof typeof magnified;
export type View = Common | Plate | Macro;
export const isMacro = (view: View): view is Macro =>
  Object.hasOwn(magnified, view);
export const isPlate = (view: View): view is Plate =>
  Object.hasOwn(plates, view);
export const interior = (view: View) =>
  !isPlate(view) &&
  (isMacro(view)
    ? !["socle", "touches", "roulette"].includes(view)
    : isInterior(view));
const rad = Math.PI / 180;
export function preset(
  view: View,
  open: boolean,
): Pose & { range?: number; roll?: number } {
  if (isMacro(view)) return magnified[view];
  if (!isPlate(view)) return common(view, open);
  const plate = plates[view];
  const [a, e, r, f, x, y, roll] = plate.fit;
  const az = a * rad,
    el = e * rad,
    range = r * 0.001;
  const eye = new Vector3().setFromSphericalCoords(1, Math.PI * 0.5 - el, az);
  const right = new Vector3(Math.cos(az), 0, -Math.sin(az));
  const up = eye.cross(right);
  const target = new Vector3(...(plate.origin ?? ([0, 0.84, 0] as const)))
    .addScaledVector(right, ((500 - x) * range) / f)
    .addScaledVector(up, ((y - 375) * range) / f);
  return {
    name: plate.name,
    target: target.toArray(),
    az,
    el,
    width: (1000 * range) / f,
    height: (750 * range) / f,
    range,
    roll: roll * rad,
  };
}
