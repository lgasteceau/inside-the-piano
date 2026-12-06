import type { Locale } from "../data/locales";
import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";
import { DEFAULT_PREFERENCES, readPreferences, type Preferences } from "../lib/preferences";
import {
  CHAPTERS, PART_HOMOLOGY, PEDALS_UP,
  type CameraPreset, type ChapterId, type InstrumentType, type PartId, type PedalState,
} from "../types/piano";

type StoredPreferences = { preferences: Preferences; locale: Locale | null };
let lastSaved: StoredPreferences | undefined;

const preferenceStorage: PersistStorage<StoredPreferences> = {
  getItem(name) {
    try {
      if (typeof window === "undefined") return null;
      const saved = window.localStorage.getItem(name);
      return saved === null ? null : JSON.parse(saved);
    } catch {
      return null;
    }
  },
  setItem(name, value) {
    // Playback updates the store each frame. Only changed preferences need a write.
    if (typeof window === "undefined" || (value.state.preferences === lastSaved?.preferences && value.state.locale === lastSaved.locale)) return;
    try {
      window.localStorage.setItem(name, JSON.stringify(value));
      lastSaved = value.state;
    } catch {
      // The settings remain usable when browser storage is unavailable.
    }
  },
  removeItem(name) {
    try {
      if (typeof window !== "undefined") window.localStorage.removeItem(name);
    } finally {
      lastSaved = undefined;
    }
  },
};

interface PianoStore {
  locale: Locale | null;
  setLocale: (locale: Locale) => void;
  preferences: Preferences;
  updatePreferences: (patch: Partial<Preferences>) => void;
  resetPreferences: () => void;
  chapter: ChapterId;
  activeInstrument: InstrumentType;
  note: number;
  phase: number;
  isPlaying: boolean;
  repeatFrom: number | null;
  pedals: PedalState;
  selectedPartId: PartId | null;
  hoveredPartId: PartId | null;
  partFocus: { part: PartId } | null;
  cameraPreset: CameraPreset;
  cutawayMode: boolean;
  setChapter: (chapter: ChapterId) => void;
  setInstrument: (instrument: InstrumentType, preservePart?: boolean) => void;
  setNote: (note: number) => void;
  setPhase: (phase: number) => void;
  setPlaying: (playing: boolean, repeatFrom?: number | null) => void;
  setPedal: (pedal: keyof PedalState, down: boolean) => void;
  selectPart: (part: PartId | null) => void;
  hoverPart: (part: PartId | null) => void;
  focusPart: (part: PartId) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setCutaway: (enabled: boolean) => void;
}

export const usePianoStore = create<PianoStore>()(persist((set) => ({
  locale: null,
  setLocale: (locale) => set({ locale }),
  preferences: DEFAULT_PREFERENCES,
  updatePreferences: (patch) => set(({ preferences }) => ({ preferences: { ...preferences, ...patch } })),
  resetPreferences: () => set({ preferences: DEFAULT_PREFERENCES }),
  chapter: 1,
  activeInstrument: "grand",
  note: CHAPTERS[1].defaultNote,
  phase: 0,
  isPlaying: false,
  repeatFrom: null,
  pedals: PEDALS_UP,
  selectedPartId: null,
  hoveredPartId: null,
  partFocus: null,
  cameraPreset: "three-quarter",
  cutawayMode: true,
  setChapter: (chapter) => set({
    chapter,
    note: CHAPTERS[chapter].defaultNote,
    phase: 0,
    isPlaying: false,
    repeatFrom: null,
    pedals: PEDALS_UP,
    selectedPartId: null,
    hoveredPartId: null,
    partFocus: null,
  }),
  setInstrument: (activeInstrument, preservePart = false) => set(({ selectedPartId }) => ({
    activeInstrument,
    selectedPartId: !preservePart && selectedPartId ? PART_HOMOLOGY[selectedPartId][activeInstrument] : selectedPartId,
    hoveredPartId: null,
  })),
  setNote: (note) => {
    if (Number.isInteger(note) && note >= 0 && note <= 127) set({ note });
  },
  setPhase: (phase) => set({ phase: Number.isFinite(phase) ? Math.min(1, Math.max(0, phase)) : 0 }),
  setPlaying: (isPlaying, repeatFrom = null) => set({ isPlaying, repeatFrom }),
  setPedal: (pedal, down) => set(({ pedals }) => ({ pedals: { ...pedals, [pedal]: down } })),
  selectPart: (selectedPartId) => set({ selectedPartId }),
  hoverPart: (hoveredPartId) => set({ hoveredPartId }),
  focusPart: (part) => set({ selectedPartId: part, partFocus: { part } }),
  setCameraPreset: (cameraPreset) => set({ cameraPreset }),
  setCutaway: (cutawayMode) => set({ cutawayMode }),
}), {
  name: "inside-the-piano-preferences",
  storage: preferenceStorage,
  skipHydration: true,
  partialize: ({ preferences, locale }) => ({ preferences, locale }),
  merge: (persisted, current) => {
    const saved = persisted as Partial<StoredPreferences> | undefined;
    return {
      ...current,
      preferences: readPreferences(saved?.preferences),
      locale: saved?.locale === "en" || saved?.locale === "fr" ? saved.locale : null,
    };
  },
}));
