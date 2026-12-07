import { noteHasDamper, stringCount, type InstrumentType } from "../../types/piano";
import { DIMENSIONS, openingProgress, separationProgress, type AnatomyPart, type Register, type Vector } from "./anatomy";

export const PALETTE = {
  ebony: "#3a2b27", walnut: "#76503b", spruce: "#d6ac6c", maple: "#ad784b",
  white: "#f5ebd6", black: "#282324", felt: "#9b3d42", hammerFelt: "#f3e8d8",
  brass: "#b89446", pedalBrass: "#cfaa59", cast: "#c1934b", spruceRib: "#e8c68a",
  copper: "#b86b35", steel: "#85919c", wire: "#a7afb8",
} as const;
export type Finish = keyof typeof PALETTE;
type PlanePoint = [number, number];
type Solid = { finish: Finish; joint?: Joint };
export type Box = Solid & { kind: "box"; center: Vector; size: Vector; rounded?: true };
export type Rod = Solid & { kind: "rod" | "turned"; start: Vector; end: Vector; radius: number };
export type Plate = Solid & {
  kind: "plate"; points: PlanePoint[]; holes: PlanePoint[][]; level: number; depth: number; plane: "xz" | "xy" | "yz";
};
export type Piece = Box | Rod | Plate;
export type Geometry = Partial<Record<AnatomyPart, Piece[]>>;

interface Joint {
  axis: "x" | "z";
  pivot: Vector;
  angles: [closed: number, open: number, exploded: number];
}

const GRAND_LID: Joint = { axis: "z", pivot: [-0.73, 0.977, 0], angles: [0, 0.68, 0.24] };
const GRAND_RACK: Joint = { axis: "x", pivot: [0, 0.945, 0.37], angles: [-1.5, -0.22, -0.22] };
const FALLBOARD: Joint = { axis: "x", pivot: [0, 0.785, 0.556], angles: [-1.10, -1.48, -1.48] };
const GRAND_PROP: Joint = { axis: "x", pivot: [0.622, 0.923, 0.29], angles: [-Math.PI / 2, 0, -Math.PI / 2] };
const UPRIGHT_LID: Joint = { axis: "x", pivot: [0, 1.174, -0.291], angles: [0, -0.90, -0.20] };
const LOWEST_NOTE = 21;
const HIGHEST_NOTE = 108;
const FIRST_STEEL_NOTE = 47;
const FIRST_TREBLE_NOTE = 81;
const BOARD_FACE = { grand: 0.844, upright: -0.161 };

export function jointAngle({ angles: [closed, open, exploded] }: Joint, amount: number) {
  return closed + (open - closed) * openingProgress(amount) + (exploded - open) * separationProgress(amount);
}

export function piecePoint(piece: Piece, [x, y, z]: Vector, amount: number): Vector {
  const { joint } = piece;
  if (!joint) return [x, y, z];
  const [a, b, c] = joint.pivot;
  const angle = jointAngle(joint, amount);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return joint.axis === "x"
    ? [x, b + (y - b) * cos - (z - c) * sin, c + (y - b) * sin + (z - c) * cos]
    : [a + (x - a) * cos - (y - b) * sin, b + (x - a) * sin + (y - b) * cos, z];
}

export function platePoint({ plane, level }: Plate, [x, y]: PlanePoint, step = 0): Vector {
  if (plane === "xz") return [x, level - step, y];
  if (plane === "yz") return [level - step, y, x];
  return [x, y, level + step];
}

function box(finish: Finish, center: Vector, size: Vector): Box {
  return { kind: "box", finish, center, size };
}

