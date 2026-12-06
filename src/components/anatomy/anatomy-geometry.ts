import { noteHasDamper, type InstrumentType } from "../../types/piano";
import { DIMENSIONS, type AnatomyPart, type Presentation, type Vector } from "./anatomy";

export const PALETTE = {
  ebony: "#342623", walnut: "#76503b", spruce: "#d6ac6c", maple: "#ad784b",
  white: "#f5ebd6", black: "#282324", felt: "#983e37", brass: "#bf934d",
  copper: "#ab613a", steel: "#687581",
} as const;
export type Finish = keyof typeof PALETTE;
type PlanePoint = [number, number];
type Solid = { finish: Finish };
export type Box = Solid & { kind: "box"; center: Vector; size: Vector };
export type Rod = Solid & { kind: "rod"; start: Vector; end: Vector; radius: number };
export type Plate = Solid & {
  kind: "plate"; points: PlanePoint[]; holes: PlanePoint[][]; level: number; depth: number; plane: "xz" | "xy";
  hinge?: number;
};
export type Piece = Box | Rod | Plate;
export type Geometry = Partial<Record<AnatomyPart, Piece[]>>;

function box(finish: Finish, center: Vector, size: Vector): Box {
  return { kind: "box", finish, center, size };
}

function rod(finish: Finish, start: Vector, end: Vector, radius: number): Rod {
  return { kind: "rod", finish, start, end, radius };
}

function plate(finish: Finish, points: PlanePoint[], level: number, depth: number,
  plane: Plate["plane"], holes: PlanePoint[][] = []): Plate {
  return { kind: "plate", finish, points, holes, level, depth, plane };
}

function inset(points: PlanePoint[], scale: number, center: PlanePoint = [0, 0]): PlanePoint[] {
  return points.map(([x, y]) => [center[0] + (x - center[0]) * scale, center[1] + (y - center[1]) * scale]);
}

function curvedOutline() {
  const points: PlanePoint[] = [[-0.73, 0.435], [-0.73, -0.37], [-0.70, -0.52]];
  const start = points[points.length - 1];
  const control: PlanePoint[] = [[-0.42, -0.94], [0.35, -0.78], [0.41, -0.30]];
  for (let i = 1; i <= 20; i++) {
    const t = i / 20;
    const u = 1 - t;
    points.push([
      u ** 3 * start[0] + 3 * u ** 2 * t * control[0][0] + 3 * u * t ** 2 * control[1][0] + t ** 3 * control[2][0],
      Math.max(-0.755, u ** 3 * start[1] + 3 * u ** 2 * t * control[0][1] + 3 * u * t ** 2 * control[1][1] + t ** 3 * control[2][1]),
    ]);
  }
  for (let i = 1; i <= 10; i++) {
    const t = i / 10;
    points.push([0.41 + 0.32 * (t * t * (3 - 2 * t)), -0.30 + 0.61 * t]);
  }
  points.push([0.73, 0.435]);
  const tail = Math.min(...points.map(([, z]) => z));
  return points.map(([x, z]) => [x, 0.435 + (z - 0.435) * (1.19 / (0.435 - tail))] as PlanePoint);
}

export const GRAND_OUTLINE = curvedOutline();

export function lidAngle(presentation: Presentation) {
  return presentation === "whole" ? 0 : presentation === "open" ? 0.68 : 0.60;
}

export function coverPosition(part: AnatomyPart, instrument: InstrumentType, presentation: Presentation): Vector {
  if (part === "cover" && instrument === "grand" && presentation === "exploded") return [-0.05, 0.84, -0.51];
  if (instrument === "upright" && presentation === "exploded") {
    if (part === "cover") return [-0.07, 0.19, 1.04];
    if (part === "lowerPanel") return [-0.09, -0.04, 1.01];
  }
  return [0, 0, 0];
}

function keyGeometry(instrument: InstrumentType) {
  const width = DIMENSIONS[instrument].width;
  const front = DIMENSIONS[instrument].depth / 2;
  const deck = instrument === "grand" ? 0.75 : 0.725;
  const pitch = (width - 0.168) / 52;
  const keys: Piece[] = [];
  let whiteIndex = 0;
  for (let midi = 21; midi <= 108; midi++) {
    const black = [1, 3, 6, 8, 10].includes(midi % 12);
    const x = (whiteIndex - 26 + (black ? 0 : 0.5)) * pitch;
    keys.push(black
      ? box("black", [x, deck + 0.018, front - 0.132], [pitch * 0.59, 0.027, 0.092])
      : box("white", [x, deck, front - 0.095], [pitch * 0.94, 0.025, 0.172]));
    if (!black) whiteIndex++;
  }
  return keys;
}

