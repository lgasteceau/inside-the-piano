import type { CameraPreset, InstrumentType } from "../../types/piano";
import { INSTRUMENTS, type Presentation, type Vector, VISIBLE_SYSTEMS } from "./anatomy";
import { PRESET_ANGLES } from "./anatomy-camera";
import { GEOMETRY, lidAngle, type Piece } from "./anatomy-geometry";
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

function pieceVertices(piece: Piece, presentation: Presentation): Vector[] {
  if (piece.kind === "box") {
    const [x, y, z] = piece.center;
    const [w, h, d] = piece.size;
    return [-0.5, 0.5].flatMap((a) => [-0.5, 0.5].flatMap((b) => [-0.5, 0.5].map((c): Vector =>
      [x + a * w, y + b * h, z + c * d])));
  }
  if (piece.kind === "rod") return [piece.start, piece.end];
  const { level, plane, depth } = piece;
  const hinge = piece.hinge ?? 0;
  const angle = piece.hinge === undefined ? 0 : lidAngle(presentation);
  return piece.points.flatMap(([x, axis]) => [0, depth].map((step): Vector => plane === "xz"
    ? [hinge + (x - hinge) * Math.cos(angle) + step * Math.sin(angle),
      level + (x - hinge) * Math.sin(angle) - step * Math.cos(angle), axis]
    : [x, axis, level + step]));
}

function modelVertices(instrument: InstrumentType, presentation: Presentation) {
  const parts = shownParts({
    instrument, presentation, masks: VISIBLE_SYSTEMS, selected: null, isolated: null, register: null, stage: null,
  });
  return parts.flatMap(({ part, offset }) => (GEOMETRY[instrument][part] ?? []).flatMap((piece) =>
    pieceVertices(piece, presentation).map((vertex): Vector =>
      [vertex[0] + offset[0], vertex[1] + offset[1], vertex[2] + offset[2]])));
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

function presentationFrames(presentation: Presentation) {
  const [grand, upright] = INSTRUMENTS.map((instrument) => modelVertices(instrument, presentation));

  function frame(preset: CameraPreset) {
    const axes = cameraAxes(PRESET_ANGLES[preset]);
    const a = projectedBounds(grand, axes);
    const b = projectedBounds(upright, axes);
    return {
      width: Math.max(a.width, b.width) + 0.35,
      height: Math.max(a.height, b.height) + 0.32,
      target: { grand: a.target, upright: b.target },
    };
  }

  return { "three-quarter": frame("three-quarter"), profile: frame("profile"), top: frame("top") };
}

export const FRAMES = {
  whole: presentationFrames("whole"),
  open: presentationFrames("open"),
  exploded: presentationFrames("exploded"),
};

export function comparisonScale(width: number, height: number, presentation: Presentation, preset: CameraPreset) {
  const frame = FRAMES[presentation][preset];
  return Math.min(width / frame.width, height / frame.height);
}
