import "./local.css";
import { Bank, zone, voices } from "./bank";
import meter from "./meter.js?raw";
import { Piano, key } from "../jouer/piano";

const refs = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-ref]"),
);
const codec = document.getElementById("codec") as HTMLSelectElement;
const status = document.getElementById("status") as HTMLElement;
type Row = {
  n: number;
  format: string;
  t: number;
  impact: number;
  submitted?: number;
  signal?: number;
  output?: number;
  scheduled: number;
  root: number;
  speed: number;
  cold: boolean;
  ready: number;
};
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
export class LocalPiano extends Piano {
  ctx?: AudioContext;
  bus?: GainNode;
  ready?: Promise<void>;
  generation = 0;
  enabled = false;
  epoch = 0;
  tickets = new Map<number, number>();
  peakVoices = 0;
  retired = 0;
  bank = new Bank(
    (b) => [...this.active.keys()].some((s) => s.buffer === b),
    (b) => {
      for (const source of this.active.keys())
        if (source.buffer === b) this.retire(source);
    },
  );
  get buffers() {
    return this.bank.buffers;
  }
  retire(source: AudioBufferSourceNode) {
    source.stop();
    this.active.delete(source);
    this.retired++;
  }
  active = new Map<
    AudioBufferSourceNode,
    { gain: GainNode; n: number; releasing: boolean }
  >();
  rows: Row[] = [];
  measuring: boolean;
  hz: number;

