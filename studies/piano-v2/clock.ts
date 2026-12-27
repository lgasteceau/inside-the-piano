import { audio, volume } from "./audio";
import {
  type Engine,
  type EventRecord,
  phaseAt,
  type Rate,
  type Run,
  timeAt,
  times,
} from "../grand-key/playback";
import {
  clamp,
  departure,
  note,
  type Pose,
  phases,
  sample,
} from "./regulation";

export type { Engine };

const raised = sample(phases.held);
const knots = [...Object.values(phases), departure].sort((a, b) => a - b);
export const releaseAt = {
  real: timeAt(phases.held, "real"),
  slow: timeAt(phases.held, "slow"),
};
const current = (p: number) =>
  Math.max(
    0,
    knots.findLastIndex((t) => p >= t - 1e-8),
  );
// timeAt is right-continuous at the held pose. A discrete stop shows its
// first instant. While it sounds, interpolate the 135–550 ms plateau.
export const gestureTime = (p: number) =>
  p === phases.held ? times.real[5] : timeAt(p, "real");
export const strikeAt = gestureTime(phases.strike);
export const returnAfterStrike = releaseAt.real - strikeAt;
export const contactAfterStrike = Math.round(
  gestureTime(phases.damped) - strikeAt,
);
export const comparisonMs = 2800;
const progressAtHold = (t: number, rate: Rate) =>
  clamp((t - times[rate][5]) / (releaseAt[rate] - times[rate][5]));
const equivalent = (t: number, p: number, rate: Rate, next: Rate) =>
  p === phases.held
    ? times[next][5] +
      progressAtHold(t, rate) * (releaseAt[next] - times[next][5])
    : timeAt(p, next);

