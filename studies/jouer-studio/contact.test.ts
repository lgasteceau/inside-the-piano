import { it, expect } from "vitest";
import { Piano } from "../jouer/piano";
import { sampleFrame } from "./contact";
it("affiche une fois le contact après une image tardive et conserve le retour prévu", () => {
  const piano = new Piano();
  piano.down("a", 60, 1);
  piano.down("b", 64, 2);
  piano.up("a", 6);
  const late = sampleFrame(piano, 34, 0, false);
  expect(late[39]).toMatchObject({ hammer: 1, lift: true, down: false });
  expect(late[43]).toMatchObject({ hammer: 1, down: true });
  expect(sampleFrame(piano, 67, 34, false)[39]).toEqual(piano.pose(60, 67));
  expect(sampleFrame(piano, 121, 67, false)[39].hammer).toBe(0);
  expect(piano.strikes).toBe(2);
});
it("respecte le mouvement réduit, les interruptions et les frappes déjà montrées", () => {
  const piano = new Piano();
  piano.down("a", 60, 1);
  expect(sampleFrame(piano, 35, 0, true)[39].hammer).toBe(0);
  expect(sampleFrame(piano, 35, 17, false)[39].hammer).toBeLessThan(1);
  expect(sampleFrame(piano, 85, 0, false)[39].hammer).toBeLessThan(1);
  piano.stop();
  expect(sampleFrame(piano, 35, 0, false)[39].hammer).toBe(0);
});
