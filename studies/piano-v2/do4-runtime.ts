import {
  Filter,
  Gain,
  Reverb,
  Sampler,
  ToneAudioBuffer,
  ToneBufferSource,
  getContext,
  start,
} from "tone";
import type takes from "./takes.json";

let output: Gain;
let starting: Promise<void> | undefined;
export async function startAudio(level: number) {
  output ??= new Gain(level).toDestination();
  if (getContext().state !== "running") {
    starting ??= start().finally(() => {
      starting = undefined;
    });
    await starting;
  }
}
export function setLevel(level: number) {
  // Match immediate strikes, not Tone's look-ahead. A quick unmute must
  // finish before the next attack peak, without a discontinuous gain jump.
  output?.gain.rampTo(level, level ? 0.005 : 0.04, output.context.immediate());
}

// Cache a decode, never an intention to play. A failed note can be retried.
type Root = keyof typeof takes;
const buffers = new Map<Root, Promise<AudioBuffer>>();
function buffer(root: Root) {
  const cached = buffers.get(root);
  if (cached) return cached;
  const pending = ToneAudioBuffer.load(`/audio/salamander/${root}.mp3`).catch(
    (error) => {
      buffers.delete(root);
      throw error;
    },
  );
  buffers.set(root, pending);
  return pending;
}

// Retain the measured Do4 path, including its original release and reverb.
let sampler: Sampler | undefined;
let preparing: Promise<void> | undefined;
async function makeGesture() {
  const lowpass = new Filter(18000, "lowpass").connect(output);
  const reverb = new Reverb({ decay: 1.8, wet: 0.18 }).connect(lowpass);
  try {
    const [C4] = await Promise.all([buffer("C4"), reverb.ready]);
    sampler = new Sampler({ urls: { C4 }, release: 0.32, volume: -9 }).connect(
      reverb,
    );
  } catch (error) {
    reverb.dispose();
    lowpass.dispose();
    throw error;
  }
}
export function prepareGesture() {
  preparing ??= makeGesture().catch((error) => {
    preparing = undefined;
    throw error;
  });
  return preparing;
}
export function strike(velocity: number) {
  if (!sampler) throw Error("Frappe sans prise exacte");
  sampler.triggerAttack("C4", sampler.context.immediate(), velocity);
}
export function damp() {
  sampler?.triggerRelease("C4", sampler.context.immediate());
}

// An excerpt of a recorded piano, outside the Do4 action. A buffer source
// cannot fall back to a nearest sample or transpose a missing register.
export async function prepareReference(root: Root) {
  const url = await buffer(root);
  return (ended: () => void) => {
    const fadeOut = 0.04;
    const voice = new ToneBufferSource({
      url,
      fadeOut,
      onended: ended,
    }).connect(output);
    voice.start(
      voice.context.immediate(),
      0,
      4 - fadeOut,
      0.72 * 10 ** (-9 / 20),
    );
    return () => voice.stop(voice.context.immediate());
  };
}