// V2.1 needs a frame barrier for reassembly, an earlier release event and a
// separate view of gesture time. Keep the Do4 transport independent from reference listening.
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
  private holdRatio = 0;
  get milliseconds() {
    return this.p === phases.held
      ? times.real[5] + this.holdRatio * (releaseAt.real - times.real[5])
      : gestureTime(this.p);
  }
  get manual() {
    return this.manualHold && this.pressed && this.live;
  }
  // The key controls the action. The right pedal only overrides the lift.
  pedal = false;
  ringing = false;
  comparison: boolean | null = null;
  // Remember the first control released from a *pair*. A pedal pressed
  // on its own must not be reported as a second way to strike the note.
  firstRelease: "key" | "pedal" | null = null;
  get collectiveLift() {
    return this.pedal ? raised.lifter : 0;
  }
  private impactTime = 0;
  private demo = false;
  get keyDown() {
    return this.manual || (this.live && this.p <= phases.held);
  }
  get vibrates() {
    return this.ringing && this.p >= phases.damped && this.pedal;
  }
  // A returning key must not damp the unison while the foot is down.
  // Both the cutaway and the 3D wires use this phase, not the key angle.
  get wirePhase() {
    return this.pedal && this.ringing && this.p > phases.held
      ? phases.held
      : this.p;
  }
  setPedal(down: boolean) {
    if (this.pedal === down) return;
    if (down) this.firstRelease = null;
    else if (this.manual) this.firstRelease = "pedal";
    this.pedal = down;
    if (down || this.demo || this.comparison === false) this.comparison = null;
    this.demo = false;
    const seat = !down && this.p >= phases.damped && this.ringing;
    if (seat) this.ringing = false;
    this.paint(this.p, this.seconds);
    if (seat) {
      this.mark("seated");
      this.silence();
    }
  }
  async compare(down: boolean) {
    this.reset();
    this.setRate("real");
    this.setPedal(down);
    this.comparison = down;
    this.demo = down;
    await this.play();
  }
  toggleKey() {
    this.demo = false;
    this.comparison = null;
    if (this.manual) this.release();
    else void this.play(true);
  }
  // Only the close-up shows the moving strings. A sleeping overview still
  // needs one wake-up for the automatic pedal release, even in reduced motion.
  get releaseDelay() {
    return this.demo && this.p === 1 && this.vibrates
      ? Math.max(0, this.impactTime + comparisonMs - this.now())
      : null;
  }
  private sustainTail() {
    // The comparison cursor runs independently of the 3D clock.
    if (!this.vibrates) return false;
    const elapsed = (this.now() - this.impactTime) / 1000;
    if (this.demo && elapsed >= comparisonMs / 1000) {
      this.demo = false;
      this.setPedal(false);
      return false;
    }
    if (!this.reduced) this.paint(this.p, elapsed, false);
    return this.demo || (!this.reduced && elapsed < 4);
  }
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
    if (this.pedal) {
      const { under, rod, lifter } = raised;
      if (lifter > this.pose.lifter)
        Object.assign(this.pose, { under, rod, lifter });
    }
    if (p !== phases.held) this.holdRatio = 0;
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
    if (this.running) {
      const t = this.now();
      this.origin = t - equivalent(t - this.origin, this.p, this.rate, rate);
    }
    this.rate = rate;
    this.paint(this.p, this.seconds);
  }
  toggleSound(prepareGesture = true) {
    this.muted = !this.muted;
    if (this.muted) this.silence();
    this.engine.setAudioPreferences({ muted: this.muted, volume });
    if (!this.muted && prepareGesture) {
      const n = this.ticket;
      void this.prepare(n).then(() => {
        if (n === this.ticket) this.paint(this.p, this.seconds);
      });
    }
    this.paint(this.p, this.seconds);
  }
  async play(hold = false, resume = false, assembled?: Promise<void>) {
    const id = ++this.ticket,
      from = resume && this.p < 1 ? this.p : 0;
    this.running = false;
    this.silence();
    this.ringing = false;
    this.firstRelease = null;
    this.manualHold = hold;
    this.pressed = hold;
    this.state = "loading";
    this.paint(from, resume ? this.seconds : 0);
    const loading = this.prepare(id);
    if (assembled) await assembled;
    await loading;
    if (id !== this.ticket) return;
    const t = this.now();
    this.pending = from < phases.strike;
    const at =
      from === phases.held
        ? times[this.rate][5] +
          this.holdRatio * (releaseAt[this.rate] - times[this.rate][5])
        : timeAt(from, this.rate);
    this.origin = t - at;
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
    this.firstRelease = null;
    this.ringing = this.pedal = this.demo = false;
    this.comparison = null;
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
    if (this.pedal) this.firstRelease = "key";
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
    this.holdRatio = 0;
    this.state = "step";
    this.paint(next, Math.max(0, (next - phases.strike) * 0.68));
    if (strike) {
      this.mark("strike");
      this.attack();
    }
  }

  // Called before mirror and main draws in the same frame. Even if input
  // timing falls between refreshes, the strike gets a real contact frame.
  tick() {
    if (!this.running) return this.sustainTail();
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
      // Anchor both presets to the actual strike frame. A slow first draw
      // must not eat into the shared 464 ms before the finger starts back.
      if (this.comparison !== null) this.origin = now - strikeAt;
    }
    if (this.reduced) p = knots[current(p)];
    if (this.demo && p > phases.held) this.firstRelease = "key";
    const elapsed =
      p < phases.strike || this.reduced
        ? 0
        : Math.max(0, (now - this.impactTime) / 1000);
    const seat = p >= phases.damped && this.p < phases.damped;
    if (seat) p = phases.damped;
    this.holdRatio = p === phases.held ? progressAtHold(t, this.rate) : 0;
    if (p === 1) {
      this.running = false;
      this.state = "idle";
    }
    if (hit) this.ringing = true;
    if (seat && !this.pedal) this.ringing = false;
    this.paint(p, elapsed, false);
    if (hit) {
      this.mark("strike");
      this.attack();
    }
    if (seat && !this.pedal) {
      this.mark("seated");
      this.silence();
    }
    if (!this.running) {
      this.mark("end");
      return this.sustainTail();
    }
    return (
      this.running &&
      (this.state !== "holding" || (!this.reduced && elapsed < 4))
    );
  }
}
