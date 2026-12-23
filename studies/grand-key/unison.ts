import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import { course, phases } from "./motion";

// Sample the *same* three paths between D's agraffe and bridge point.
// The idle shape includes the bent afterlength. Zero displacement at both
// bearings is exact, regardless of amplitude or the listening rate.
const n = 168,
  sides = 12,
  stride = (n + 2) * sides;
const section = course.voices.map(({ saddle, pins, dx }) => {
  const high = pins[0].z;
  return Array.from({ length: n + 2 }, (_, i) => {
    const u = Math.max(0, i - 1) / n;
    const z = i === 0 ? saddle : high + (347 - high) * u;
    return new Vector3(
      course.at(z) + dx,
      i === 0 ? 884.25 + course.core : course.level,
      z,
    );
  });
});
const lateral = new Vector3(1, 0, -course.slope).normalize();
const radial = Array.from({ length: sides }, (_, j) => {
  const a = (2 * Math.PI * j) / sides;
  return [Math.sin(a), Math.cos(a)];
});
const normals = new Float32Array(section.length * stride * 3);
const idle = new Float32Array(normals.length);
const triangle: number[] = [];
for (const [v, points] of section.entries()) {
  for (const [i, p] of points.entries()) {
    const prev = points[i - 1] ?? p,
      next = points[i + 1] ?? p;
    const local = next.clone().sub(prev).normalize().cross(lateral);
    const from = v * stride + i * sides;
    for (let j = 0; j < sides; j++) {
      const [s, c] = radial[j];
      const radius = local
        .clone()
        .multiplyScalar(s)
        .addScaledVector(lateral, c);
      radius.toArray(normals, (from + j) * 3);
      radius
        .multiplyScalar(course.core)
        .add(p)
        .toArray(idle, (from + j) * 3);
      const a = from + j,
        b = from + ((j + 1) % sides);
      if (i <= n) triangle.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
}
export function oscillation(p: number, seconds: number) {
  if (p <= phases.strike || p >= phases.damped || seconds >= 4) return 0;
  const contact = Math.min(1, (p - phases.strike) / 0.032);
  // Pedagogic envelope; this is deliberately not a 261.63 Hz signal at
  // screen refresh. The audio itself is always the V1 C4 sample.
  return (
    Math.min(contact, (phases.damped - p) / 0.11, 1) *
    Math.exp(-seconds * 0.89) *
    2.1
  );
}
const bend = Array.from({ length: n + 1 }, (_, i) => [
  Math.sin((Math.PI * i) / n),
  Math.sin((2 * Math.PI * i) / n),
]);
export function unison() {
  const g = new BufferGeometry();
  const position = new Float32BufferAttribute(idle.slice(), 3);
  g.setAttribute("position", position);
  g.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  g.setIndex(triangle);
  g.computeBoundingSphere();
  let still = true;
  function update(amp: number, seconds: number) {
    if (!amp && still) return;
    still = !amp;
    for (let v = 0; v < 3; v++) {
      const phase = 2 * Math.PI * (5.2 + 0.17 * (v - 1)) * seconds;
      const a = amp * Math.sin(phase),
        b = 0.21 * amp * Math.sin(phase * 2.013);
      for (let i = 1; i < n; i++) {
        const [first, second] = bend[i],
          h = a * first + b * second;
        for (let j = 0; j < sides; j++) {
          const k = (v * stride + (i + 1) * sides + j) * 3;
          position.array[k + 1] = idle[k + 1] + h;
        }
      }
    }
    position.needsUpdate = true;
  }
  return { geometry: g, update };
}
