import { CHAPTERS, PART_HOMOLOGY, noteHasDamper, partExists, type InstrumentType, type PartId } from "../types/piano";
import type { usePianoStore } from "../store/usePianoStore";

type Store = ReturnType<typeof usePianoStore.getState>;

export function partVisible({ chapter, note }: Pick<Store, "chapter" | "note">, part: PartId, instrument: InstrumentType) {
  return CHAPTERS[chapter].visibleParts.includes(part)
    && partExists(part, instrument)
    && (part !== "damper" || noteHasDamper(note));
}

export function partForInstrument(part: PartId | null, instrument: InstrumentType) {
  return part ? PART_HOMOLOGY[part][instrument] : null;
}

export function partObjectName(part: PartId) {
  return `piano-part-${part}`;
}
