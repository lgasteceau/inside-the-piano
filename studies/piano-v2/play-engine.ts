import { Chords } from "./play-chords";
import { cancelTransfers } from "./play-fetch";
import { Bank, zone, voices } from "../clavier88/bank";
import { Piano, key } from "../jouer/piano";
const button = document.getElementById("sound") as HTMLButtonElement;
const status = document.getElementById("audio-state") as HTMLElement;
function outputAt(ctx: AudioContext, when: number) {
  const stamp = ctx.getOutputTimestamp?.();
  if (
    !stamp?.contextTime ||
    !stamp.performanceTime ||
    Math.abs(performance.now() - stamp.performanceTime) > 500
  )
    return;
  return stamp.performanceTime + (when - stamp.contextTime) * 1000;
}
export class PlayEngine extends Piano {
  ctx?: AudioContext;
  bus?: GainNode;

  generation = 0;
  enabled = false;
  private activation?: Promise<void>;
  private chords = new Chords(
    async (n) => {
      const ctx = this.ctx;
      if (!ctx) return;
      // A held key struck during the initial Do4 load must not be lost.
      await Promise.all([
        this.activation,
        this.bank.load(ctx, zone(n).root, "m4a"),
      ]);
    },
    (notes) => this.attack(notes),
    (message) => {
      status.textContent = message;
    },
  );
  tickets = new Map<number, number>();

  bank = new Bank(
    (b) => [...this.active.keys()].some((s) => s.buffer === b),
    (b) => {
      for (const source of this.active.keys())
        if (source.buffer === b) this.retire(source);
    },
  );
  retire(source: AudioBufferSourceNode) {
    source.stop();
    source.disconnect();
    this.active.get(source)?.gain.disconnect();
    source.onended = null;
    this.active.delete(source);
  }
  active = new Map<
    AudioBufferSourceNode,
    { gain: GainNode; n: number; releasing: boolean }
  >();

  loading = false;
  constructor(private refresh: () => void) {
    super();
  }
  bind(stop: () => void) {
    button.onclick = () => {
      const active = this.loading || this.enabled;
      stop();
      if (!active) this.activation = this.activate();
      else if (this.enabled) this.mute();
    };
    window.addEventListener("pagehide", () => {
      stop();
      this.mute();
    });
  }
  mute() {
    this.generation++;
    this.enabled = this.loading = false;
    this.activation = undefined;
    this.chords.clear();
    this.bank.clear();
    cancelTransfers();
    this.bus?.disconnect();
    this.bus = undefined;
    void this.ctx?.close();
    this.ctx = undefined;
    button.textContent = "Activer le son";
    button.setAttribute("aria-pressed", "false");
    status.textContent = "";
  }
  async activate() {
    const generation = ++this.generation;
    this.loading = true;
    button.textContent = "Annuler";
    status.textContent = "Préparation du son…";
    try {
      this.ctx ??= new AudioContext({
        sampleRate: 48000,
        latencyHint: "interactive",
      });
      const ctx = this.ctx;
      await ctx.resume();
      if (generation !== this.generation) return;
      if (!this.bus) {
        this.bus = ctx.createGain();
        this.bus.gain.value = 0.18;
        this.bus.connect(ctx.destination);
      }
      await this.bank.load(ctx, 60, "m4a");
      if (generation !== this.generation) return;
      this.loading = false;
      this.enabled = true;
      button.textContent = "Couper le son";
      button.setAttribute("aria-pressed", "true");
      status.textContent = "";
      this.chords.progress();
    } catch {
      if (generation !== this.generation) return;
      this.mute();
      status.textContent = "Son indisponible. Le clavier reste utilisable.";
    }
  }
  travel = new Map<number, number>();
  override pose(n: number, t: number, reduced = false) {
    // Each overlapping attack keeps its own hammer travel time.
    this.delay = this.travel.get(n) ?? 0;
    return super.pose(n, t, reduced);
  }
  override down(owner: string, n: number, t: number) {
    const { root } = zone(n);

    this.delay = 0;
    const hit = super.down(owner, n, t);
    if (hit === undefined || !(this.enabled || this.loading) || !this.ctx)
      return hit;
    const ticket = this.strikes;
    this.tickets.set(n, ticket);
    this.hits.delete(n);
    this.chords.add(n, t, this.enabled && this.bank.buffers.has(root));
    return;
  }
  private attack(notes: number[]) {
    const ctx = this.ctx;
    if (!this.enabled || !ctx || !this.bus) return;
    const ready = performance.now();
    // Two 128-frame quanta leave time to enqueue all members of a chord.
    const when =
      ctx.currentTime + (notes.length > 1 ? 256 / ctx.sampleRate : 0);
    const estimate = outputAt(ctx, when);
    const delay = Math.max(
      1,
      Math.min(60, (estimate ?? ready + 32) - ready + 4 - 500 / this.rate),
    );
    const impact = ready + delay;
    for (const n of notes) {
      this.travel.set(n, delay);
      this.hits.set(n, impact);
      const voice = this.voices.find((v) => v.id === this.tickets.get(n));
      if (voice) voice.impact = impact;
      const buffer = this.bank.get(zone(n).root);
      if (buffer) this.sound(ctx, this.bus, n, buffer, when);
      else status.textContent = "Note indisponible. Réessayez.";
    }
    this.releaseFree();
    this.refresh();
  }
  private sound(
    ctx: AudioContext,
    bus: GainNode,
    n: number,
    buffer: AudioBuffer,
    when: number,
  ) {
    const { rate } = zone(n);
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(gain);
    gain.connect(bus);
    if (this.active.size >= voices) {
      const list = [...this.active.entries()];
      const [oldest] =
        list.find(([, v]) => v.releasing) ??
        list.find(([, v]) => !this.pressed(v.n)) ??
        list[0];
      this.retire(oldest);
    }

    this.active.set(source, { gain, n, releasing: false });
    source.onended = () => {
      this.active.delete(source);
      source.disconnect();
      gain.disconnect();
    };
    source.start(when);
  }
  releaseFree() {
    this.chords.release((n) => this.pressed(n) || this.pedals.size > 0);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const [source, v] of this.active) {
      if (v.releasing || !key(v.n).fitted || this.lifted(v.n)) continue;
      v.releasing = true;
      v.gain.gain.setValueAtTime(1, t);
      v.gain.gain.linearRampToValueAtTime(0, t + 0.09);
      source.stop(t + 0.09);
    }
  }
  override up(owner: string, t: number) {
    super.up(owner, t);
    this.releaseFree();
  }
  override pedal(owner: string, on: boolean, t: number) {
    super.pedal(owner, on, t);
    this.releaseFree();
  }
  override stop() {
    super.stop();
    this.chords.clear();
    // Invalidate queued decodes without discarding already warm samples.
    this.bank.epoch++;
    this.bank.pending.clear();
    cancelTransfers();
    this.tickets.clear();
    this.travel.clear();
    if (this.loading) this.mute();
    for (const source of this.active.keys()) this.retire(source);
    status.textContent = "";
  }
  rate = 60;
  lastDraw = 0;
  observe(done: number) {
    const dt = done - this.lastDraw;
    if (dt > 12 && dt < 40) this.rate = 0.75 * this.rate + (0.25 * 1000) / dt;
    this.lastDraw = done;
  }
}
