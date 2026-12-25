import {
  balance,
  centre,
  checkPoint,
  clamp,
  crown,
  dist,
  jackRadius,
  rollerAt,
  rollerRadius,
  tail,
  tangent,
  turn,
  dropRadius,
} from "../grand-key/motion";
import {
  button,
  drop,
  phases,
  sample,
  type Pose,
} from "../piano-v2/regulation";

const epsilon = 1e-6;
export const release = (amount: number) =>
  sample(phases.held + (1 - phases.held) * clamp(amount));
export const catchSeat = (p: Pose) => turn(checkPoint, balance, p.key);
export function contacts(p: Pose) {
  const caught = dist(p.checking, catchSeat(p)) < epsilon;
  const supported = Math.abs(p.forkGap) < epsilon;
  const aligned =
    Math.abs(p.fly - p.wippen) < epsilon &&
    Math.abs(p.tip[0] - p.roller[0]) < jackRadius;
  const free = p.heel[1] < button[1] - epsilon;
  return {
    caught,
    supported,
    aligned,
    ready: !caught && supported && aligned && free && p.clearance >= -epsilon,
  };
}

// Invert the validated piecewise-linear key travel on the driven branch.
const trip = sample(phases.escapement).depth;
function atDepth(depth: number) {
  const { transmission, escapement } = phases;
  const mid = sample(transmission).depth;
  return depth <= mid
    ? (transmission * depth) / mid
    : transmission +
        ((escapement - transmission) * (depth - mid)) / (trip - mid);
}
// At reversal the pallet still carries the roller. Take up the jack's
// clearance before transferring load. Then follow the reference stroke.
export function press(from: Pose, phase: number) {
  const p = sample(phase);
  if (phase >= phases.escapement || p.hammer <= from.hammer) return p;
  const hammer = from.hammer,
    roller = rollerAt(hammer),
    a = p.repetition;
  const forkAngle =
    Math.atan2(roller[1] - a[1], roller[0] - a[0]) -
    Math.asin((rollerRadius + 2.25) / dist(a, roller));
  const strike = turn(crown, centre, hammer);
  return {
    ...p,
    hammer,
    roller,
    strike,
    gap: tangent - strike[1],
    checking: turn(tail, centre, hammer),
    forkAngle,
    forkGap: 0,
    dropGap: turn(drop, a, -forkAngle)[1] - a[1] - dropRadius - 2.25,
    clearance: dist(p.tip, roller) - rollerRadius - jackRadius,
  };
}
export type Stop = { pose: Pose; label: string; time: number };
export function attempt(amount?: number) {
  const first = amount === undefined;
  const from = first ? sample(0) : release(amount);
  const drive = first || contacts(from).ready;
  const start = atDepth(from.depth);
  const stops: Stop[] = [
    { pose: from, label: first ? "Repos" : "Inversion", time: 0 },
  ];
  function segment(label: string, duration: number, pose: (u: number) => Pose) {
    const begin = stops[stops.length - 1].time;
    const n = Math.ceil(duration / 4);
    for (let i = 1; i <= n; i++)
      stops.push({
        pose: pose(i / n),
        label: i === n ? label : "",
        time: begin + (i / n) * duration,
      });
  }
  if (drive) {
    const { escapement, strike, rebound, held } = phases;
    segment("Échappement", (850 * (escapement - start)) / escapement, (u) =>
      press(from, start + (escapement - start) * u),
    );
    segment("Frappe", 240, (u) =>
      sample(escapement + (strike - escapement) * u),
    );
    segment("Rebond", 420, (u) => sample(strike + (rebound - strike) * u));
    segment("Attrape", 200, (u) => sample(rebound + (held - rebound) * u));
  } else {
    segment("Sans frappe", 600, (u) => release(amount * (1 - u)));
  }
  return stops;
}
export function impact(prev: Pose, next: Pose) {
  return prev.gap > epsilon && Math.abs(next.gap) <= epsilon;
}
// Consume every swept interval, even when a display frame was skipped.
// Stop on impact for at least one paint. Seeking the trace never plays it.
export class Trace {
  index = 0;
  hits = 0;
  constructor(public stops: Stop[]) {}
  get current() {
    return this.stops[this.index];
  }
  get done() {
    return this.index === this.stops.length - 1;
  }
  advance(time: number, byStep = false) {
    while (!this.done && (byStep || this.stops[this.index + 1].time <= time)) {
      const before = this.current.pose;
      this.index++;
      if (impact(before, this.current.pose)) {
        this.hits++;
        break;
      }
      if (byStep && this.current.label) break;
    }
  }
}
