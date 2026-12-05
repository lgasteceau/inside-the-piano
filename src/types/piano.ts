export type InstrumentType = "grand" | "upright";
export type ChapterId = 1 | 2 | 3 | 4;
export type CameraPreset = "three-quarter" | "profile" | "top";

export interface PedalState {
  sustain: boolean;
  unaCorda: boolean;
}

export type PartId = keyof typeof PART_HOMOLOGY;

export const PART_HOMOLOGY = {
  key: { grand: "key", upright: "key" },
  action: { grand: "action", upright: "action" },
  jack: { grand: "jack", upright: "jack" },
  hammer: { grand: "hammer", upright: "hammer" },
  damper: { grand: "damper", upright: "damper" },
  strings: { grand: "strings", upright: "strings" },
  bridge: { grand: "bridge", upright: "bridge" },
  soundboard: { grand: "soundboard", upright: "soundboard" },
  "repetition-lever": { grand: "repetition-lever", upright: "action" },
  "bridle-strap": { grand: "action", upright: "bridle-strap" },
  "return-spring": { grand: "action", upright: "return-spring" },
} as const satisfies Record<string, Record<InstrumentType, string>>;

export const PART_INSTRUMENT = {
  "repetition-lever": "grand",
  "bridle-strap": "upright",
  "return-spring": "upright",
} satisfies Partial<Record<PartId, InstrumentType>>;

interface Chapter {
  defaultNote: number;
  pedal: keyof PedalState | null;
  visibleParts: readonly PartId[];
}

export const CHAPTERS: Record<ChapterId, Chapter> = {
  1: {
    defaultNote: 60,
    pedal: null,
    visibleParts: ["key", "action", "jack", "hammer", "damper", "strings", "bridle-strap", "return-spring"],
  },
  2: {
    defaultNote: 33,
    pedal: null,
    visibleParts: ["hammer", "strings", "bridge", "soundboard"],
  },
  3: {
    defaultNote: 64,
    pedal: "sustain",
    visibleParts: ["key", "hammer", "strings", "damper", "bridge", "soundboard"],
  },
  4: {
    defaultNote: 67,
    pedal: "unaCorda",
    visibleParts: ["key", "action", "jack", "hammer", "strings", "repetition-lever", "bridle-strap", "return-spring"],
  },
};

export const CHAPTER_IDS = [1, 2, 3, 4] as const;
export const PEDALS_UP: PedalState = { sustain: false, unaCorda: false };

export function partExists(part: PartId, instrument: InstrumentType) {
  const owner = (PART_INSTRUMENT as Partial<Record<PartId, InstrumentType>>)[part];
  return owner === undefined || owner === instrument;
}

export function stringCount(note: number): 1 | 2 | 3 {
  if (note < 40) return 1;
  if (note < 54) return 2;
  return 3;
}

export function noteHasDamper(note: number) {
  return note < 89;
}

export function noteName(note: number, language: "fr" | "en" = "fr") {
  const names = language === "fr"
    ? ["Do", "Do♯", "Ré", "Ré♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"]
    : ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  return `${names[note % 12]}${Math.floor(note / 12) - 1}`;
}
