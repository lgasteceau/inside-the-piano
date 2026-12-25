import { expect, it } from "vitest";
import { strikeAt, returnAfterStrike, comparisonMs, releaseAt } from "./clock";
import levels from "./envelope.json";

it("aligne le repère du doigt avec l’attaque et non le début de la descente", () => {
  expect(strikeAt).toBe(86);
  expect(releaseAt.real).toBe(550);
  expect(returnAfterStrike).toBe(464);
});
it("borne les deux signaux préenregistrés et vérifie leur lecture à une seconde", () => {
  expect(levels.sampleRate).toBe(48000);
  expect(levels.stepMs).toBe(50);
  for (const curve of [levels.with, levels.without]) {
    expect(curve.length * levels.stepMs).toBe(comparisonMs);
    expect(curve.every((db) => db >= -60 && db <= 0)).toBe(true);
  }
  const i = 1000 / levels.stepMs;
  expect(levels.without[i]).toBeLessThan(levels.with[i]);
});
