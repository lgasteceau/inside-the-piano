// Inputs arriving together share one audio deadline, even when only some
// samples are resident. Keep IDs rather than PCM in the waiting queue.
export const groupMs = 10;
const tapMs = 180;
type Strike = {
  n: number;
  t: number;
  released: boolean;
  ready: boolean;
  failed: boolean;
};
type Group = {
  first: number;
  closed: boolean;
  strikes: Strike[];
  timer: number;
};
export class Chords {
  private group?: Group;
  private waiting = new Map<number, Strike>();

  constructor(
    private prepare: (n: number) => Promise<void>,
    private start: (notes: number[]) => void,
    private report: (message: string) => void,
  ) {}

  progress() {
    const remaining = [...this.waiting.values()].filter((s) => !s.ready).length;
    if (!remaining) return;
    const total = this.waiting.size;
    this.report(
      total === 1
        ? "Chargement de la note…"
        : `Préparation de l’accord · ${total - remaining}/${total}`,
    );
  }
  add(n: number, t: number, cached: boolean) {
    let batch = this.group;
    if (!batch || t - batch.first > groupMs) {
      const next: Group = { first: t, closed: false, strikes: [], timer: 0 };
      next.timer = window.setTimeout(() => {
        if (this.group === next) this.group = undefined;
        next.closed = true;
        this.finish(next);
      }, groupMs);
      this.group = batch = next;
    }
    const strike = { n, t, ready: cached, released: false, failed: false };
    batch.strikes.push(strike);
    this.waiting.set(n, strike);
    this.progress();
    if (!cached) {
      const current = batch;
      const complete = (failed: boolean) => {
        strike.failed = failed;
        strike.ready = true;
        this.finish(current);
        this.progress();
      };
      // The bank is read again at dispatch. Missing entries fall back to
      // silent motion in the engine, including a failed network transfer.
      void this.prepare(n).then(
        () => complete(false),
        () => complete(true),
      );
    }
  }

  private finish(batch: Group) {
    if (!batch.closed) return;
    const current = batch.strikes.filter((s) => this.waiting.get(s.n) === s);
    if (!current.length || current.some((s) => !s.ready)) return;
    const now = performance.now();
    const notes = [];
    for (const s of current) {
      this.waiting.delete(s.n);
      if (!s.released || now - s.t <= tapMs) notes.push(s.n);
    }
    if (!this.waiting.size) {
      const late =
        current.length === 1
          ? "Note prête. Rejouez-la pour l’entendre."
          : "Accord prêt. Rejouez-le pour l’entendre.";
      this.report(
        current.some((s) => s.failed)
          ? "Note indisponible. Réessayez."
          : notes.length
            ? ""
            : late,
      );
    }
    if (notes.length) this.start(notes);
  }

  // A later pedal press must never resurrect a discarded tap.
  release(held: (n: number) => boolean) {
    for (const s of this.waiting.values()) if (!held(s.n)) s.released = true;
  }
  clear() {
    if (this.group) clearTimeout(this.group.timer);
    this.group = undefined;
    this.waiting.clear();
  }
}
