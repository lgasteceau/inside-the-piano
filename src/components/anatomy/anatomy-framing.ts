import type { CameraPreset, InstrumentType } from "../../types/piano";
import { INSTRUMENTS, type Vector, VISIBLE_SYSTEMS } from "./anatomy";
import { PRESET_ANGLES } from "./anatomy-camera";
import { GEOMETRY, piecePoint, platePoint, type Piece } from "./anatomy-geometry";
import { shownParts } from "./anatomy-render";

function cameraAxes({ theta, phi }: { theta: number; phi: number }) {
  const horizontal: Vector = [Math.cos(theta), 0, -Math.sin(theta)];
  const vertical: Vector = [-Math.sin(theta) * Math.cos(phi), Math.sin(phi), -Math.cos(theta) * Math.cos(phi)];
  const forward: Vector = [Math.sin(theta) * Math.sin(phi), Math.cos(phi), Math.cos(theta) * Math.sin(phi)];
  return { horizontal, vertical, forward };
}

function project(vector: Vector, axis: Vector) {
  return vector[0] * axis[0] + vector[1] * axis[1] + vector[2] * axis[2];
}

export interface SceneFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

function pieceVertices(piece: Piece): Vector[] {
  if (piece.kind === "box") {
    const [x, y, z] = piece.center;
    const [w, h, d] = piece.size;
    return [-0.5, 0.5].flatMap((a) => [-0.5, 0.5].flatMap((b) => [-0.5, 0.5].map((c): Vector =>
      [x + a * w, y + b * h, z + c * d])));
  }
  if (piece.kind !== "plate") return [piece.start, piece.end];
  return piece.points.flatMap((point) => [0, piece.depth].map((step) => platePoint(piece, point, step)));
}

const vertices = new Map<Piece, Vector[]>();

function modelVertices(instrument: InstrumentType, amount: number) {
  const parts = shownParts({
    instrument, amount, masks: VISIBLE_SYSTEMS, selected: null, isolated: null, register: null, stage: null,
  });
  return parts.flatMap(({ part, offset }) => (GEOMETRY[instrument][part] ?? []).flatMap((piece) => {
    let points = vertices.get(piece);
    if (!points) {
      points = pieceVertices(piece);
      vertices.set(piece, points);
    }
    return points.map((point): Vector => {
      const [x, y, z] = piecePoint(piece, point, amount);
      return [x + offset[0], y + offset[1], z + offset[2]];
    });
  }));
}

function projectedBounds(points: Vector[], { horizontal, vertical, forward }: ReturnType<typeof cameraAxes>) {
  const x = points.map((point) => project(point, horizontal));
  const y = points.map((point) => project(point, vertical));
  const depth = points.map((point) => project(point, forward));
  const minX = Math.min(...x);
  const maxX = Math.max(...x);
  const minY = Math.min(...y);
  const maxY = Math.max(...y);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const centerDepth = (Math.min(...depth) + Math.max(...depth)) / 2;

  return {
    target: horizontal.map((n, i) => n * centerX + vertical[i] * centerY + forward[i] * centerDepth) as Vector,
    width: maxX - minX,
    height: maxY - minY,
  };
}

function projectFrame(amount: number, preset: CameraPreset) {
  const axes = cameraAxes(PRESET_ANGLES[preset]);
  const [grand, upright] = INSTRUMENTS.map((instrument) => projectedBounds(modelVertices(instrument, amount), axes));
  return {
    width: Math.max(grand.width, upright.width) + 0.35,
    height: Math.max(grand.height, upright.height) + 0.32,
    target: { grand: grand.target, upright: upright.target },
  };
}

const frames = new Map<string, ReturnType<typeof projectFrame>>();

export function getAnatomyFrame(amount: number, preset: CameraPreset) {
  const key = `${amount}-${preset}`;
  const cached = frames.get(key);
  if (cached) return cached;
  const frame = projectFrame(amount, preset);
  frames.set(key, frame);
  return frame;
}
