import { Clock, exercise, lastMeasure } from "./score.mjs";
export { lastMeasure };
export const speeds = [0.5, 0.75, 1];
export const nameOf = (n) => (n ? "Mesure " + n : "Levée");

// Turn and position come from the same output timestamp, including after a stall.
class Playback extends Clock {
  turn = 1;
  play(now) {
    this.originTurn = this.turn;
    super.play(now);
  }
  position(now) {
    if (this.running && this.loop)
      this.turn =
        this.originTurn +
        Math.floor(
          (this.base - this.from + (now - this.anchor) * this.speed) /
            (this.to - this.from),
        );
    return super.position(now);
  }
}
export class Cursor {
  constructor(params, audio) {
    this.audio = audio;
    this.choose(params.get("exercice"));
    this.speed(Number(params.get("vitesse")));
    this.range(
      Number(params.get("debut") ?? 0),
      Number(params.get("fin") ?? lastMeasure),
      params.get("boucle") === "1",
    );
    const at = Number(params.get("mesure"));
    if (Number.isInteger(at) && at >= this.first && at <= this.last)
      this.seek(at);
  }
  choose(id) {
    if (this.clock) this.audio.pause(this.clock, true);
    this.id = id === "repetitions" ? id : "accords";
    this.clock = new Playback(exercise(this.id === "repetitions"));
    this.time = 0;
  }
  sample() {
    return (this.time = this.audio.sample(this.clock));
  }
  get at() {
    return Math.min(
      this.last,
      this.clock.score.bounds.findLastIndex((t) => t <= this.time),
    );
  }
  get first() {
    return this.clock.first;
  }
  get last() {
    return this.clock.last;
  }
  get rate() {
    return this.clock.speed;
  }
  get loop() {
    return this.clock.loop;
  }
  get turn() {
    return this.clock.turn;
  }
  get whole() {
    return this.first === 0 && this.last === lastMeasure;
  }
  get running() {
    return this.clock.running || this.audio.pending;
  }
  get finished() {
    return this.time === this.clock.to;
  }
  get query() {
    return {
      exercice: this.id,
      mesure: this.at || null,
      debut: this.whole ? null : this.first,
      fin: this.whole ? null : this.last,
      boucle: this.loop ? 1 : null,
      vitesse: this.rate === 1 ? null : this.rate,
    };
  }
  pause(reset = false) {
    this.audio.pause(this.clock, reset);
    this.sample();
  }
  start() {
    if (this.finished) this.seek(this.first);
    return this.audio.start(this.clock);
  }
  range(first, last, loop = false) {
    if (
      ![first, last].every(Number.isInteger) ||
      first < 0 ||
      first > last ||
      last > lastMeasure
    )
      return false;
    this.pause(true);
    this.clock.passage(first, last, loop);
    this.clock.turn = 1;
    this.sample();
    return true;
  }
  seek(n) {
    if (!Number.isInteger(n) || n < 0 || n > lastMeasure) return;
    if (n < this.first || n > this.last) this.range(0, lastMeasure);
    this.pause(true);
    this.clock.turn = 1;
    this.clock.seek(this.clock.score.bounds[n]);
    this.sample();
  }
  change(fn) {
    const resume = this.running;
    this.pause();
    fn();
    if (resume && !this.finished) this.start();
  }
  speed(value) {
    if (speeds.includes(value) && this.rate !== value)
      this.change(() => (this.clock.speed = value));
  }
  repeat() {
    this.change(() => {
      this.clock.loop = !this.loop;
      this.clock.turn = 1;
    });
  }
}
