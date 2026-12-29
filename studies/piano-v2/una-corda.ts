import { scalePlan } from "../grand-d/layout";

import { examples, type SoftPose } from "./soft-state";

// Cross-section at the model D strike line, seen from the keyboard. Use
// the project's string groups, not those measured on the Estonia-Minion.
// One illustrative setting, not a measurement or a prescription. At full
// shift the two remaining impacts fall between the three ordinary marks
// (Kawai Grand Piano Regulation Manual, §24). Keep the same action travel
// in all four examples. Only the flat working strip can make contact.
const plan = scalePlan();
export const travel = plan[60 - 21].voices[2].dx / 2;
export const halfStrip = 2.5 * travel;
export function contactMap({ key, down, instant }: SoftPose) {
  const note = examples.find((example) => example.id === key) ?? examples[2];
  const course = plan[note.midi - 21];
  const offset = down ? travel : 0;
  // Oblique wires cut by a vertical plane have elliptical sections.
  const rx = course.r * Math.hypot(1, course.slope);
  const wires = course.voices.map(({ dx }) => {
    const onFelt = dx - offset;
    const reachable = Math.abs(onFelt) <= halfStrip;
    return {
      x: dx,
      onFelt,
      reachable,
      touching: reachable && instant === "frappe",
    };
  });
  return {
    note,
    offset,
    wires,
    rx,
    ry: course.r,
    core: course.core,
    wound: course.bass,
    count: wires.filter((wire) => wire.touching).length,
    atStrike: wires.filter((wire) => wire.reachable).length,
  };
}
