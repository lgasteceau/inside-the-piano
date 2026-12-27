import * as T from "three";
import { keys, visible, type Piano } from "./piano";

type Pose = ReturnType<Piano["pose"]>;
type Part = {
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  color: string;
};
function parts(x: number, fitted: boolean, black: boolean) {
  const list: Part[] = [];
  function box(y: number, w: number, h: number, z: number, color: string) {
    list.push({ x, y, w, h, z, color });
  }
  // y grows downwards. String centre at 38, contact at 39.
  box(79, black ? 28 : 36, 10, 0, black ? "#785039" : "#a66e46");
  box(94, black ? 28 : 36, 12, 0, black ? "#332b29" : "#ecd6b6");
  box(69, 6, 36, 1, "#c38b57");
  box(58, 21, 17, 4, "#b97b4e");
  box(53, 26, 16, 6, "#ffeaca");
  box(57, 21, 3, 10, "#b94740");
  box(38, 40, 2, 12, "#e1ac55");
  if (fitted) {
    box(26, 6, 19, 0, "#bf9564");
    box(29, 29, 8, 3, "#905938");
    box(35, 25, 4, 7, "#eb695b");
  }
  return list;
}
function offset(i: number, p: Pose) {
  if (i < 2) return p.down ? 5 : 0;
  if (i < 6) return -6 * p.hammer;
  if (i === 6) return 0;
  return p.lift ? -12 : 0;
}
function tint(i: number, p: Pose) {
  if ((i === 1 && p.down) || (i === 4 && p.flash)) return "#54dbbe";
  if (i === 6 && p.flash) return "#fff6a2";
}
export function createView(stage: HTMLElement, three: boolean) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera();
  const renderer = three
    ? new T.WebGLRenderer({ antialias: true, alpha: true })
    : null;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("preserveAspectRatio", "none");
  stage.replaceChildren(renderer?.domElement ?? svg);
  const matrix = new T.Matrix4(),
    color = new T.Color();
  // A single bevelled profile keeps the complete 820-piece rack in one draw.
  const outline = new T.Shape();
  outline.moveTo(-0.38, -0.5);
  for (const [x, y] of [
    [0.38, -0.5],
    [0.5, -0.38],
    [0.5, 0.38],
    [0.38, 0.5],
    [-0.38, 0.5],
    [-0.5, 0.38],
    [-0.5, -0.38],
  ])
    outline.lineTo(x, y);
  outline.closePath();
  const geometry = renderer
    ? new T.ExtrudeGeometry(outline, {
        depth: 1,
        bevelSegments: 1,
        bevelThickness: 0.14,
        bevelSize: 0.035,
      })
    : null;
  const material = new T.MeshStandardMaterial({ roughness: 0.7 });
  const mesh = geometry ? new T.InstancedMesh(geometry, material, 880) : null;
  if (mesh) {
    scene.add(mesh, new T.HemisphereLight(0xfff6ea, 0xffd5bd, 1.65));
    const sun = new T.DirectionalLight(0xfff3e5, 2.4);
    sun.position.set(-5, 8, 5);
    scene.add(sun);
    mesh.frustumCulled = false;
    camera.position.set(0, 0, 500);
    camera.far = 1000;
  }
  let id = 0;
  const rows = keys.map((k) => {
    const items = parts(k.x * 100, k.fitted, k.black).map((part) => {
      const index = id++;
      const rect = renderer
        ? null
        : document.createElementNS(svg.namespaceURI, "rect");
      if (rect) {
        rect.setAttribute("x", String(part.x - part.w / 2));
        rect.setAttribute("width", String(part.w));
        rect.setAttribute("height", String(part.h));
        rect.setAttribute("rx", String(Math.min(part.h / 3, 5)));
        svg.append(rect);
      }
      return { part, index, rect };
    });
    return { k, items, prev: "" };
  });
  if (mesh) mesh.count = id;
  let active = rows;
  function resize(start: number, count: number) {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    active = rows.filter(({ k }) => visible(k, start, count));
    for (const row of rows) {
      row.prev = "";
      for (const { rect } of row.items)
        if (rect)
          rect.setAttribute(
            "visibility",
            active.includes(row) ? "visible" : "hidden",
          );
    }
    if (renderer) {
      renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
      renderer.setSize(w, h);
      camera.left = start * 100;
      camera.right = (start + count) * 100;
      camera.top = 0;
      camera.bottom = -108;
      camera.updateProjectionMatrix();
      // Collapse off-screen instances, including accidentals at the crop boundary.
      matrix.makeScale(0, 0, 0);
      if (mesh)
        for (const row of rows)
          for (const { index } of row.items) mesh.setMatrixAt(index, matrix);
    } else svg.setAttribute("viewBox", `${start * 100} 0 ${count * 100} 108`);
  }
  function draw(poses: Pose[]) {
    for (const row of active) {
      const p = poses[row.k.midi - 21];
      const sig = [p.down, p.hammer, p.flash, p.lift].join("/");
      if (row.prev === sig) continue;
      row.prev = sig;
      row.items.forEach(({ part, index, rect }, i) => {
        const { x, y, w, h, z } = part,
          cy = y + offset(i, p),
          fill = tint(i, p) ?? part.color;
        if (rect) {
          rect.setAttribute("y", String(cy - h / 2));
          rect.setAttribute("fill", fill);
        } else if (mesh) {
          matrix.makeScale(w, h, Math.min(6, h));
          matrix.elements[8] = Math.min(3, h * 0.32);
          matrix.elements[9] = Math.min(1, h * 0.14);
          matrix.setPosition(x, -cy, z);
          mesh.setMatrixAt(index, matrix);
          mesh.setColorAt(index, color.set(fill));
        }
      });
    }
    if (mesh && renderer) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      renderer.render(scene, camera);
    }
  }
  return {
    draw,
    resize,
    dispose() {
      mesh?.dispose();
      geometry?.dispose();
      material.dispose();
      renderer?.dispose();
    },
    stats() {
      return renderer
        ? {
            calls: renderer.info.render.calls,
            triangles: renderer.info.render.triangles,
            ...renderer.info.memory,
          }
        : { rects: id };
    },
  };
}