function actionGeometry(instrument: InstrumentType): Geometry {
  const grand = instrument === "grand";
  const front = DIMENSIONS[instrument].depth / 2;
  const mechanics: Piece[] = [
    box("maple", [0, grand ? 0.787 : 0.778, front - 0.266], [1.32, 0.027, 0.071]),
    box("walnut", [0, grand ? 0.777 : 0.808, front - 0.324], [1.32, 0.024, 0.032]),
  ];
  const hammers: Piece[] = [];
  const dampers: Piece[] = [];
  for (let midi = 21; midi <= 108; midi++) {
    const x = (midi - 64.5) * 0.0147;
    hammers.push(grand
      ? rod("maple", [x, 0.81, 0.48], [x, 0.842, 0.321], 0.0031)
      : rod("maple", [x, 0.8, 0.115], [x, 0.917, 0.068], 0.0031));
    hammers.push(grand
      ? box("white", [x, 0.846, 0.315], [0.011, 0.025, 0.019])
      : box("white", [x, 0.915, 0.055], [0.011, 0.026, 0.019]));
    if (noteHasDamper(midi)) {
      dampers.push(grand
        ? box("felt", [x, 0.924, 0.235], [0.0105, 0.013, 0.035])
        : box("felt", [x, 0.869, 0.005], [0.0105, 0.026, 0.015]));
    }
  }

  return {
    keyboard: keyGeometry(instrument),
    action: mechanics,
    hammers,
    dampers,
    pedalSupport: grand ? [
      box("ebony", [-0.115, 0.325, 0.43], [0.034, 0.51, 0.054]),
      box("ebony", [0.115, 0.325, 0.43], [0.034, 0.51, 0.054]),
      box("ebony", [0, 0.075, 0.43], [0.28, 0.068, 0.083]),
      box("brass", [0, 0.061, 0.506], [0.035, 0.018, 0.117]),
    ] : [
      box("ebony", [0, 0.094, 0.224], [0.43, 0.096, 0.083]),
      box("brass", [0, 0.065, 0.265], [0.035, 0.018, 0.086]),
    ],
    sustain: [box("brass", [0.075, 0.060, grand ? 0.503 : 0.265], [0.036, 0.018, grand ? 0.117 : 0.086])],
    soft: [box("brass", [-0.075, 0.060, grand ? 0.503 : 0.265], [0.036, 0.018, grand ? 0.117 : 0.086])],
  };
}

function strings(instrument: InstrumentType): Geometry {
  const grand = instrument === "grand";
  const bass: Rod[] = [];
  const middle: Rod[] = [];
  const treble: Rod[] = [];
  // Bass strings cross the steel ranks on an offset plane.
  for (let i = 0; i < 29; i++) {
    const t = i / 28;
    bass.push(grand
      ? rod("copper", [-0.642 + t * 0.342, 0.920, 0.382], [-0.503 + t * 0.49, 0.920, -0.668 + t * 0.175], 0.0026)
      : rod("copper", [-0.666 + t * 0.382, 1.13, 0.028], [-0.15 + t * 0.718, 0.22 + t * 0.12, 0.028], 0.0027));
  }
  for (let i = 0; i < 105; i++) {
    const t = i / 104;
    const rank = i < 57 ? middle : treble;
    const x = -0.28 + t * 0.96;
    rank.push(grand
      ? rod("steel", [x, 0.902, 0.375], [x - 0.24 * (1 - t), 0.902, -0.54 + 0.924 * t - 0.16 * t ** 3], 0.00155)
      : rod("steel", [-0.33 + t * 0.99, 1.116, 0.010], [-0.64 + t * 1.30, 0.21 + 0.49 * t ** 1.55, 0.010], 0.00155));
  }
  return { bass, middle, treble };
}

function bridgeSegment(start: PlanePoint, end: PlanePoint, thickness: number, base: number, face: number,
  plane: Plate["plane"]) {
  const along = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const cross: PlanePoint = [-(end[1] - start[1]) * thickness / along, (end[0] - start[0]) * thickness / along];
  const points: PlanePoint[] = [
    [start[0] + cross[0], start[1] + cross[1]], [end[0] + cross[0], end[1] + cross[1]],
    [end[0] - cross[0], end[1] - cross[1]], [start[0] - cross[0], start[1] - cross[1]],
  ];
  return plate("maple", points, plane === "xz" ? face : base, face - base, plane);
}

