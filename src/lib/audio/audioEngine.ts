import type * as Tone from "tone";
import samples from "../../../public/piano-samples.json";
import { noteHasDamper, noteName, PEDALS_UP, type PedalState } from "../../types/piano";

let sampler: Tone.Sampler | undefined;
let filter: Tone.Filter | undefined;
let masterGain: Tone.Gain | undefined;
let runtime: typeof Tone | undefined;
let volume = 0.85;
let muted = false;

export function setAudioPreferences(next: { volume: number; muted: boolean }) {
  volume = next.volume / 100;
  muted = next.muted;
  masterGain?.gain.rampTo(muted ? 0 : volume, 0.04);
}
let startup: Promise<void> | undefined;
let loading: Promise<void> | undefined;
let pedals: PedalState = PEDALS_UP;
const held = new Map<number, symbol>();
const sounding = new Set<number>();

async function loadSampler(tone: typeof Tone) {
  const lowpass = new tone.Filter(pedals.unaCorda ? 3200 : 18000, "lowpass");
  const gain = new tone.Gain(muted ? 0 : volume).toDestination();
  lowpass.connect(gain);
  const reverb = new tone.Reverb({ decay: 1.8, wet: 0.18 }).connect(lowpass);
  let candidate: Tone.Sampler | undefined;
  try {
    const loaded = new Promise<void>((resolve, reject) => {
      candidate = new tone.Sampler({ ...samples, release: 0.32, volume: -9, onload: resolve, onerror: reject });
      candidate.connect(reverb);
    });
    await Promise.all([loaded, reverb.ready]);
    sampler = candidate;
    filter = lowpass;
    masterGain = gain;
    gain.gain.value = muted ? 0 : volume;
    lowpass.frequency.value = pedals.unaCorda ? 3200 : 18000;
  } catch (error) {
    candidate?.dispose();
    reverb.dispose();
    lowpass.dispose();
    gain.dispose();
    throw error;
  }
}

export async function initializeAudio() {
  if (typeof window === "undefined") return;
  runtime ??= await import("tone");
  const tone = runtime;
  if (tone.getContext().state !== "running") {
    startup ??= tone.start().finally(() => { startup = undefined; });
    await startup;
  }
  if (!sampler) {
    loading ??= loadSampler(tone).finally(() => { loading = undefined; });
    await loading;
  }
}

export async function attackNote(midi: number, velocity = 0.75) {
  const token = Symbol();
  held.set(midi, token);
  try {
    await initializeAudio();
  } catch (error) {
    if (held.get(midi) === token) held.delete(midi);
    throw error;
  }
  if (held.get(midi) !== token || !sampler) return;
  const note = noteName(midi, "en");
  if (sounding.has(midi)) sampler.triggerRelease(note);
  sampler.triggerAttack(note, sampler.context.immediate(), velocity);
  sounding.add(midi);
}

function stopNote(midi: number) {
  sampler?.triggerRelease(noteName(midi, "en"), sampler.context.immediate());
  sounding.delete(midi);
}

export function releaseNote(midi: number, { ignoreSustain = false } = {}) {
  held.delete(midi);
  if ((!pedals.sustain || ignoreSustain) && noteHasDamper(midi)) stopNote(midi);
  // Undamped notes finish naturally in the sample.
  if (!noteHasDamper(midi)) sounding.delete(midi);
}

export function setAudioPedals(next: PedalState) {
  const releaseSustain = pedals.sustain && !next.sustain;
  pedals = next;
  filter?.frequency.rampTo(next.unaCorda ? 3200 : 18000, 0.06);
  if (releaseSustain) {
    for (const midi of sounding) {
      if (!held.has(midi) && noteHasDamper(midi)) stopNote(midi);
    }
  }
}

export function stopAllNotes() {
  held.clear();
  sounding.clear();
  sampler?.releaseAll();
}
