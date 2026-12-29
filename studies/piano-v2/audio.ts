import type { Engine } from "../grand-key/playback";
import takes from "./takes.json";

// This entry is safe to import on a silent visit. Both uses share the same
// lazy Tone context and output, but neither depends on the other's recording.
export const volume = 85;
let level = volume / 100;
let runtime: typeof import("./do4-runtime") | undefined;
let held: symbol | undefined;

// A matching label alone never authorises sampling a neighbouring key.
export function recording(note: { id: string; midi: number }) {
  const root = note.id as keyof typeof takes;
  const take = takes[root];
  return take?.use === "register" && take.midi === note.midi ? root : null;
}

export async function openAudio() {
  runtime ??= await import("./do4-runtime");
  await runtime.startAudio(level);
  return runtime;
}

function damp() {
  held = undefined;
  runtime?.damp();
}

export function quietRoom() {
  runtime?.quietRoom();
}

export const audio: Engine = {
  async initializeAudio() {
    const sound = await openAudio();
    await sound.prepareGesture();
  },
  async attackNote(midi, velocity = 0.72) {
    if (midi !== takes.C4.midi) throw Error("Frappe sans prise exacte");
    const ticket = Symbol();
    held = ticket;
    const sound = await openAudio();
    await sound.prepareGesture();
    if (held === ticket && level > 0) sound.strike(velocity);
  },
  releaseNote: damp,
  stopAllNotes: damp,
  setAudioPreferences(next) {
    level = next.muted ? 0 : next.volume / 100;
    runtime?.setLevel(level);
  },
};
