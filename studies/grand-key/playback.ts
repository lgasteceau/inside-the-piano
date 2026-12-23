import * as audio from "../../src/lib/audio/audioEngine";
import { clamp, note, type Pose, phases, sample, steps } from "./motion";
export type Rate = "real" | "slow";
export type Run =
  | "idle"
  | "loading"
  | "playing"
  | "holding"
  | "paused"
  | "step";
export type Engine = Pick<
  typeof audio,
  | "initializeAudio"
  | "attackNote"
  | "releaseNote"
  | "stopAllNotes"
  | "setAudioPreferences"
>;
export const times = {
  real: [0, 54, 84, 86, 111, 135, 606, 662, 690],
  slow: [0, 830, 1420, 1940, 2420, 2910, 3650, 4220, 4510],
} as const;
const releaseAt = { real: 550, slow: 3160 };
const knots = steps.map(([k]) => phases[k]);
export function current(p: number) {
  return Math.max(
    0,
    knots.findLastIndex((t) => p >= t - 1e-8),
  );
}
export function timeAt(p: number, rate: Rate) {
  const i = current(p),
    table = times[rate];
  if (i === steps.length - 1) return table[i];
  const start = i === 5 ? releaseAt[rate] : table[i];
  return (
    start +
    (table[i + 1] - start) * clamp((p - knots[i]) / (knots[i + 1] - knots[i]))
  );
}
export function phaseAt(t: number, rate: Rate) {
  const table = times[rate];
  if (t <= 0) return 0;
  const i = table.findLastIndex((s) => t >= s);
  if (i === table.length - 1) return 1;
  const start = i === 5 ? releaseAt[rate] : table[i];
  return (
    knots[i] +
    (knots[i + 1] - knots[i]) * clamp((t - start) / (table[i + 1] - start))
  );
}
export type EventRecord = { type: string; at: number; p: number };
export class Playback {
  pose: Pose = sample(0);
  seconds = 0;
  rate: Rate = "slow";
  state: Run = "idle";
  muted = false;
  reduced = false;
  failed = false;
  sounding = false;
  version = 0;
  wake: () => void = () => {};
  trace?: (e: EventRecord) => void;
  private listeners = new Set<() => void>();
  private pressed = false;
  private manualHold = false;
  private origin = 0;
  private impactTime = 0;
  private ticket = 0;
  private running = false;
  private pending = false;
  private engine: Engine;
  private now: () => number;
  constructor(engine: Engine = audio, now = () => performance.now()) {
    this.engine = engine;
    this.now = now;
  }
  subscribe = (f: () => void) => {
    this.listeners.add(f);
    return () => {
      this.listeners.delete(f);
    };
  };
  snapshot = () => this.version;
  get p() {
    return this.pose.phase;
  }
  get step() {
    return current(this.p);
  }
  get live() {
    return (
      this.state === "playing" ||
      this.state === "holding" ||
      this.state === "loading"
    );
  }
  private mark(type: string) {
    this.trace?.({ type, at: this.now(), p: this.p });
  }
  private paint(p: number, seconds = 0, request = true) {
    this.pose = sample(p);
    this.seconds = seconds;
    this.version++;
    for (const f of this.listeners) f();
    if (request) this.wake();
  }
  private silence() {
    if (this.sounding) {
      this.engine.releaseNote(note);
      this.mark("release");
    }
    this.sounding = false;
  }
  private async prepare(id: number) {
    this.failed = false;
    if (this.muted) return;
    try {
      await this.engine.initializeAudio();
    } catch {
      if (id === this.ticket) {
        this.failed = true;
        this.mark("audio-error");
      }
    }
  }
  private attack() {
    if (this.muted || this.failed || this.sounding) return;
    this.sounding = true;
    const id = this.ticket;
    this.mark("attack");
    void this.engine.attackNote(note, 0.72).catch(() => {
      if (id === this.ticket) {
        this.sounding = false;
        this.failed = true;
        this.paint(this.p, this.seconds);
      }
    });
  }
  setRate(rate: Rate) {
    if (this.rate === rate) return;
    this.rate = rate;
    if (this.running) this.origin = this.now() - timeAt(this.p, rate);
    this.paint(this.p, this.seconds);
  }
  toggleSound() {
    this.muted = !this.muted;
    if (this.muted) this.silence();
    this.engine.setAudioPreferences({ muted: this.muted, volume: 82 });
    if (!this.muted) {
      const n = this.ticket;
      void this.prepare(n).then(() => {
        if (n === this.ticket) this.paint(this.p, this.seconds);
      });
    }
    this.paint(this.p, this.seconds);
  }
  async play(hold = false, resume = false) {
    const id = ++this.ticket,
      from = resume && this.p < 1 ? this.p : 0;
    this.running = false;
    this.silence();
    this.manualHold = hold;
    this.pressed = hold;
    this.state = "loading";
    this.paint(from, resume ? this.seconds : 0);
    await this.prepare(id);
    if (id !== this.ticket) return;
    const t = this.now();
    this.pending = from < phases.strike;
    this.origin = t - timeAt(from, this.rate);
    this.impactTime = t - this.seconds * 1000;
    this.state = "playing";
    this.running = true;
    this.mark("start");
    this.paint(from, this.seconds);
  }
  toggle() {
    if (this.live) this.pause();
    else void this.play(false, this.state === "paused");
  }
  pause() {
    this.ticket++;
    this.pressed = false;
    this.running = false;
    this.pending = false;
    this.silence();
    this.state = this.p > 0 && this.p < 1 ? "paused" : "idle";
    this.paint(this.p, this.seconds);
  }
  reset() {
    this.pause();
    this.state = "idle";
    this.paint(0);
  }
  stop() {
    this.pause();
    this.engine.stopAllNotes();
  }
  release() {
    if (!this.pressed) return;
    this.pressed = false;
    if (this.state === "holding") {
      this.manualHold = false;
      this.state = "playing";
      this.origin = this.now() - releaseAt[this.rate];
    }
    this.wake();
  }
  async seek(p: number, chime = false) {
    const next = clamp(Number.isFinite(p) ? p : 0);
    const strike = chime && next === phases.strike && this.p < phases.strike;
    const id = ++this.ticket;
    this.running = false;
    this.pressed = false;
    this.pending = false;
    if (
      !chime ||
      next < this.p ||
      next < phases.strike ||
      next >= phases.damped ||
      strike
    )
      this.silence();
    if (strike && !this.muted) {
      this.state = "loading";
      this.paint(this.p, this.seconds);
      await this.prepare(id);
      if (this.ticket !== id) return;
    }
    this.state = "step";
    this.paint(next, Math.max(0, (next - phases.strike) * 0.68));
    if (strike) {
      this.mark("strike");
      this.attack();
    }
  }
  stepTo(index: number) {
    return this.seek(knots[clamp(index, 0, knots.length - 1)], true);
  }
  // Called before mirror and main draws in the same frame. Even if input
  // timing falls between refreshes, the strike gets a real contact frame.
  tick() {
    if (!this.running) return false;
    const now = this.now(),
      table = times[this.rate];
    let t = now - this.origin;
    if (this.manualHold && t >= table[5] && this.p <= phases.held) {
      if (this.pressed) {
        t = table[5];
        this.state = "holding";
      } else if (this.state === "playing") {
        this.origin = now - releaseAt[this.rate];
        t = releaseAt[this.rate];
        this.manualHold = false;
      }
    }
    let p = phaseAt(t, this.rate);
    const hit = this.pending && p >= phases.strike;
    if (hit) {
      p = phases.strike;
      this.pending = false;
      this.impactTime = now;
    }
    if (this.reduced) p = knots[current(p)];
    const elapsed =
      p < phases.strike || this.reduced
        ? 0
        : Math.max(0, (now - this.impactTime) / 1000);
    const seat = p >= phases.damped && this.p < phases.damped;
    if (seat) p = phases.damped;
    if (p === 1) {
      this.running = false;
      this.state = "idle";
    }
    this.paint(p, elapsed, false);
    if (hit) {
      this.mark("strike");
      this.attack();
    }
    if (seat) {
      this.mark("seated");
      this.silence();
    }
    if (!this.running) this.mark("end");
    return (
      this.running &&
      (this.state !== "holding" || (!this.reduced && elapsed < 4))
    );
  }
}