  starts = 0;
  constructor(
    params: URLSearchParams,
    private refresh: () => void,
  ) {
    super();
    this.measuring = params.has("measure");
    this.hz = this.measuring ? Number(params.get("hz")) : 0;
  }
  frame(paint: () => void) {
    if (this.hz === 30)
      return requestAnimationFrame(() => requestAnimationFrame(paint));
    return requestAnimationFrame(paint);
  }
  bind(
    stop: () => void,
    play: (owner: string, n: number) => void,
    release: (owner: string) => void,
    focus: (n: number) => void,
  ) {
    codec.value = "";
    codec.onchange = () => {
      const format = codec.value;
      stop();
      codec.value = format;
      void this.load(format);
    };
    for (let n = 21; n <= 108; n += 3)
      document.querySelectorAll("#mini i")[n - 21].classList.add("take");
    for (const button of refs) {
      const n = Number(button.dataset.ref);

      button.onpointerdown = (e) => {
        if (e.button !== 0) return;
        button.setPointerCapture(e.pointerId);
        focus(n);
        play(`ref${e.pointerId}`, n);
      };
      button.onlostpointercapture = (e) => release(`ref${e.pointerId}`);
      button.onclick = (e) => {
        if (e.detail) return;
        focus(n);
        const id = `assistRef${performance.now()}`;
        play(id, n);
        setTimeout(() => release(id), 350);
      };
    }
  }
  async load(format: string) {
    const generation = ++this.generation;
    this.enabled = false;
    this.bank.clear();
    if (!format) {
      status.textContent = "Son coupé · 88 touches visuelles";
      return;
    }
    status.textContent = "Préparation des quatre repères…";
    try {
      this.ctx ??= new AudioContext({
        sampleRate: 48000,
        latencyHint: "interactive",
      });
      const ctx = this.ctx;
      await ctx.resume();
      if (!this.bus) {
        this.bus = ctx.createGain();
        this.bus.gain.value = this.measuring ? 0 : 0.18;
        this.bus.connect(ctx.destination);
        if (this.measuring) {
          const url = URL.createObjectURL(
            new Blob([meter], { type: "text/javascript" }),
          );
          this.ready = ctx.audioWorklet
            .addModule(url)
            .finally(() => URL.revokeObjectURL(url));
        }
      }
      await this.ready;
      if (generation !== this.generation) return;
      await Promise.all(
        [21, 48, 60, 81].map((n) => this.bank.load(ctx, n, format)),
      );
      if (generation !== this.generation) return;
      this.enabled = true;
      status.textContent =
        "88 touches · 30 prises · 58 transpositions · aigu corrigé";
    } catch (error) {
      console.error(error);
      if (generation !== this.generation) return;
      this.bank.clear();
      codec.value = "";
      status.textContent = "Son indisponible · essayez un autre format";
    }
  }
  travel = new Map<number, number>();
  override pose(n: number, t: number, reduced = false) {
    // Each overlapping attack keeps its own hammer travel time.
    this.delay = this.travel.get(n) ?? 0;
    return super.pose(n, t, reduced);
  }
  override down(owner: string, n: number, t: number) {
    const { root, offset } = zone(n);
    const buffer = this.enabled ? this.bank.get(root) : undefined;
    this.delay = 0;
    const hit = super.down(owner, n, t);
    if (hit === undefined || !this.enabled || !this.ctx) return hit;
    const ticket = this.strikes;
    this.tickets.set(n, ticket);
    const label =
      root === 108
        ? n === 107
          ? "Si7 · depuis Do8 (−162 cents)"
          : "Do8 · prise corrigée (−62 cents)"
        : `${key(n).name} · ${offset ? `depuis ${key(root).name} (${offset > 0 ? "+1" : "−1"} demi-ton)` : "prise originale"}`;
    status.textContent = label;
    if (buffer) return this.sound(n, t, buffer, false);
    // Keep the key down immediately but wait for decoded PCM before hammer travel.
    this.hits.delete(n);
    const epoch = this.epoch;
    status.textContent = `${label} · chargement…`;
    void this.bank
      .load(this.ctx, root, codec.value)
      .then((b) => {
        if (!b || epoch !== this.epoch || this.tickets.get(n) !== ticket)
          return;
        if (this.last === n) status.textContent = label;
        if (
          !this.pressed(n) &&
          !this.pedals.size &&
          performance.now() - t > 180
        )
          return;
        this.sound(n, t, b, true);
        this.releaseFree();
        this.refresh();
      })
      .catch(() => {
        if (epoch === this.epoch)
          status.textContent =
            "Prise indisponible · réessayez ou changez de format";
      });
    return;
  }
  sound(n: number, t: number, buffer: AudioBuffer, cold: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.bus) return;
    const ready = performance.now();
    const when = ctx.currentTime;
    const { root, rate } = zone(n);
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
    let detector: AudioWorkletNode | undefined;
    if (this.measuring) {
      const row: Row = {
        n,
        format: codec.value,
        t,
        impact,
        scheduled: when,
        ready,
        root,
        speed: source.playbackRate.value,
        cold,
      };
      this.rows.push(row);
      detector = new AudioWorkletNode(ctx, "meter", {
        outputChannelCount: [2],
      });
      detector.port.onmessage = (e) => {
        row.signal = e.data;
        row.output = outputAt(ctx, e.data);
      };
      gain.connect(detector).connect(this.bus);
    } else gain.connect(this.bus);
    if (this.active.size >= voices) {
      const list = [...this.active.entries()];
      const [oldest] =
        list.find(([, v]) => v.releasing) ??
        list.find(([, v]) => !this.pressed(v.n)) ??
        list[0];
      this.retire(oldest);
    }
    this.peakVoices = Math.max(this.peakVoices, this.active.size + 1);
    this.active.set(source, { gain, n, releasing: false });
    source.onended = () => {
      this.active.delete(source);
      source.disconnect();
      gain.disconnect();
      detector?.port.postMessage("done");
      detector?.disconnect();
    };
    source.start(when);
    this.starts++;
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
    if (this.enabled)
      status.textContent =
        "88 touches · 30 prises · 58 transpositions · aigu corrigé";
    if (codec.value && !this.enabled) {
      this.bank.clear();
      this.generation++;
      codec.value = "";
      status.textContent = "Préparation annulée";
    }
    for (const source of this.active.keys()) source.stop();
    this.active.clear();
  }
  rate = 60;
  lastDraw = 0;
  observe(poses: { hammer: number }[], done: number) {
    const dt = done - this.lastDraw;
    if (dt > 12 && dt < 40) this.rate = 0.75 * this.rate + (0.25 * 1000) / dt;
    this.lastDraw = done;
    for (const b of refs)
      b.setAttribute(
        "aria-pressed",
        String(this.pressed(Number(b.dataset.ref))),
      );
    if (!this.measuring) return;
    for (const row of this.rows) {
      if (
        !row.submitted &&
        this.hits.get(row.n) === row.impact &&
        poses[row.n - 21].hammer === 1
      )
        row.submitted = done;
    }
  }
}
