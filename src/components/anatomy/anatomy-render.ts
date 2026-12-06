import type { InstrumentType } from "../../types/piano";
import {
  type AnatomyPart, type Register, type SoundStage, type SystemVisibility, type Vector,
  acousticPart, EXPLODED_OFFSETS, isPresented, PART_IDS, PARTS, partVisibility, separationProgress,
} from "./anatomy";
import { cabinetOffset } from "./anatomy-geometry";

export interface ModelState {
  instrument: InstrumentType;
  amount: number;
  masks: SystemVisibility;
  selected: AnatomyPart | null;
  isolated: AnatomyPart | null;
  register: Register | null;
  stage: SoundStage | "all" | null;
}

export function shownParts(model: ModelState) {
  const { instrument, amount, masks, isolated, selected, register, stage } = model;
  const apart = separationProgress(amount);
  return PART_IDS.flatMap((part) => {
    if (part === "stringPlane") return [];
    const visibility = partVisibility(part, instrument, masks, isolated);
    if (visibility === "hidden" || (part !== isolated && !isPresented(part, instrument, amount))) return [];
    const group = PARTS[part];
    const spacing = EXPLODED_OFFSETS[instrument][group];
    const local = cabinetOffset(part, instrument, amount);
    const offset: Vector = [spacing[0] * apart + local[0], spacing[1] * apart + local[1], spacing[2] * apart + local[2]];
    const selectedPart = part === selected || (selected === "stringPlane" && group === "strings");
    const acoustic = register !== null && stage !== null &&
      (stage === "all" ? part === register || part === acousticPart("bridge", register) || part === "board" : part === acousticPart(stage, register));
    return { part, offset, ghost: visibility === "ghost", selected: selectedPart, acoustic,
      amount: part === "prop" && isolated === part && amount === 0 ? 25 : amount };
  });
}
