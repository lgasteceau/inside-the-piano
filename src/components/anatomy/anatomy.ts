import type { InstrumentType, PartId } from "../../types/piano";

export const INSTRUMENTS = ["grand", "upright"] as const;
export const PRESENTATIONS = ["whole", "open", "exploded"] as const;
export const PRESENTATION_AMOUNTS = { whole: 0, open: 25, exploded: 100 } as const;
export const VISIBILITIES = ["visible", "ghost", "hidden"] as const;
export const SYSTEMS = ["cabinet", "structure", "strings", "soundboard", "action"] as const;
export type Presentation = typeof PRESENTATIONS[number];
export type Visibility = typeof VISIBILITIES[number];
export type System = typeof SYSTEMS[number];
export type SystemVisibility = Record<System, Visibility>;
export type Vector = [number, number, number];

export function presentationFor(amount: number): Presentation {
  if (amount === PRESENTATION_AMOUNTS.whole) return "whole";
  return amount <= PRESENTATION_AMOUNTS.open ? "open" : "exploded";
}

export function openingProgress(amount: number) {
  return Math.min(1, amount / PRESENTATION_AMOUNTS.open);
}

export function separationProgress(amount: number) {
  return Math.max(0, (amount - PRESENTATION_AMOUNTS.open) / (100 - PRESENTATION_AMOUNTS.open));
}

export const VISIBLE_SYSTEMS: SystemVisibility = {
  cabinet: "visible", structure: "visible", strings: "visible", soundboard: "visible", action: "visible",
};

export const DIMENSIONS: Record<InstrumentType, { width: number; height: number; depth: number }> = {
  grand: { width: 1.46, height: 0.99, depth: 1.51 },
  upright: { width: 1.53, height: 1.21, depth: 0.62 },
};

export const PARTS = {
  shell: "cabinet",
  cover: "cabinet",
  lowerPanel: "cabinet",
  topLid: "cabinet",
  prop: "cabinet",
  frame: "structure",
  braces: "structure",
  stringPlane: "strings",
  bass: "strings",
  middle: "strings",
  treble: "strings",
  board: "soundboard",
  bassBridge: "soundboard",
  trebleBridge: "soundboard",
  keyboard: "action",
  action: "action",
  hammers: "action",
  dampers: "action",
  sustain: "action",
  soft: "action",
  pedalSupport: "action",
} as const satisfies Record<string, System>;

export type AnatomyPart = keyof typeof PARTS;
export const PART_IDS = Object.keys(PARTS) as AnatomyPart[];
const ONLY_IN = { prop: "grand", lowerPanel: "upright", topLid: "upright" } as const;

export function counterpart(part: AnatomyPart, instrument: InstrumentType) {
  return part in ONLY_IN && ONLY_IN[part as keyof typeof ONLY_IN] !== instrument ? null : part;
}

export const INTERNAL_PARTS: ReadonlySet<AnatomyPart> = new Set([
  "prop", "frame", "braces", "stringPlane", "bass", "middle", "treble", "board", "bassBridge", "trebleBridge", "action", "hammers", "dampers",
]);

export function isPresented(part: AnatomyPart, instrument: InstrumentType, amount: number) {
  if (!counterpart(part, instrument)) return false;
  return part !== "prop" || amount > 0;
}

export function partVisibility(part: AnatomyPart, instrument: InstrumentType, masks: SystemVisibility, isolated: AnatomyPart | null): Visibility {
  if (!counterpart(part, instrument)) return "hidden";
  if (!isolated) return masks[PARTS[part]];
  if (part === isolated || (isolated === "stringPlane" && PARTS[part] === "strings")) return "visible";
  return "hidden";
}

export const EXPLODED_OFFSETS: Record<InstrumentType, Record<System, Vector>> = {
  grand: {
    cabinet: [0, 0, 0], structure: [1.50, 0.78, -0.35], strings: [0.05, 0.90, -1.15],
    soundboard: [-1.67, 0.54, 0.37], action: [-1.35, 0.03, 0.61],
  },
  upright: {
    cabinet: [0, 0, 0], structure: [1.38, 0.54, -0.56], strings: [-1.23, 0.80, 0.72],
    soundboard: [0.41, 1.46, -1.26], action: [2.17, 0.01, 0.41],
  },
};

export const REFERENCE_NOTES = { bass: 33, middle: 60, treble: 96 } as const;
export const REGISTERS = ["bass", "middle", "treble"] as const;
export type Register = typeof REGISTERS[number];
export const SOUND_PATH = ["strings", "bridge", "board"] as const;
export type SoundStage = typeof SOUND_PATH[number];

export function acousticPart(stage: SoundStage, register: Register): AnatomyPart {
  if (stage === "strings") return register;
  if (stage === "bridge") return register === "bass" ? "bassBridge" : "trebleBridge";
  return "board";
}

export const CHAPTER_ONE_PART: Partial<Record<AnatomyPart, PartId>> = {
  keyboard: "key", action: "action", hammers: "hammer", dampers: "damper",
};
