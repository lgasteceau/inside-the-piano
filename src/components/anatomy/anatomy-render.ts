import type { InstrumentType } from "../../types/piano";
import {
  type AnatomyPart, type Presentation, type Register, type SoundStage, type SystemVisibility, type Vector,
  acousticPart, EXPLODED_OFFSETS, isPresented, PART_IDS, PARTS, partVisibility,
} from "./anatomy";
import { coverPosition } from "./anatomy-geometry";

export interface ModelState {
  instrument: InstrumentType;
  presentation: Presentation;
  masks: SystemVisibility;
  selected: AnatomyPart | null;
  isolated: AnatomyPart | null;
  register: Register | null;
  stage: SoundStage | "all" | null;
}

export function shownParts(model: ModelState) {
  const { instrument, presentation, masks, isolated, selected, register, stage } = model;
  return PART_IDS.flatMap((part) => {
    if (part === "stringPlane") return [];
    const visibility = partVisibility(part, instrument, masks, isolated);
    if (visibility === "hidden" || (part !== isolated && !isPresented(part, instrument, presentation))) return [];
    const group = PARTS[part];
    const spacing: Vector = presentation === "exploded" ? EXPLODED_OFFSETS[instrument][group] : [0, 0, 0];
    const local = coverPosition(part, instrument, presentation);
    const offset: Vector = [spacing[0] + local[0], spacing[1] + local[1], spacing[2] + local[2]];
    const selectedPart = part === selected || (selected === "stringPlane" && group === "strings");
    const acoustic = register !== null && stage !== null &&
      (stage === "all" ? part === register || part === acousticPart("bridge", register) || part === "board" : part === acousticPart(stage, register));
    return { part, offset, ghost: visibility === "ghost", selected: selectedPart, acoustic };
  });
}
