import "./local.css";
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
  buffers = new Map<number, AudioBuffer>();
  active = new Map<
    AudioBufferSourceNode,
    { gain: GainNode; n: number; releasing: boolean }
  >();
  rows: Row[] = [];
  measuring: boolean;
  hz: number;

  starts = 0;
  constructor(params: URLSearchParams) {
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
    for (const button of refs) {
      const n = Number(button.dataset.ref);
      document.querySelectorAll("#mini i")[n - 21].classList.add("take");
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
    this.buffers.clear();
    if (!format) {
      status.textContent = "Son coupé · 88 touches visuelles";
      return;
    }
    status.textContent = "Préparation des quatre notes…";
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
      const clips = JSON.parse(
        document.getElementById("clips")?.textContent || "{}",
      );
      const prepared = new Map<number, AudioBuffer>();
      await Promise.all(
        [
          [21, "A0"],
          [48, "C3"],
          [60, "C4"],
          [81, "A5"],
        ].map(async ([n, id]) => {
          const bytes = Uint8Array.from(atob(clips[`${id}-${format}`]), (c) =>
            c.charCodeAt(0),
          );
          prepared.set(Number(n), await ctx.decodeAudioData(bytes.buffer));
        }),
      );
      if (generation !== this.generation) return;
      this.buffers = prepared;
      status.textContent = this.measuring
        ? "Mesure muette"
        : "Quatre notes sonores · 84 touches silencieuses";
    } catch (error) {
      console.error(error);
      if (generation !== this.generation) return;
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
    const buffer = this.buffers.get(n),
      ctx = this.ctx;
    const when = ctx?.currentTime ?? 0;
    // Aim for the nearest frame, using half a frame as anticipation.
    const estimate = ctx && buffer ? outputAt(ctx, when) : undefined;
    const delay = buffer
      ? Math.max(
          1,
          Math.min(60, (estimate ?? t + 32) - t + 4 - 500 / this.rate),
        )
      : 0;
    this.delay = delay;
    const impact = super.down(owner, n, t);
    if (impact !== undefined) this.travel.set(n, delay);
    if (impact === undefined || !buffer || !ctx || !this.bus) return impact;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.connect(gain);
    let detector: AudioWorkletNode | undefined;
    if (this.measuring) {
      const row: Row = { n, format: codec.value, t, impact, scheduled: when };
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
    if (this.active.size >= 32) {
      const oldest = this.active.keys().next().value;
      if (oldest) {
        oldest.stop();
        this.active.delete(oldest);
      }
    }
    this.active.set(source, { gain, n, releasing: false });
    source.onended = () => {
      this.active.delete(source);
      source.disconnect();
      gain.disconnect();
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
    if (codec.value && !this.buffers.size) {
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
