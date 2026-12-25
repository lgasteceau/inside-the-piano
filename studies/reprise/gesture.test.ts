import { expect, it } from "vitest";
import { KeyStroke } from "./gesture";
it("distingue l’appui du glissement et garde chaque inversion sans frappe", () => {
  const drag = new KeyStroke(1, 200, 0.1, 100);
  expect(drag.read(197)).toBeUndefined();
  expect(drag.tap).toBe(true);
  expect(drag.read(165)).toBe(45);
  expect(drag.read(200)).toBe(10);
  expect(drag.tap).toBe(false);
  expect(drag.read(400)).toBe(0);
  expect(drag.read(0)).toBe(100);
});
