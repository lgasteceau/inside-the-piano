export const budget = 64 * 1024 * 1024;
const now = () => performance.now();
const gainFor = (value) => Math.min(1, Math.max(0, value / 100)) * 0.6;
// Départ immédiat à vide. Deux blocs d'avance pour armer plusieurs voix à la même date.
function deadline(ctx, count, quietAt) {
  return Math.max(
    quietAt,
    ctx.currentTime + (count === 1 ? 0 : 256 / ctx.sampleRate),
  );
}

export function estimate(ctx, deadline, requested, onset) {
  const stamp = ctx.getOutputTimestamp?.();
  if (
    !stamp ||
    !(stamp.contextTime > 0 && stamp.performanceTime > 0) ||
    Math.abs(now() - stamp.performanceTime) > 500
  )
    return null;
  const time =
    stamp.performanceTime +
    1000 * (deadline - stamp.contextTime) +
    onset -
    requested;
  return Number.isFinite(time) && time >= 0 ? time : null;
}

export class Player {
  constructor(
    items,
    onChange,
    makeContext = () =>
      new AudioContext({ sampleRate: 48000, latencyHint: "interactive" }),
  ) {
    this.items = items;
    this.onChange = onChange;
    this.makeContext = makeContext;
    this.level = 55;
    this.voices = new Set();
    this.cache = new Map();
    this.loads = new Map();
    this.count = 0;
    this.quietAt = 0;
    this.job = null;
    this.last = null;
    this.error = "";
    this.ready = [];
  }
  get bytes() {
    return [...this.cache.values()].reduce(
      (acc, b) => acc + b.length * b.numberOfChannels * 4,
      0,
    );
  }
  get busy() {
    return !!this.job || this.voices.size > 0;
  }
  context() {
    if (!this.ctx || this.ctx.state === "closed") {
      const ctx = this.makeContext();
      this.quietAt = 0;
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = gainFor(this.level);
      this.master.connect(ctx.destination);
      // Changement de sortie signalé par le navigateur, sans demander d'accès
      // au microphone ni énumérer les périphériques personnels.
      ctx.addEventListener("sinkchange", () => {
        if (this.ctx === ctx && this.busy) this.stop();
      });
      ctx.onstatechange = () => {
        if (this.ctx !== ctx) return;
        if (
          ctx.state === "interrupted" ||
          ctx.state === "closed" ||
          (ctx.state === "suspended" && this.voices.size)
        )
          this.stop();
      };
    }
    return this.ctx;
  }
  volume(value) {
    this.level = value;
    if (this.master)
      this.master.gain.setTargetAtTime(
        gainFor(value),
        this.ctx.currentTime,
        0.005,
      );
    if (!value) this.stop();
  }
  stop(notify = true) {
    this.job?.controller.abort();
    this.job = null;
    this.ready = [];
    this.error = "";
    const t = this.ctx?.currentTime;
    for (const voice of this.voices) {
      // Si la frappe est encore en attente, elle ne doit jamais commencer.
      const end =
        t < voice.when || this.ctx.state !== "running" ? t : t + 0.004;
      this.quietAt = Math.max(this.quietAt, end);
      voice.gain.gain.cancelScheduledValues(t);
      voice.gain.gain.setValueAtTime(end === t ? 0 : 1, t);
      voice.gain.gain.linearRampToValueAtTime(0, end);
      voice.node.stop(end);
    }
    this.voices.clear();
    if (notify) this.onChange();
  }
  release() {
    this.stop(false);
    this.cache.clear();
    this.loads.clear();
    this.last = null;
    this.onChange();
  }
  async load(id, job) {
    const cached = this.cache.get(id);
    if (cached) {
      this.cache.delete(id);
      this.cache.set(id, cached);
      return cached;
    }
    const { file, bytes } = this.items.get(id);
    const signal = job.controller.signal;
    const start = now();
    const res = await fetch(`/prises/${file}`, { signal });
    if (!res.ok)
      throw Error(
        "Fichier indisponible. Vérifiez la copie locale puis réessayez.",
      );
    const raw = await res.arrayBuffer();
    const received = now();
    if (raw.byteLength !== bytes)
      throw Error("Fichier incomplet. Vérifiez la copie locale.");
    signal.throwIfAborted();
    const buffer = await this.ctx.decodeAudioData(raw);
    signal.throwIfAborted();
    if (buffer.numberOfChannels !== 2 || !buffer.length)
      throw Error("Prise stéréo illisible.");
    const size = buffer.length * buffer.numberOfChannels * 4;
    for (const key of this.cache.keys()) {
      if (this.bytes + size <= budget) break;
      if (!job.ids.includes(key)) this.cache.delete(key);
    }
    if (this.bytes + size > budget)
      throw Error("Mémoire insuffisante. Libérez les prises puis réessayez.");
    this.cache.set(id, buffer);
    this.loads.set(id, {
      transfer: received - start,
      decode: now() - received,
      pcm: size,
      frames: buffer.length,
    });
    this.count += bytes;
    if (job.ids.length > 1) this.onChange();
    return buffer;
  }
  async request(ids, play = true) {
    if (
      !ids.length ||
      ids.length > 4 ||
      new Set(ids).size !== ids.length ||
      ids.some((id) => !this.items.has(id))
    )
      return;
    if (play && this.level === 0) {
      this.error = "Volume à zéro. Relevez le volume pour écouter.";
      this.onChange();
      return;
    }
    if (
      this.job &&
      play === this.job.play &&
      ids.join() === this.job.ids.join()
    )
      return;
    this.stop(false);
    const job = {
      ids,
      play,
      controller: new AbortController(),
      requested: now(),
      cold: ids.filter((id) => !this.cache.has(id)),
    };
    this.job = job;
    this.last = null;
    this.onChange();
    try {
      const ctx = this.context();
      // Activation dans le geste, avant tout await. Le décodage reste utilisable en silence.
      const resume =
        play && ctx.state !== "running" ? ctx.resume() : Promise.resolve();
      const buffers = [];
      let cursor = 0;
      const worker = async () => {
        while (cursor < ids.length) {
          const index = cursor++;
          job.controller.signal.throwIfAborted();
          buffers[index] = await this.load(ids[index], job);
        }
      };
      const timeout = setTimeout(() => {
        if (this.job !== job) return;
        this.stop(false);
        this.error =
          "Préparation interrompue. Touchez de nouveau la note pour réessayer.";
        this.onChange();
      }, 15000);
      try {
        await Promise.all([resume, worker(), worker()]);
      } finally {
        clearTimeout(timeout);
      }
      if (this.job !== job) return;
      const prepared = now() - job.requested;
      this.job = null;
      this.ready = ids;
      const last = { ids, prepared, cold: job.cold, estimated: null, play };
      this.last = last;
      if (play) {
        if (ctx.state !== "running")
          throw Error("Audio suspendu. Touchez de nouveau la note.");
        const when = deadline(ctx, ids.length, this.quietAt);
        const onset = Math.min(
          ...ids.map((id) => this.items.get(id).analysis.onset45),
        );
        last.when = when;
        last.duration = Math.max(...buffers.map((b) => b.duration));
        last.estimated = estimate(ctx, when, job.requested, onset);
        for (let i = 0; i < buffers.length; i++) {
          const node = ctx.createBufferSource();
          node.buffer = buffers[i];
          node.playbackRate.value = 1;
          const gain = ctx.createGain();
          node.connect(gain);
          gain.connect(this.master);
          const voice = { node, gain, when, id: ids[i] };
          node.onended = () => {
            node.disconnect();
            gain.disconnect();
            if (this.voices.delete(voice)) this.onChange();
          };
          node.start(when);
          this.voices.add(voice);
        }
        // Un premier horodatage peut encore être nul au réveil du périphérique.
        if (last.estimated === null)
          setTimeout(() => {
            if (this.last !== last || !this.voices.size) return;
            last.estimated = estimate(ctx, when, job.requested, onset);
            this.onChange();
          }, 120);
      }
    } catch (error) {
      if (job.controller.signal.aborted) return;
      this.stop(false);
      this.error =
        error.name === "EncodingError" || error.name === "NotSupportedError"
          ? "Format non décodé. Essayez le FLAC ou un autre navigateur."
          : error.message?.startsWith("Fichier")
            ? error.message
            : "Lecture impossible. Vérifiez l’accès au son puis réessayez.";
    }
    this.onChange();
  }
}
