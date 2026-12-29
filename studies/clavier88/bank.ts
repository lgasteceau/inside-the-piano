export const limit = 64 * 1024 * 1024;
export const voices = 16;
export function zone(n: number) {
  if (!Number.isInteger(n) || n < 21 || n > 108) throw RangeError(String(n));
  const root = Math.round(n / 3) * 3;
  // C8 v8 peaks near +100 cents. Match A7 (+38) across the last boundary.
  const fine = root === 108 ? -62 : 0;
  return {
    root,
    offset: n - root,
    fine,
    rate: 2 ** ((100 * (n - root) + fine) / 1200),
  };
}
export const size = (b: AudioBuffer) => b.length * b.numberOfChannels * 4;

// A classic script carries just one base64 string, including on file://.
// The builder checks the entire wrapper and the decoded bytes before use.
async function decode(ctx: AudioContext, root: number, format: string) {
  const script = document.createElement("script") as HTMLScriptElement & {
    packet?: string;
  };
  script.src = `notes/${root}-${format}.js`;
  try {
    await new Promise<void>((ok, fail) => {
      script.onload = () => ok();
      script.onerror = () => fail(Error("Prise inaccessible"));
      document.head.append(script);
    });
    if (!script.packet) throw Error("Prise vide");
    const unpack = (
      Uint8Array as typeof Uint8Array & {
        fromBase64?: (s: string) => Uint8Array<ArrayBuffer>;
      }
    ).fromBase64;
    const bytes = unpack
      ? unpack(script.packet)
      : Uint8Array.from(atob(script.packet), (c) => c.charCodeAt(0));
    return await ctx.decodeAudioData(bytes.buffer);
  } finally {
    delete script.packet;
    script.remove();
  }
}

export class Bank {
  buffers = new Map<number, AudioBuffer>();
  pending = new Map<number, Promise<AudioBuffer | undefined>>();
  peak = 0;
  bytes = 0;
  reads = 0;
  evictions = 0;
  epoch = 0;
  private lanes = [Promise.resolve(), Promise.resolve()];
  private lane = 0;
  constructor(
    private used: (b: AudioBuffer) => boolean,
    private retire: (b: AudioBuffer) => void,
  ) {}
  clear() {
    this.epoch++;
    this.pending.clear();
    this.buffers.clear();
    this.bytes = 0;
  }
  get(root: number) {
    const b = this.buffers.get(root);
    if (b) {
      this.buffers.delete(root);
      this.buffers.set(root, b);
    }
    return b;
  }
  load(ctx: AudioContext, root: number, format: string) {
    const cached = this.get(root);
    if (cached) return Promise.resolve(cached);
    const same = this.pending.get(root);
    if (same) return same;
    const epoch = this.epoch;
    const i = this.lane++ % 2;
    const job = this.lanes[i]
      .then(async () => {
        if (epoch !== this.epoch) return;
        this.reads++;
        const b = await decode(ctx, root, format);
        if (epoch !== this.epoch) return;
        if (size(b) > limit) throw Error("Capacité dépassée");
        while (this.bytes + size(b) > limit) {
          const list = [...this.buffers.entries()];
          const [id, victim] =
            list.find(([, old]) => !this.used(old)) ?? list[0];
          this.retire(victim);
          this.buffers.delete(id);
          this.bytes -= size(victim);
          this.evictions++;
        }
        this.buffers.set(root, b);
        this.bytes += size(b);
        this.peak = Math.max(this.peak, this.bytes);
        return b;
      })
      .finally(() => {
        if (epoch === this.epoch) this.pending.delete(root);
      });
    this.lanes[i] = job.then(
      () => {},
      () => {},
    );
    this.pending.set(root, job);
    return job;
  }
}
