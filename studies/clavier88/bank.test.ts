import { expect, it } from "vitest";
import { zone } from "./bank";
import manifest from "./prises.json";
it("covers every root and the 29 boundaries", () => {
  const roots = manifest.roots.map((r) => r.midi);
  expect(roots).toHaveLength(30);
  for (let n = 21; n <= 108; n++) {
    const z = zone(n);
    expect(roots).toContain(z.root);
    expect(Math.abs(z.offset)).toBeLessThanOrEqual(1);
    expect(440 * 2 ** ((z.root - 69) / 12) * z.rate).toBeCloseTo(
      440 * 2 ** ((n - 69 + (n >= 107 ? -0.62 : 0)) / 12),
      8,
    );
    if (n > 21 && zone(n - 1).root !== z.root) {
      expect(zone(n - 1).offset).toBe(1);
      expect(z.offset).toBe(-1);
    }
  }
  expect(zone(21).rate).toBe(1);
  expect(1200 * Math.log2(zone(107).rate)).toBeCloseTo(-162);
  expect(1200 * Math.log2(zone(108).rate)).toBeCloseTo(-62);
  for (const n of [20, 109]) expect(() => zone(n)).toThrow();
});
