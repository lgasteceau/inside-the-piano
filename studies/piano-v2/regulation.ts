import {
  balance,
  centre,
  clamp,
  crown,
  damperFoot,
  dist,
  dropRadius,
  ease,
  headAngle,
  jack,
  jackRadius,
  jackTip,
  keyTail,
  phases as old,
  sample as original,
  rollerAt,
  rollerRadius,
  shift,
  sub,
  tail,
  tangent,
  tender,
  turn,
  underlever,
  type ZY,
} from "../grand-key/motion";
import { oscillation as vibration } from "../grand-key/oscillation";

export {
  clamp,
  course,
  ease,
  note,
  type Pose,
  type ZY,
} from "../grand-key/motion";

// Reference settings from Kawai, Grand Piano Regulation Manual, PDF pages
// 13, 15, 17, 20 and 24. These are targets applied to the single Do4 model.
// Neither the Yamaha case dimensions nor the photographs specify a regulation.
export const departureGap = 23;
export const letoff = 1.5;
function first(a: number, b: number, reached: (phase: number) => boolean) {
  for (let i = 0; i < 48; i++) {
    const mid = (a + b) * 0.5;
    if (reached(mid)) b = mid;
    else a = mid;
  }
  return (a + b) * 0.5;
}
// Solve with the original jack in contact, in the unmodified V1 key travel.
export const departure = first(
  0,
  old.transmission,
  (p) => original(p).gap <= departureGap,
);
const start = original(departure);
const trip = first(
  old.transmission,
  old.escapement,
  (p) => original(p).gap <= letoff,
);
const tripped = original(trip);
export const button = tripped.heel;
export const damperStop = turn(keyTail, balance, start.key)[1];
export const reseat = first(
  old.partialRelease,
  1,
  (p) => original(p).depth <= start.depth,
);
export const phases = { ...old, damped: reseat };
const reach = rollerRadius + jackRadius;
const toe = dist(jack, tender);
const toeAngle = Math.atan2(tender[1] - jack[1], tender[0] - jack[0]);
const forkRise = 2.25;
export const drop = turn(
  shift(tripped.repetition, [62.85, forkRise + dropRadius]),
  tripped.repetition,
  tripped.forkAngle,
);
const offset = (a: ZY, b: ZY, r: number) =>
  Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.asin((r + forkRise) / dist(a, b));

// The named lesson stops and the audio timeline stay fixed. Only the last
// portion of the driven stroke and the free flight change their key travel.
function drivePhase(p: number) {
  if (p <= old.transmission || p >= old.strike) return p;
  const u =
    p <= old.escapement
      ? (p - old.transmission) / (old.escapement - old.transmission)
      : (old.strike - p) / (old.strike - old.escapement);
  return p + (trip - old.escapement) * u;
}
export function sample(input: number) {
  const phase = Number.isFinite(input) ? clamp(input) : 0;
  const initial = original(drivePhase(phase));
  const { wippen, jack: j, depth, repetition: rep } = initial;
  let hammer = initial.hammer;
  if (phase >= old.escapement && phase < old.strike) {
    const u = (phase - old.escapement) / (old.strike - old.escapement);
    hammer = headAngle(letoff * (1 - u) * (1 - 0.03 * u));
  }
  const roller = rollerAt(hammer);
  const limit = Math.asin(clamp((button[1] - j[1]) / toe, -1, 1)) - toeAngle;
  let fly = Math.min(wippen, limit);
  if (phase > old.held) {
    // Retain the checked return path and the limit imposed by the roller.
    const length = dist(jack, jackTip),
      to = dist(j, roller);
    const dir =
      Math.atan2(roller[1] - j[1], roller[0] - j[0]) -
      Math.atan2(jackTip[1] - jack[1], jackTip[0] - jack[0]);
    const cosine =
      (length * length + to * to - reach * reach) / (2 * length * to);
    const bound = dir - Math.acos(clamp(cosine, -1, 1)) - 0.012;
    fly = Math.min(
      fly,
      wippen + Math.min(0, bound - wippen) * ease((depth - 0.385) / 0.105),
    );
  }
  const tip = turn(shift(j, sub(jackTip, jack)), j, fly);
  const heel = turn(shift(j, sub(tender, jack)), j, fly);
  const forkAngle = Math.min(
    offset(rep, roller, rollerRadius),
    offset(rep, drop, dropRadius),
  );
  const forkGap =
    turn(roller, rep, -forkAngle)[1] - rep[1] - rollerRadius - forkRise;
  const dropGap =
    turn(drop, rep, -forkAngle)[1] - rep[1] - dropRadius - forkRise;
  const strike = turn(crown, centre, hammer);
  // One reversible contact constraint. The foot leaves and returns to the
  // same physical key depth. The hammer may be supported on the way back.
  const [z, y] = sub(turn(keyTail, balance, initial.key), underlever);
  const under =
    phase <= departure || phase >= reseat
      ? 0
      : Math.max(
          0,
          Math.atan2(y, z) -
            Math.asin((damperStop - underlever[1]) / Math.hypot(z, y)),
        );
  const rod = turn(damperFoot, underlever, under);
  return {
    ...initial,
    phase,
    hammer,
    roller,
    fly,
    tip,
    heel,
    forkAngle,
    forkGap,
    dropGap,
    under,
    rod,
    lifter: Math.max(0, rod[1] - damperFoot[1]),
    strike,
    gap: tangent - strike[1],
    clearance: dist(roller, tip) - reach,
    checking: turn(tail, centre, hammer),
  };
}
// Reuse the validated unison, with the damping envelope ending at physical
// contact. Keep its onset, frequency, phases and speaking lengths intact.
export const stringPhase = (p: number) =>
  p <= old.partialRelease
    ? p
    : old.partialRelease +
      clamp((p - old.partialRelease) / (reseat - old.partialRelease)) *
        (old.damped - old.partialRelease);
export const oscillation = (p: number, seconds: number) =>
  vibration(stringPhase(p), seconds);
