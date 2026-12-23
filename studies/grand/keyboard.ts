import { Shape } from "three";
import { bend, panel, path, type Workshop } from "./workshop";

const pitch = 23.72;
const sharpOffsets = new Map([
  [1, -1.7],
  [3, 1.7],
  [6, -2.25],
  [8, 0],
  [10, 2.25],
]);
export function keyLayout() {
  let white = 0;
  return Array.from({ length: 88 }, (_, i) => {
    const midi = 21 + i;
    const offset = sharpOffsets.get(midi % 12);
    const x = (white - 26) * pitch;
    if (offset !== undefined) return { midi, x: x + offset, sharp: true };
    white++;
    return { midi, x: x + pitch * 0.5, sharp: false };
  });
}

export function keyboard(w: Workshop) {
  // The fallboard slopes away from the player, with a round return at the top.
  w.box("fall", [0, 838, 567], [1280, 185, 24], 3, [-0.052, 0, 0]);
  w.box("lacquer", [0, 921, 569], [1290, 25, 42], 10);
  w.box("lacquer", [0, 927, 559], [1338, 6, 47], 2.6);
  w.box("lacquer", [0, 750, 575], [1248, 12, 16], 3);
  w.box("felt", [0, 745, 583], [1241, 4, 7], 1.2);
  w.box("shadow", [0, 735, 581], [1240, 14, 9]);
  w.box("shadow", [0, 723, 649], [1236, 17, 141]);
  const keys = keyLayout();
  // Front of a black key moves back by 5 mm as it rises, with a rounded nose
  // and a slightly narrower playing surface.
  const profile = new Shape();
  profile.moveTo(580, 739);
  profile.lineTo(681, 739);
  profile.lineTo(676.5, 750);
  profile.quadraticCurveTo(675.4, 753, 672, 753);
  profile.lineTo(580, 753);
  const sharp = bend(panel(profile, 11.4, 0.65), (z, y, x) => [
    z,
    y,
    x * (1 - 0.013 * (y - 739)),
  ]);
  for (const [i, key] of keys.entries()) {
    const { x } = key;
    if (key.sharp) {
      w.place("resin", sharp, [x, 0, 0], [0, -Math.PI / 2, 0]);
      w.box("shadow", [x, 737, 630], [12, 6, 104], 0.35);
    } else {
      const prev = keys[i - 1],
        next = keys[i + 1];
      const edge = pitch / 2 - 0.65;
      const a = prev?.sharp ? prev.x - x + 6.65 : -edge;
      const b = next?.sharp ? next.x - x - 6.65 : edge;
      const top = w.shape(`key${a.toFixed(2)}-${b.toFixed(2)}`, () =>
        panel(
          path(
            [
              [-edge, 731],
              [edge, 731],
              [edge, 683],
              [b, 683],
              [b, 581],
              [a, 581],
              [a, 683],
              [-edge, 683],
            ].filter(
              ([, v], j) =>
                !(
                  v === 683 &&
                  ((j === 3 && b === edge) || (j === 6 && a === -edge))
                ),
            ) as [number, number][],
          ),
          3.7,
          0.45,
          3,
        ),
      );
      w.place("ivory", top, [x, 740.15, 0], [Math.PI / 2, 0, 0]);
      w.box("ivorySide", [x, 727.4, 707], [pitch - 1, 21.8, 46], 0.55);
      w.box("maple", [x, 726, 632], [13, 21, 105], 0.6);
    }
  }
}
