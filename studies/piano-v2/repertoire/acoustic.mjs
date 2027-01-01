import { maxLead, onset, placement } from "./onset.mjs";
import { zone, voices } from "../../clavier88/bank";
import { cancelTransfers } from "../play-fetch";

// Values in the score are milliseconds. Web Audio deadlines are seconds.
export class Acoustic {
  token = 0;
  live = new Set();
  history = new Map();

  peak = 0;
  lengths = new Map();
  pending = false;
  error = "";
  constructor(engine, wake) {
    this.engine = engine;
    this.wake = wake;
  }
  now() {
    const ctx = this.engine.ctx;
    if (!ctx) return 0;
    const s = ctx.getOutputTimestamp?.(),
      now = performance.now();
    if (
      s?.contextTime &&
      s.performanceTime &&
      Math.abs(now - s.performanceTime) < 500
    )
      return Math.min(
        ctx.currentTime * 1000,
        s.contextTime * 1000 + now - s.performanceTime,
      );

    return (
      (ctx.currentTime - (ctx.outputLatency || 0) - (ctx.baseLatency || 0)) *
      1000
    );
  }
  sample(c) {
    if (!c.running) return c.base;
    const now = Math.max(this.previous, this.now(), c.anchor);
    this.previous = now;
    const t = c.position(now);
    if (!c.running) clearInterval(this.timer);
    return t;
  }
  // Real elapsed time survives speed changes. Each incoming loop reconstructs
  // earlier holds as if the selected speed had applied from the beginning.
  age(event, position, speed, history) {
    const old = history.get(event);
    return old
      ? old.age + (position - old.position) / speed
      : (position - event.at) / speed;
  }
  pause(c, reset = false) {
    this.token++;
    clearInterval(this.timer);
    if (c?.running) {
      const t = this.sample(c);
      if (!reset && c.running) {
        const elapsed = c.elapsed(this.previous);
        const wrapped = c.wraps > 0;
        const past = wrapped ? new Map() : this.history;
        const history = new Map();
        const since = (position) =>
          this.previous - c.deadline(elapsed - (t - position));
        for (const e of c.score.events) {
          if (e.at >= t) break;
          const old = past.get(e);
          const wall = this.previous - c.anchor;
          history.set(e, {
            position: t,
            age: old ? old.age + wall : since(e.at),
            released:
              old?.released != null
                ? old.released + wall
                : e.release <= t
                  ? since(e.release)
                  : null,
          });
        }
        this.history = history;
      }
      c.seek(t);
    }
    if (reset) this.history.clear();
    if (this.pending || this.fetching) {
      this.fetching = false;
      this.engine.bank.epoch++;
      this.engine.bank.pending.clear();
      cancelTransfers();
      if (this.engine.loading) this.engine.mute();
    }
    this.engine.bank.pinned = new Set();
    this.pending = false;
    this.error = "";
    for (const v of this.live) {
      const now = v.source.context.currentTime;
      const param = v.gain.gain;
      if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
      else {
        const level = param.value;
        param.cancelScheduledValues(now);
        param.setValueAtTime(level, now);
      }
      param.linearRampToValueAtTime(0, now + 0.006);
      v.source.stop(now + 0.006);
    }
    this.live.clear();
    this.wake();
  }
  fail(c, error) {
    this.pause(c);
    this.error = error.message || "Son indisponible";
    this.wake();
  }
  async start(c) {
    if (c.running || this.pending) return;
    if (c.base === c.to) {
      c.seek(c.from);
      this.history.clear();
    }
    this.previous = 0;
    this.error = "";
    const id = ++this.token,
      engine = this.engine;
    this.pending = true;
    this.wake();
    try {
      if (!engine.enabled) await engine.activate();
      if (id !== this.token) return;
      const ctx = engine.ctx;
      if (!engine.enabled || !ctx) throw Error("Son indisponible");
      if (ctx.state !== "running") await ctx.resume();
      if (id !== this.token) return;
      ctx.onstatechange = () => {
        if (id === this.token && ctx.state !== "running") this.pause(c);
      };

      this.cycle = 0;
      this.next = [];
      this.enqueue(c);
      if (c.loop && this.boundary < 4) this.enqueue(c);
      await this.prefetch(0, id);
      if (id !== this.token) return;
      this.pending = false;
      c.play(ctx.currentTime * 1000 + 100);
      this.cycle = 0;
      this.next = [];
      this.enqueue(c);
      this.pump(c);
      this.timer = setInterval(() => {
        if (id !== this.token) return;
        try {
          this.pump(c);
        } catch (e) {
          this.fail(c, e);
        }
      }, 25);
      this.wake();
    } catch (error) {
      if (id === this.token) this.fail(c, error);
    }
  }
  async prefetch(now, id) {
    const { ctx, bank } = this.engine;
    const roots = new Set();
    for (const job of this.next) {
      if (job.when > now + 4) break;
      const { root, rate } = zone(job.event.n);
      if ((job.age * rate) / 1000 < (this.lengths.get(root) ?? Infinity))
        roots.add(root);
    }
    bank.pinned = new Set([...this.live].map((v) => v.source.buffer));
    for (const r of roots)
      if (bank.buffers.has(r)) bank.pinned.add(bank.buffers.get(r));
    const missing = [...roots].filter((r) => !bank.buffers.has(r));
    if (!missing.length) return;
    this.fetching = true;
    try {
      await Promise.all(
        missing.map(async (r) => {
          const buf = await bank.load(ctx, r, "m4a");
          if (id !== this.token) return;
          if (!buf) throw Error("Prise absente");
          bank.pinned.add(buf);
          this.lengths.set(r, buf.duration);
        }),
      );
      if (id === this.token && ![...roots].every((r) => bank.buffers.has(r)))
        throw Error("Fenêtre PCM saturée");
    } finally {
      if (id === this.token) this.fetching = false;
    }
  }
  enqueue(c) {
    const turn = this.cycle++;
    const start = turn ? c.from : c.base;
    const offset = turn ? c.to - c.base + (turn - 1) * (c.to - c.from) : 0;
    // Prefetch uses a relative timeline before the audio anchor is known.
    const at = (delta) =>
      (c.running ? c.deadline(offset + delta) : (offset + delta) / c.speed) /
      1000;
    const origin = at(0);
    const history = turn ? new Map() : this.history;
    this.boundary = at(c.to - start);
    for (const event of c.score.events) {
      if (event.at >= c.to) break;
      const age = Math.max(0, this.age(event, start, c.speed, history));
      const damp =
        event.release < start
          ? origin -
            (history.get(event)?.released ??
              (start - event.release) / c.speed) /
              1000
          : at(event.release - start);
      if (damp + 0.09 <= origin) continue;
      this.next.push({
        event,
        turn,
        age,
        when: at(Math.max(0, event.at - start)),
        damp,
        limit: this.boundary,
      });
    }
  }
  repeat(c, loop) {
    c.loop = loop;
    c.turn = 1;
    if (!c.running) return;
    c.originTurn = 1 - c.wraps;
    if (loop) return;
    // The lookahead can already contain the first chord of the following pass.
    // Cancel only later passes. Keep the pedal and every voice of this one.
    this.next = this.next.filter((job) => job.turn <= c.wraps);
    this.cycle = c.wraps + 1;
    this.boundary =
      c.deadline(c.to - c.base + c.wraps * (c.to - c.from)) / 1000;
    for (const voice of this.live) {
      if (voice.turn <= c.wraps) continue;
      voice.source.stop();
      voice.source.disconnect();
      this.live.delete(voice);
    }
  }
  retime(c, speed) {
    // All submitted attacks (including their onset compensation) stay put.
    // Only the queue and the ends of sustained voices change. Never alter pitch.
    const { ctx } = this.engine;
    const pivot = Math.max(
      ctx.currentTime + maxLead + 0.012,
      c.segments.at(-1).time / 1000,
      ...Array.from(this.live, (v) => v.target + 0.007),
    );
    const ratio = c.speed / speed;
    const move = (t) => (t <= pivot ? t : pivot + (t - pivot) * ratio);
    c.retime(pivot * 1000, speed);
    this.boundary = move(this.boundary);
    for (const job of this.next) {
      job.when = move(job.when);
      job.damp = move(job.damp);
      job.limit = move(job.limit);
    }
    for (const voice of this.live) {
      if (voice.damp <= pivot || voice.until <= pivot) continue;
      voice.damp = move(voice.damp);
      voice.limit = move(voice.limit);
      voice.gain.gain.cancelScheduledValues(pivot);
      this.release(voice, pivot);
    }
    this.wake();
  }
  release(voice, attack) {
    const { natural, limit, damp, source, gain } = voice;
    const until = Math.min(limit, damp + 0.09, natural);
    const level = (t) => Math.max(0, Math.min(1, (damp + 0.09 - t) / 0.09));
    const fade = Math.max(attack, Math.min(until - 0.006, damp));
    gain.gain.linearRampToValueAtTime(level(attack), attack);
    gain.gain.setValueAtTime(level(fade), fade);
    gain.gain.linearRampToValueAtTime(0, until);
    voice.until = until;
    source.stop(until);
  }
  pump(c) {
    const now = this.engine.ctx.currentTime;
    if (c.loop && this.boundary <= now + 4) this.enqueue(c);
    const id = this.token;
    if (!this.fetching)
      this.prefetch(now, id).catch((e) => {
        if (id === this.token) this.fail(c, e);
      });
    while (this.next.length && this.next[0].when <= now + 0.2) {
      const when = this.next[0].when;
      if (when < now + 0.003) throw Error("Retard · reprendre");
      const batch = [];
      while (this.next[0]?.when === when) {
        const job = this.next.shift();
        const { root, rate } = zone(job.event.n);
        if ((job.age * rate) / 1000 >= (this.lengths.get(root) ?? Infinity))
          continue;
        if (!this.engine.bank.buffers.has(root)) throw Error("Prise absente");
        const buffer = this.engine.bank.buffers.get(root);
        const lead = onset(buffer, rate);
        const times = placement(
          when,
          job.age,
          lead,
          rate,
          this.engine.ctx.sampleRate,
        );
        if (times.offset >= buffer.duration) continue;
        if (times.when < this.engine.ctx.currentTime + 0.003)
          throw Error("Retard · reprendre");
        batch.push({ ...job, target: job.when, ...times, lead });
      }
      // Reject a whole onset before starting any member of an incomplete chord.
      if (this.live.size + batch.length > voices) throw Error("Limite de voix");
      for (const job of batch) this.schedule(job);
    }
  }
  schedule({ event, age, when, damp, limit, offset, target, turn }) {
    const { ctx, bank, bus } = this.engine;
    const { root, rate } = zone(event.n);
    const buffer = bank.get(root);
    if (offset >= (this.lengths.get(root) ?? Infinity)) return;
    if (!buffer) throw Error("Prise absente");
    if (offset >= buffer.duration) return;
    if (this.live.size >= voices) throw Error("Limite de voix");
    const natural = when + (buffer.duration - offset) / rate;
    const until = Math.min(limit, damp + 0.09, natural);
    if (until <= when) return;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const levelNode = ctx.createGain();
    levelNode.gain.value = event.gain;
    source.connect(gain).connect(levelNode).connect(bus);
    const attack = age ? Math.min(when + 0.006, until) : when;
    gain.gain.setValueAtTime(age ? 0 : 1, when);
    const voice = { source, gain, target, damp, limit, natural, turn };
    this.live.add(voice);
    this.peak = Math.max(this.peak, this.live.size);
    source.onended = () => {
      this.live.delete(voice);
      source.disconnect();
      gain.disconnect();
      levelNode.disconnect();
    };
    source.start(when, offset);
    this.release(voice, attack);
  }
}