function roundedBox(finish: Finish, center: Vector, size: Vector): Box {
  return { ...box(finish, center, size), rounded: true };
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

export function cabinetOffset(part: AnatomyPart, instrument: InstrumentType, amount: number): Vector {
  const open = openingProgress(amount);
  const apart = separationProgress(amount);
  if (instrument === "grand" && part === "cover") return [-1.49 * apart, 1.01 * apart, -0.85 * apart];
  if (instrument === "upright") {
    // Pull the front panels free of the side posts before sliding them aside.
    const release = Math.min(1, open / 0.33);
    const slide = Math.max(0, (open - 0.33) / 0.67);
    if (part === "cover") {
      // The upper panel rises over the closed cabinet before moving behind it in the exploded layout.
      const lift = Math.min(1, apart / 0.58);
      const retreat = Math.max(0, (apart - 0.58) / 0.42);
      return [-slide * 0.92 + retreat * 0.43, lift * 0.71, release * 0.17 - retreat * 0.73];
    }
    if (part === "lowerPanel") return [-slide * 0.92 - apart * 0.26, apart * 0.01, release * 0.17 + apart * 0.51];
    if (part === "topLid") return [-apart * 0.96, apart * 1.13, -apart * 0.71];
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
  for (let midi = LOWEST_NOTE; midi <= HIGHEST_NOTE; midi++) {
    const black = [1, 3, 6, 8, 10].includes(midi % 12);
    const x = (whiteIndex - 26 + (black ? 0 : 0.5)) * pitch;
    keys.push(black
      ? roundedBox("black", [x, deck + 0.018, front - 0.132], [pitch * 0.59, 0.027, 0.092])
      : roundedBox("white", [x, deck, front - 0.095], [pitch * 0.94, 0.025, 0.172]));
    if (!black) whiteIndex++;
  }
  return keys;
}

interface StringCourse {
  midi: number;
  strike: Vector;
  damper: Vector;
  wires: Rod[];
}

function actionGeometry(instrument: InstrumentType, courses: StringCourse[]): Geometry {
  const grand = instrument === "grand";
  const front = DIMENSIONS[instrument].depth / 2;
  const deck = grand ? 0.75 : 0.725;
  const mechanics: Piece[] = [
    box("maple", [0, grand ? 0.787 : 0.778, front - 0.266], [1.32, 0.027, 0.071]),
    box("walnut", [0, grand ? 0.777 : 0.808, front - 0.324], [1.32, 0.024, 0.032]),
    box("felt", [0, deck + 0.013, front - 0.186], [DIMENSIONS[instrument].width - 0.168, 0.006, 0.015]),
  ];
  const hammers: Piece[] = [];
  const dampers: Piece[] = [];
  for (const { midi, strike: [x, y, z], damper: [damperX, damperY, damperZ], wires } of courses) {
    const bassWeight = (HIGHEST_NOTE - midi) / (HIGHEST_NOTE - LOWEST_NOTE);
    const width = 0.0105 + 0.0031 * bassWeight;
    const height = 0.016 + 0.019 * bassWeight;
    const depth = 0.013 + 0.013 * bassWeight;
    const head: Vector = grand ? [x, y - 0.062, z] : [x, y, z + 0.042];
    hammers.push(grand
      ? rod("maple", [x, 0.81, 0.48], head, 0.0024 + 0.0014 * bassWeight)
      : rod("maple", [x, 0.8, 0.115], head, 0.0024 + 0.0014 * bassWeight));
    hammers.push(roundedBox("hammerFelt", head, [width, height, depth]));
    if (noteHasDamper(midi)) {
      const padWidth = 0.006 + (wires.length - 1) * 0.0035;
      const surface = wires[0].radius;
      if (grand) {
        dampers.push(box("felt", [damperX, damperY + surface + 0.007, damperZ], [padWidth, 0.014, 0.036]));
        dampers.push(box("walnut", [damperX, damperY + surface + 0.019, damperZ], [padWidth + 0.001, 0.01, 0.040]));
        dampers.push(rod("steel", [damperX, damperY + 0.017, damperZ], [x, 0.863, damperZ], 0.0016));
      } else {
        dampers.push(box("felt", [damperX, damperY, damperZ + surface + 0.006], [padWidth, 0.026, 0.012]));
        dampers.push(box("walnut", [damperX, damperY, damperZ + surface + 0.017], [padWidth + 0.001, 0.027, 0.010]));
        dampers.push(rod("steel", [damperX, damperY, damperZ + 0.017], [x, 0.807, 0.095], 0.0016));
      }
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
      roundedBox("pedalBrass", [0, 0.061, 0.506], [0.035, 0.018, 0.117]),
    ] : [
      box("ebony", [0, 0.094, 0.224], [0.43, 0.096, 0.083]),
      roundedBox("pedalBrass", [0, 0.065, 0.265], [0.035, 0.018, 0.086]),
    ],
    sustain: [roundedBox("pedalBrass", [0.075, 0.060, grand ? 0.503 : 0.265], [0.036, 0.018, grand ? 0.117 : 0.086])],
    soft: [roundedBox("pedalBrass", [-0.075, 0.060, grand ? 0.503 : 0.265], [0.036, 0.018, grand ? 0.117 : 0.086])],
  };
}

function stringBed(instrument: InstrumentType) {
  const grand = instrument === "grand";
  const plane = grand ? "xz" : "xy";
  const point = (x: number, along: number, level: number): Vector => grand ? [x, level, along] : [x, along, level];
  const bass = {
    level: grand ? 0.920 : 0.028,
    radius: 0.00245,
    center: (t: number): PlanePoint => grand
      ? [-0.51 + 0.465 * t, -0.61 + 0.148 * t + 0.032 * t * (1 - t)]
      : [-0.162 + 0.728 * t, 0.246 + 0.123 * t - 0.044 * t * (1 - t)],
  };
  const steel = {
    level: grand ? 0.902 : 0.010,
    radius: 0.00145,
    center: (t: number): PlanePoint => grand
      ? [-0.54 + 1.175 * t, -0.526 + 0.913 * t - 0.155 * t ** 3]
      : [-0.631 + 1.260 * t, 0.245 + 0.451 * t * Math.sqrt(Math.max(0, t))],
  };
  const ranks: Record<Register, Rod[]> = { bass: [], middle: [], treble: [] };
  const pins: Rod[] = [];
  const courses: StringCourse[] = [];
  const strikeLine = grand ? 0.321 : 0.915;
  for (let midi = LOWEST_NOTE; midi <= HIGHEST_NOTE; midi++) {
    const register = midi < FIRST_STEEL_NOTE ? "bass" : midi < FIRST_TREBLE_NOTE ? "middle" : "treble";
    const isBass = register === "bass";
    const { level, radius, center } = isBass ? bass : steel;
    const t = isBass
      ? (midi - LOWEST_NOTE) / (FIRST_STEEL_NOTE - 1 - LOWEST_NOTE)
      : (midi - FIRST_STEEL_NOTE) / (HIGHEST_NOTE - FIRST_STEEL_NOTE);
    const [bridgeX, bridgeAlong] = center(t);
    const x = (midi - (LOWEST_NOTE + HIGHEST_NOTE) / 2) * 0.0147;
    const slope = (bridgeX - x) / (bridgeAlong - strikeLine);
    const xAt = (along: number) => x + slope * (along - strikeLine);
    const count = stringCount(midi);
    const wires = Array.from({ length: count }, (_, voice) => {
      const offset = (voice - (count - 1) / 2) * 0.0035;
      const near = grand ? 0.382 + voice * 0.013 : 1.143 - voice * 0.014;
      const far = bridgeAlong - 0.025;
      const tuningX = xAt(near) + offset;
      pins.push(rod("steel", point(tuningX, near, grand ? 0.885 : -0.024),
        point(tuningX, near, level + 0.033), 0.0021));
      return rod(isBass ? "copper" : "wire", point(tuningX, near, level), point(xAt(far) + offset, far, level), radius);
    });
    ranks[register].push(...wires);
    const damperLine = grand ? 0.266 : 0.962;
    courses.push({ midi, strike: point(x, strikeLine, level),
      damper: point(xAt(damperLine), damperLine, level), wires });
  }
  const bridge = ({ center, level, radius }: typeof bass, halfWidth: number) => {
    const face = level - radius;
    // Sample one continuous ribbon, extending past the first and last string courses.
    const edges = Array.from({ length: 25 }, (_, i): [PlanePoint, PlanePoint] => {
      const t = -0.018 + 1.036 * i / 24;
      const [x, y] = center(t);
      const [nextX, nextY] = center(t + 0.001);
      const length = Math.hypot(nextX - x, nextY - y);
      const dx = -(nextY - y) * halfWidth / length;
      const dy = (nextX - x) * halfWidth / length;
      return [[x + dx, y + dy], [x - dx, y - dy]];
    });
    return plate("maple", [...edges.map(([left]) => left), ...edges.map(([, right]) => right).reverse()],
      grand ? face : BOARD_FACE.upright, face - BOARD_FACE[instrument], plane);
  };
  return { ...ranks, pins, courses, bassBridge: [bridge(bass, 0.017)], trebleBridge: [bridge(steel, 0.016)] };
}

function bridgeSegment(start: PlanePoint, end: PlanePoint, thickness: number, base: number, face: number,
  plane: Plate["plane"], finish: Finish = "maple") {
  const along = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const cross: PlanePoint = [-(end[1] - start[1]) * thickness / along, (end[0] - start[0]) * thickness / along];
  const points: PlanePoint[] = [
    [start[0] + cross[0], start[1] + cross[1]], [end[0] + cross[0], end[1] + cross[1]],
    [end[0] - cross[0], end[1] - cross[1]], [start[0] - cross[0], start[1] - cross[1]],
  ];
  return plate(finish, points, plane === "xz" ? face : base, face - base, plane);
}

function caster(x: number, z: number) {
  return [
    rod("brass", [x, 0.045, z], [x, 0.108, z], 0.032),
    rod("brass", [x - 0.027, 0.026, z], [x + 0.027, 0.026, z], 0.026),
    rod("walnut", [x - 0.012, 0.026, z], [x + 0.012, 0.026, z], 0.027),
    rod("brass", [x - 0.031, 0.026, z], [x + 0.031, 0.026, z], 0.009),
  ];
}

function grandKeyboardFittings(): Piece[] {
  const apertures = Array.from({ length: 5 }, (_, i): PlanePoint[] => {
    const x = (i - 2) * 0.151;
    return [[x - 0.055, 0.98], [x + 0.055, 0.98], [x + 0.055, 1.066],
      [x + 0.039, 1.09], [x, 1.101], [x - 0.039, 1.09], [x - 0.055, 1.066]];
  });
  const rack: PlanePoint[] = [
    [-0.412, 0.945], [0.412, 0.945], [0.412, 1.102], [0.362, 1.132], [-0.362, 1.132], [-0.412, 1.102],
  ];
  return [
    { ...plate("ebony", rack, 0.37, 0.017, "xy", apertures), joint: GRAND_RACK },
    { ...box("walnut", [0, 0.954, 0.399], [0.838, 0.018, 0.051]), joint: GRAND_RACK },
    ...[-0.31, 0.31].map((x) => rod("brass", [x - 0.036, 0.945, 0.37], [x + 0.036, 0.945, 0.37], 0.008)),
    { ...box("ebony", [0, 0.792, 0.645], [1.32, 0.026, 0.178]), joint: FALLBOARD },
    { ...rod("walnut", [-0.65, 0.791, 0.731], [0.65, 0.791, 0.731], 0.014), joint: FALLBOARD },
    ...[-0.52, 0.52].map((x) => rod("brass", [x - 0.046, 0.79, 0.556], [x + 0.046, 0.79, 0.556], 0.008)),
  ];
}

function pianoGrand(): Geometry {
  const outline = GRAND_OUTLINE;
  const { pins, courses, ...ranksAndBridges } = stringBed("grand");
  const propEnd: Vector = [
    -0.73 + 1.34 * Math.cos(GRAND_LID.angles[1]), 0.958 + 1.34 * Math.sin(GRAND_LID.angles[1]), 0.29,
  ];
  return {
    ...ranksAndBridges,
    shell: [
      plate("ebony", outline, 0.961, 0.152, "xz", [inset(outline, 0.953)]),
      plate("walnut", inset(outline, 0.986), 0.798, 0.023, "xz", [inset(outline, 0.919)]),
      box("ebony", [0, 0.712, 0.57], [1.46, 0.052, 0.37]),
      box("ebony", [-0.688, 0.764, 0.57], [0.085, 0.086, 0.37]),
      box("ebony", [0.688, 0.764, 0.57], [0.085, 0.086, 0.37]),
      ...([[-0.58, 0.575], [0.58, 0.575], [-0.34, -0.53]] as const).flatMap(([x, z]) => [
        { ...rod("ebony", [x, 0.083, z], [x * 0.94, z < 0 ? 0.815 : 0.694, z], 0.067), kind: "turned" as const },
        ...caster(x, z),
      ]),
      ...grandKeyboardFittings(),
      ...[-0.28, 0.24].map((z) => rod("brass", [-0.714, 0.971, z - 0.047], [-0.714, 0.971, z + 0.047], 0.008)),
    ],
    cover: [{ ...plate("ebony", outline, 0.99, 0.026, "xz"), joint: GRAND_LID }],
    prop: [{ ...rod("walnut", GRAND_PROP.pivot, propEnd, 0.013), joint: GRAND_PROP }],
    frame: [
      plate("cast", inset(outline, 0.926), 0.91, 0.025, "xz", [inset(outline, 0.81)]),
      box("maple", [0.014, 0.887, 0.386], [1.35, 0.068, 0.101]),
      rod("cast", [-0.62, 0.899, -0.38], [0.54, 0.899, 0.263], 0.018),
      rod("cast", [-0.30, 0.899, -0.64], [-0.18, 0.899, 0.342], 0.014),
      ...pins,
    ],
    braces: [
      rod("walnut", [-0.59, 0.791, -0.47], [0.59, 0.791, 0.35], 0.029),
      rod("walnut", [-0.59, 0.791, 0.34], [0.20, 0.791, -0.39], 0.034),
      rod("walnut", [-0.36, 0.791, -0.61], [-0.10, 0.791, 0.36], 0.029),
    ],
    board: [
      plate("spruce", inset(outline, 0.94), BOARD_FACE.grand, 0.026, "xz"),
      ...([[-0.60, -0.48, -0.14, -0.59], [-0.65, -0.34, 0.13, -0.49],
        [-0.66, -0.19, 0.29, -0.34], [-0.67, -0.04, 0.39, -0.21],
        [-0.67, 0.11, 0.49, -0.08], [-0.67, 0.26, 0.61, 0.05],
        [-0.66, 0.39, 0.66, 0.20]] as const).map(([x, z, endX, endZ]) =>
        bridgeSegment([x, z], [endX, endZ], 0.011, 0.792, 0.822, "xz", "spruceRib")),
    ],
    ...actionGeometry("grand", courses),
  };
}

function pianoUpright(): Geometry {
  const outer: PlanePoint[] = [[-0.69, 0.16], [0.69, 0.16], [0.69, 1.16], [-0.69, 1.16]];
  const { pins, courses, ...ranksAndBridges } = stringBed("upright");
  const console: PlanePoint[] = [
    [0.055, 0.667], [0.271, 0.667], [0.257, 0.637], [0.218, 0.608],
    [0.178, 0.587], [0.145, 0.544], [0.121, 0.496], [0.055, 0.48],
  ];
  return {
    ...ranksAndBridges,
    shell: [
      box("ebony", [-0.737, 0.609, -0.013], [0.056, 1.135, 0.565]),
      box("ebony", [0.737, 0.609, -0.013], [0.056, 1.135, 0.565]),
      box("ebony", [0, 1.151, -0.274], [1.435, 0.049, 0.039]),
      box("ebony", [0, 0.695, 0.12], [1.53, 0.047, 0.38]),
      box("ebony", [0, 0.073, -0.005], [1.53, 0.066, 0.58]),
      box("walnut", [0, 0.101, 0.072], [1.47, 0.084, 0.341]),
      ...[-0.684, 0.684].flatMap((x) => [
        plate("walnut", console, x + 0.046, 0.092, "yz"),
        box("ebony", [x, 0.366, 0.229], [0.080, 0.585, 0.104]),
        box("walnut", [x, 0.107, 0.234], [0.116, 0.069, 0.141]),
        ...caster(x, 0.225),
        ...caster(x, -0.234),
      ]),
      ...[-0.48, 0, 0.48].map((x) => rod("brass", [x - 0.084, 1.174, -0.288], [x + 0.084, 1.174, -0.288], 0.007)),
    ],
    topLid: [{ ...box("ebony", [0, 1.189, -0.015], [1.53, 0.042, 0.589]), joint: UPRIGHT_LID }],
    cover: [box("ebony", [0, 0.994, 0.177], [1.409, 0.359, 0.043]),
      box("walnut", [0, 0.927, 0.203], [0.57, 0.018, 0.026]),
      rod("brass", [0, 0.825, 0.199], [0, 0.825, 0.206], 0.021),
      rod("black", [0, 0.829, 0.206], [0, 0.829, 0.208], 0.006),
      box("black", [0, 0.822, 0.207], [0.006, 0.013, 0.002]),
    ],
    lowerPanel: [box("ebony", [0, 0.397, 0.146], [1.284, 0.523, 0.043])],
    frame: [
      plate("cast", outer, 0.002, 0.032, "xy", [inset(outer, 0.872, [0, 0.66])]),
      box("cast", [0, 1.101, 0.012], [1.366, 0.11, 0.043]),
      rod("cast", [-0.64, 0.27, -0.015], [0.639, 0.57, -0.015], 0.023),
      rod("cast", [-0.14, 0.25, -0.015], [0.43, 1.14, -0.015], 0.018),
      ...pins,
    ],
    braces: [
      ...[-0.55, -0.26, 0.02, 0.30, 0.57].map((x, i) => box(i % 2 ? "maple" : "walnut", [x, 0.653, -0.252], [0.091, 1.013, 0.108])),
      box("walnut", [0, 1.143, -0.253], [1.34, 0.082, 0.101]),
      box("walnut", [0, 0.167, -0.253], [1.34, 0.074, 0.101]),
    ],
    board: [plate("spruce", inset(outer, 0.965, [0, 0.66]), BOARD_FACE.upright - 0.028, 0.028, "xy")],
    ...actionGeometry("upright", courses),
  };
}

export const GEOMETRY: Record<InstrumentType, Geometry> = { grand: pianoGrand(), upright: pianoUpright() };