function pianoGrand(): Geometry {
  const outline = GRAND_OUTLINE;
  const propEnd: Vector = [
    -0.73 + 1.34 * Math.cos(lidAngle("open")), 0.967 + 1.34 * Math.sin(lidAngle("open")), 0.29,
  ];
  return {
    shell: [
      plate("ebony", outline, 0.961, 0.152, "xz", [inset(outline, 0.953)]),
      plate("walnut", inset(outline, 0.986), 0.798, 0.023, "xz", [inset(outline, 0.919)]),
      box("ebony", [0, 0.712, 0.57], [1.46, 0.052, 0.37]),
      box("ebony", [-0.688, 0.764, 0.57], [0.085, 0.086, 0.37]),
      box("ebony", [0.688, 0.764, 0.57], [0.085, 0.086, 0.37]),
      ...([[-0.58, 0.575], [0.58, 0.575], [-0.34, -0.53]] as const).flatMap(([x, z]) => [
        rod("ebony", [x, 0.035, z], [x * 0.94, z < 0 ? 0.815 : 0.694, z], 0.052),
        box("brass", [x, 0.018, z], [0.079, 0.036, 0.079]),
      ]),
    ],
    cover: [{ ...plate("ebony", outline, 0.99, 0.026, "xz"), hinge: -0.73 }],
    prop: [rod("walnut", [0.622, 0.923, 0.29], propEnd, 0.016)],
    frame: [
      plate("brass", inset(outline, 0.926), 0.91, 0.025, "xz", [inset(outline, 0.81)]),
      box("brass", [0.01, 0.894, 0.355], [1.25, 0.029, 0.101]),
      rod("brass", [-0.62, 0.899, -0.38], [0.54, 0.899, 0.263], 0.018),
      rod("brass", [-0.30, 0.899, -0.64], [-0.18, 0.899, 0.342], 0.014),
    ],
    braces: [
      rod("walnut", [-0.59, 0.791, -0.47], [0.59, 0.791, 0.35], 0.029),
      rod("walnut", [-0.59, 0.791, 0.34], [0.20, 0.791, -0.39], 0.034),
      rod("walnut", [-0.36, 0.791, -0.61], [-0.10, 0.791, 0.36], 0.029),
    ],
    board: [plate("spruce", inset(outline, 0.94), 0.844, 0.026, "xz")],
    bassBridge: [bridgeSegment([-0.50, -0.642], [0.026, -0.455], 0.019, 0.842, 0.920, "xz")],
    trebleBridge: [
      bridgeSegment([-0.52, -0.510], [-0.187, -0.231], 0.016, 0.842, 0.902, "xz"),
      bridgeSegment([-0.187, -0.231], [0.348, 0.057], 0.016, 0.842, 0.902, "xz"),
      bridgeSegment([0.348, 0.057], [0.669, 0.206], 0.016, 0.842, 0.902, "xz"),
    ],
    ...strings("grand"),
    ...actionGeometry("grand"),
  };
}

function pianoUpright(): Geometry {
  const outer: PlanePoint[] = [[-0.69, 0.16], [0.69, 0.16], [0.69, 1.16], [-0.69, 1.16]];
  return {
    shell: [
      box("ebony", [-0.737, 0.609, -0.013], [0.056, 1.135, 0.565]),
      box("ebony", [0.737, 0.609, -0.013], [0.056, 1.135, 0.565]),
      box("ebony", [0, 1.189, -0.015], [1.53, 0.042, 0.589]),
      box("ebony", [0, 0.695, 0.12], [1.53, 0.047, 0.38]),
      box("ebony", [0, 0.037, -0.005], [1.53, 0.074, 0.58]),
      box("walnut", [0, 0.101, 0.072], [1.47, 0.084, 0.341]),
      box("ebony", [-0.688, 0.36, 0.22], [0.093, 0.603, 0.116]),
      box("ebony", [0.688, 0.36, 0.22], [0.093, 0.603, 0.116]),
    ],
    cover: [box("ebony", [0, 0.994, 0.177], [1.409, 0.359, 0.043]),
      box("walnut", [0, 0.927, 0.203], [0.57, 0.018, 0.026])],
    lowerPanel: [box("ebony", [0, 0.397, 0.146], [1.284, 0.523, 0.043])],
    frame: [
      plate("brass", outer, 0.002, 0.032, "xy", [inset(outer, 0.872, [0, 0.66])]),
      rod("brass", [-0.64, 0.27, -0.015], [0.639, 0.57, -0.015], 0.023),
      rod("brass", [-0.14, 0.25, -0.015], [0.43, 1.14, -0.015], 0.018),
    ],
    braces: [-0.55, -0.24, 0.09, 0.42, 0.59].map((x) => box("walnut", [x, 0.653, -0.26], [0.08, 1.008, 0.10])),
    board: [plate("spruce", inset(outer, 0.965, [0, 0.66]), -0.189, 0.028, "xy")],
    bassBridge: [bridgeSegment([-0.17, 0.249], [0.59, 0.371], 0.02, -0.163, 0.028, "xy")],
    trebleBridge: [
      bridgeSegment([-0.642, 0.249], [0.01, 0.412], 0.017, -0.163, 0.010, "xy"),
      bridgeSegment([0.01, 0.412], [0.659, 0.711], 0.017, -0.163, 0.010, "xy"),
    ],
    ...strings("upright"),
    ...actionGeometry("upright"),
  };
}

export const GEOMETRY: Record<InstrumentType, Geometry> = { grand: pianoGrand(), upright: pianoUpright() };
