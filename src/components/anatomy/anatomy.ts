import type { InstrumentType, PartId } from "../../types/piano";

export const INSTRUMENTS = ["grand", "upright"] as const;
export const PRESENTATIONS = ["whole", "open", "exploded"] as const;
export const VISIBILITIES = ["visible", "ghost", "hidden"] as const;
export const SYSTEMS = ["cabinet", "structure", "strings", "soundboard", "action"] as const;
export type Presentation = typeof PRESENTATIONS[number];
export type Visibility = typeof VISIBILITIES[number];
export type System = typeof SYSTEMS[number];
export type SystemVisibility = Record<System, Visibility>;
export type Vector = [number, number, number];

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
const ONLY_IN = { prop: "grand", lowerPanel: "upright" } as const;

export function counterpart(part: AnatomyPart, instrument: InstrumentType) {
  return part in ONLY_IN && ONLY_IN[part as keyof typeof ONLY_IN] !== instrument ? null : part;
}

export const INTERNAL_PARTS: ReadonlySet<AnatomyPart> = new Set([
  "prop", "frame", "braces", "stringPlane", "bass", "middle", "treble", "board", "bassBridge", "trebleBridge", "action", "hammers", "dampers",
]);

export function isPresented(part: AnatomyPart, instrument: InstrumentType, presentation: Presentation) {
  if (!counterpart(part, instrument)) return false;
  if (part === "prop" && presentation === "whole") return false;
  return instrument !== "upright" || presentation !== "open" || (part !== "cover" && part !== "lowerPanel");
}

export function partVisibility(part: AnatomyPart, instrument: InstrumentType, masks: SystemVisibility, isolated: AnatomyPart | null): Visibility {
  if (!counterpart(part, instrument)) return "hidden";
  if (!isolated) return masks[PARTS[part]];
  if (part === isolated || (isolated === "stringPlane" && PARTS[part] === "strings")) return "visible";
  return "hidden";
}

export const EXPLODED_OFFSETS: Record<InstrumentType, Record<System, Vector>> = {
  grand: {
    cabinet: [0, 0, 0], structure: [0, 0.49, -0.035], strings: [0, 0.86, -0.07],
    soundboard: [0, 0.22, 0.03], action: [0, 0.03, 0.24],
  },
  upright: {
    cabinet: [0, 0, 0], structure: [0.09, 0.06, -0.27], strings: [-0.16, 0.15, 0.38],
    soundboard: [0.64, 0.32, -0.54], action: [-0.03, 0.01, 0.55],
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
