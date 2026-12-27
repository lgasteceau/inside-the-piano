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
  epoch = 0;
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
      if (active) this.mute();
      else void this.activate();
    };
    window.addEventListener("pagehide", () => {
      stop();
      this.mute();
      void this.ctx?.close();
      this.ctx = undefined;
      this.bus = undefined;
    });
  }
  mute() {
    this.generation++;
    this.enabled = this.loading = false;
    this.bank.clear();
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
    const buffer = this.enabled ? this.bank.get(root) : undefined;
    this.delay = 0;
    const hit = super.down(owner, n, t);
    if (hit === undefined || !this.enabled || !this.ctx) return hit;
    const ticket = this.strikes;
    this.tickets.set(n, ticket);
    status.textContent = "";
    if (buffer) return this.sound(n, buffer);
    this.hits.delete(n);
    const epoch = this.epoch;
    status.textContent = "Chargement de la note…";
    void this.bank
      .load(this.ctx, root, "m4a")
      .then((b) => {
        if (!b || epoch !== this.epoch || this.tickets.get(n) !== ticket)
          return;
        if (this.last === n) status.textContent = "";
        if (
          !this.pressed(n) &&
          !this.pedals.size &&
          performance.now() - t > 180
        ) {
          if (this.last === n)
            status.textContent = "Note prête. Rejouez-la pour l’entendre.";
          return;
        }
        this.sound(n, b);
        this.releaseFree();
        this.refresh();
      })
      .catch(() => {
        if (epoch !== this.epoch || this.tickets.get(n) !== ticket) return;
        if (this.last === n)
          status.textContent = "Note indisponible. Réessayez.";
        if (this.pressed(n)) {
          this.hits.set(n, performance.now());
          this.refresh();
        }
      });
    return;
  }
  sound(n: number, buffer: AudioBuffer) {
    const ctx = this.ctx;
    if (!ctx || !this.bus) return;
    const ready = performance.now();
    const when = ctx.currentTime;
    const { rate } = zone(n);
    const estimate = outputAt(ctx, when);
    const delay = Math.max(
      1,
      Math.min(60, (estimate ?? ready + 32) - ready + 4 - 500 / this.rate),
    );
    const impact = ready + delay;
    this.travel.set(n, delay);
    this.hits.set(n, impact);
    const voice = this.voices.find((v) => v.id === this.tickets.get(n));
    if (voice) voice.impact = impact;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(gain);
    gain.connect(this.bus);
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

    return impact;
  }
  releaseFree() {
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
    this.epoch++;
    this.tickets.clear();
    if (this.loading) this.mute();
    for (const source of this.active.keys()) source.stop();
    this.active.clear();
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
