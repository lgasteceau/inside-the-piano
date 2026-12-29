// Equally spaced visual waypoints. No tempo map, score events, or audio.
export const lastMeasure = 25;
export const speeds = [0.5, 0.75, 1];
export const nameOf = (n) => (n === 0 ? "Levée" : `Mesure ${n}`);
export const stepMs = 1400;

export class Cursor {
  // Shared links open on the selected landmark, always paused on the first turn.
  static fromParams(params) {
    const cursor = new Cursor(Number(params.get("mesure")));
    const at = cursor.at;
    cursor.speed(Number(params.get("vitesse")), 0);
    if (
      cursor.range(
        Number(params.get("debut") ?? 0),
        Number(params.get("fin") ?? lastMeasure),
        params.get("boucle") === "1",
      )
    ) {
      if (at >= cursor.first && at <= cursor.last) cursor.seek(at);
    }
    return cursor;
  }
  get query() {
    return {
      mesure: this.at || null,
      debut: this.whole ? null : this.first,
      fin: this.whole ? null : this.last,
      boucle: this.loop ? 1 : null,
      vitesse: this.rate === 1 ? null : this.rate,
    };
  }
  constructor(start = 0) {
    this.at =
      Number.isInteger(start) && start >= 0 && start <= lastMeasure ? start : 0;
    this.first = 0;
    this.last = lastMeasure;
    this.rate = 1;
    this.loop = false;
    this.running = false;
    this.finished = false;
    this.turn = 1;
    this.elapsed = 0;
  }
  get whole() {
    return this.first === 0 && this.last === lastMeasure;
  }
  range(first, last, loop = false) {
    if (
      ![first, last].every(Number.isInteger) ||
      first < 0 ||
      first > last ||
      last > lastMeasure
    )
      return false;
    this.first = first;
    this.last = last;
    this.loop = loop;
    this.seek(first);
    return true;
  }
  seek(n) {
    if (!Number.isInteger(n) || n < 0 || n > lastMeasure) return;
    if (n < this.first || n > this.last) {
      this.first = 0;
      this.last = lastMeasure;
      this.loop = false;
    }
    this.at = n;
    this.running = false;
    this.finished = false;
    this.turn = 1;
    this.elapsed = 0;
  }
  start(now) {
    if (this.finished) this.seek(this.first);
    this.anchor = now;
    this.running = true;
  }
  pause(now) {
    this.tick(now);
    this.running = false;
  }
  speed(rate, now) {
    if (!speeds.includes(rate)) return;
    this.tick(now);
    this.rate = rate;
  }
  tick(now) {
    if (!this.running) return;
    this.elapsed += Math.max(0, now - this.anchor) * this.rate;
    this.anchor = now;
    const steps = Math.floor(this.elapsed / stepMs);
    if (!steps) return;
    this.elapsed %= stepMs;
    const length = this.last - this.first + 1;
    const next = this.at - this.first + steps;
    if (next >= length && !this.loop) {
      this.at = this.last;
      this.running = false;
      this.finished = true;
      return;
    }
    this.turn += Math.floor(next / length);
    this.at = this.first + (next % length);
  }
}
