"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Vector } from "./anatomy";
import type { AnatomyCamera, AnatomyView } from "./anatomy-camera";
import { FRAMES } from "./anatomy-framing";
import { GEOMETRY, lidAngle, PALETTE, type Piece } from "./anatomy-geometry";
import { type ModelState, shownParts } from "./anatomy-render";

function makeProjection(view: AnatomyView, [targetX, targetY, targetZ]: Vector) {
  const sin = Math.sin(view.theta);
  const cos = Math.cos(view.theta);
  const slope = Math.cos(view.phi);
  const height = Math.sin(view.phi);
  return ([x, y, z]: Vector) => {
    const horizontal = x - view.pan[0] - targetX;
    const vertical = y - view.pan[1] - targetY;
    const depth = z - view.pan[2] - targetZ;
    return [
      (horizontal * cos - depth * sin) * view.zoom,
      ((horizontal * sin + depth * cos) * slope - vertical * height) * view.zoom,
      (horizontal * sin + depth * cos) * height + vertical * slope,
    ] as const;
  };
}

function diagramPaths(model: ModelState, view: AnatomyView) {
  const { presentation, instrument, isolated } = model;
  const framing = isolated === "prop" && presentation === "whole" ? "open" : presentation;
  const project = makeProjection(view, FRAMES[framing][view.preset].target[instrument]);
  const parts = shownParts(model);
  const geometry = GEOMETRY[instrument];

  if (isolated) {
    for (const part of ["shell", "cover", "lowerPanel"] as const) {
      if (part !== isolated && geometry[part]) {
        parts.unshift({ part, offset: [0, 0, 0], ghost: true, selected: false, acoustic: false });
      }
    }
  }

  return parts.flatMap(({ part, offset, ghost, selected, acoustic }, i) => (geometry[part] ?? []).flatMap((piece, index) => {
    function mapped([x, y, z]: Vector) {
      return project([x + offset[0], y + offset[1], z + offset[2]]);
    }

    const color = acoustic ? "#bd5927" : selected ? "#a54f3a" : PALETTE[piece.finish];
    const opacity = ghost ? 0.18 : 1;
    const key = `${i}-${index}`;
    const base = { key, color, opacity };
    const point = ([x, y]: readonly number[]) => `${x.toFixed(3)},${y.toFixed(3)}`;
    const polygon = (points: Vector[]) => {
      const corners = points.map(mapped);
      return {
        ...base,
        d: `M${corners.map(point).join("L")}Z`,
        depth: corners.reduce((sum, corner) => sum + corner[2], 0) / corners.length,
        width: 0.0025,
        fill: true,
      };
    };

    if (piece.kind === "rod") {
      const a = mapped(piece.start);
      const b = mapped(piece.end);
      return [{
        ...base, d: `M${point(a)}L${point(b)}`, depth: (a[2] + b[2]) / 2,
        width: Math.max(acoustic ? 0.011 : 0.0044, piece.radius * 2 * view.zoom),
        fill: false,
      }];
    }

    if (piece.kind === "plate") {
      const { plane, level, depth } = piece;
      const angle = piece.hinge === undefined ? 0 : lidAngle(ghost && isolated ? "whole" : presentation);
      const hinge = piece.hinge ?? 0;
      function face(points: [number, number][]) {
        return polygon(points.map(([x, axis]) => plane === "xz"
          ? [hinge + (x - hinge) * Math.cos(angle), level + (x - hinge) * Math.sin(angle), axis]
          : [x, axis, level + depth]));
      }

      const outline = face(piece.points);
      return [{ ...outline, d: outline.d + piece.holes.map((hole) => face(hole).d).join("") }];
    }

    return boxFaces(piece, view).map((face, faceIndex) => ({
      ...polygon(face), key: `${key}-${faceIndex}`, color:
        faceIndex === 0 && !acoustic && !selected && piece.finish === "ebony" ? "#56403a" : color,
    }));
  })).sort((a, b) => a.depth - b.depth);
}

function boxFaces({ center, size }: Extract<Piece, { kind: "box" }>, view: AnatomyView): Vector[][] {
  const [x, y, z] = center;
  const [w, h, d] = size;
  const l = x - w / 2;
  const r = x + w / 2;
  const b = y - h / 2;
  const t = y + h / 2;
  const a = z - d / 2;
  const c = z + d / 2;
  const side = Math.sin(view.theta) >= 0 ? r : l;
  const front = Math.cos(view.theta) >= 0 ? c : a;
  const top = view.phi > Math.PI / 2 ? b : t;
  return [
    [[l, top, a], [r, top, a], [r, top, c], [l, top, c]],
    [[l, b, front], [r, b, front], [r, t, front], [l, t, front]],
    [[side, b, a], [side, b, c], [side, t, c], [side, t, a]],
  ];
}

export function AnatomyDiagram({ model, rig, label }: { model: ModelState; rig: AnatomyCamera; label: string }) {
  const view = useSyncExternalStore(rig.subscribe, rig.getView, rig.getView);
  const paths = useMemo(() => diagramPaths(model, view), [model, view]);
  const framing = model.isolated === "prop" && model.presentation === "whole" ? "open" : model.presentation;
  const { width, height } = FRAMES[framing][view.preset];
  const viewBox = `${-width / 2} ${-height / 2} ${width} ${height}`;
  return <svg className="anatomy-diagram" role="img" aria-label={label} viewBox={viewBox}>
    {paths.map(({ key, d, fill, color, opacity, width }) =>
      <path key={key} d={d} fill={fill ? color : "none"} fillRule="evenodd" opacity={opacity}
        stroke={fill ? "#4c382d" : color} strokeWidth={width} strokeLinecap="round" />)}
  </svg>;
}
