import {
  ACTION_PHASE,
  computeActionState,
} from "../../src/lib/mechanics/kinematics";
import { CHAPTERS, PEDALS_UP } from "../../src/types/piano";
import { keyLayout } from "../grand-d/keyboard";
import { scalePlan } from "../grand-d/strings";

export const note = CHAPTERS[1].defaultNote;
export const course = scalePlan()[note - 21];
export const key = keyLayout()[note - 21];
export const x = course.x;
export const wireX = course.at(281) - 5;
export const stopPhase = 0.93;
// Coordinates in the mechanism plane [z,y], in mm. Positive z points
// to the player. A positive angle in this plane is negative about world X.
export type ZY = [number, number];
export const balance: ZY = [502, 715.5];
export const wippen: ZY = [350, 758];
export const centre: ZY = [448, 802];
export const jack: ZY = [426, 753];
export const knuckle: ZY = [430, 791.6];
export const jackTip: ZY = [430.45, 791.6 - Math.sqrt(7.2 ** 2 - 0.45 ** 2)];
export const tender: ZY = [431, 757];
export const jackRadius = 1.6;
export const rollerRadius = 5.6;
export const repetition: ZY = [381, 770];
export const underlever: ZY = [205, 742];
export const keyTail: ZY = [300, 737];
export const dip = 10.1;
export const blow = 46;
export const letoff = 1.35;
export const check = 15;
export const tangent = course.level - course.r;
export const crown: ZY = [312, tangent];
export const tail: ZY = [312, 810];
export const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const ease = (n: number) => {
  const a = clamp(n);
  return a * a * (3 - 2 * a);
};
export const dist = (a: ZY, b: ZY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const turn = ([z, y]: ZY, [s, h]: ZY, a: number): ZY => [
  s + (z - s) * Math.cos(a) - (y - h) * Math.sin(a),
  h + (z - s) * Math.sin(a) + (y - h) * Math.cos(a),
];
export const shift = (p: ZY, v: ZY): ZY => [p[0] + v[0], p[1] + v[1]];
export const sub = (p: ZY, v: ZY): ZY => [p[0] - v[0], p[1] - v[1]];
// Inverse vertical travel for points on the two physical lever arms.
const keyRay = Math.hypot(218, 26.5);
const keyAngle = (depth: number) =>
  Math.asin((26.5 - dip * depth) / keyRay) - Math.asin(26.5 / keyRay);
const arm = Math.hypot(136, tangent - centre[1]);
const startAngle = Math.asin((tangent - centre[1]) / arm);
export const headAngle = (gap: number) =>
  startAngle - Math.asin((tangent - centre[1] - gap) / arm);
export const restAngle = headAngle(blow);
export const rollerAt = (angle: number) =>
  turn(knuckle, centre, angle - restAngle);
export const checkPoint = turn(
  turn(tail, centre, headAngle(check)),
  balance,
  -keyAngle(1),
);
function solve(
  lo: number,
  hi: number,
  test: (value: number) => boolean,
  n = 28,
) {
  for (let i = 0; i < n; i++) {
    const m = (lo + hi) * 0.5;
    if (test(m)) hi = m;
    else lo = m;
  }
  return (lo + hi) * 0.5;
}
// Contact of the capstan dome and the tangent plane of the wippen heel.
// Its centre stays 3 mm below the pad in the rotating wippen frame.
function lift(cap: ZY, angle: number) {
  const [z, y] = sub(turn(cap, balance, angle), wippen);
  return Math.atan2(y, z) - Math.asin((cap[1] - wippen[1]) / Math.hypot(z, y));
}
const tripDepth = computeActionState(
  ACTION_PHASE.escapement,
  "grand",
  PEDALS_UP,
  1,
  false,
).keyDepth;
const reach = rollerRadius + jackRadius;
export const capstan: ZY = [
  solve(390, 414, (z) => {
    const a = lift([z, 745], keyAngle(tripDepth));
    return dist(turn(jackTip, wippen, a), rollerAt(headAngle(letoff))) > reach;
  }),
  745,
];
const tripAngle = lift(capstan, keyAngle(tripDepth));
export const button = turn(tender, wippen, tripAngle);
const toe = dist(jack, tender);
const forkRise = 2.25;
export const dropRadius = 0.93;
const offset = (a: ZY, b: ZY, gap: number) =>
  Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.asin(gap / dist(a, b));
const postAtTrip = turn(repetition, wippen, tripAngle);
const rollerAtTrip = rollerAt(headAngle(letoff));
const forkAtTrip = offset(postAtTrip, rollerAtTrip, rollerRadius + forkRise);
export const drop = turn(
  shift(postAtTrip, [62.85, forkRise + dropRadius]),
  postAtTrip,
  forkAtTrip,
);
const toeAngle = Math.atan2(tender[1] - jack[1], tender[0] - jack[0]);
const startDamper = turn(keyTail, balance, keyAngle(0.2))[1];
export const damperStop = startDamper;
function drive(a: number) {
  const tip = turn(jackTip, wippen, a);
  // Intersect the two circles, retaining the solution near the rest roller.
  const [z, y] = sub(tip, centre);
  const d = Math.hypot(z, y),
    r = dist(knuckle, centre);
  const dir =
    Math.atan2(y, z) -
    Math.acos(clamp((r * r + d * d - reach * reach) / (2 * r * d), -1, 1));
  return clamp(
    dir -
      Math.atan2(knuckle[1] - centre[1], knuckle[0] - centre[0]) +
      restAngle,
    0,
    restAngle,
  );
}
const underLeverAngle = (p: ZY) => {
  const [z, y] = sub(p, underlever);
  return Math.max(
    0,
    Math.atan2(y, z) -
      Math.asin((damperStop - underlever[1]) / Math.hypot(z, y)),
  );
};
const wireZ = 281;
const wireJoint: ZY = [wireZ, underlever[1] + 2.5];
export const damperFoot = wireJoint;
export const phases = { ...ACTION_PHASE, damped: stopPhase } as const;
export type Step = keyof typeof phases;
export const steps = [
  ["rest", "Repos", "Les trois cordes sont au contact du feutre."],
  [
    "transmission",
    "Transmission",
    "La touche pivote. Le pilote soulève le chevalet de mécanique et le bâton pousse le rouleau.",
  ],
  [
    "escapement",
    "Échappement",
    "Le talon du bâton atteint le bouton. Le bâton se dérobe et le marteau termine sa course librement.",
  ],
  [
    "strike",
    "Frappe",
    "Le feutre frappe les trois cordes de Do4 puis s’en écarte. Le son naît au contact.",
  ],
  [
    "rebound",
    "Rebond",
    "L’attrape reçoit la queue du marteau après le rebond et empêche une seconde frappe.",
  ],
  [
    "held",
    "Tenue",
    "La touche reste enfoncée. L’étouffoir levé laisse vibrer les cordes.",
  ],
  [
    "partialRelease",
    "Retour",
    "L’attrape libère le marteau. Le levier de répétition soutient le rouleau pendant le retour du bâton.",
  ],
  ["damped", "Étouffement", "Le feutre rejoint les cordes et le son décroît."],
  [
    "released",
    "Relâchement",
    "Touche, bâton et marteau ont retrouvé leur position de repos.",
  ],
] as const satisfies readonly [Step, string, string][];
export function sample(input: number) {
  const v1 = computeActionState(input, "grand", PEDALS_UP, 1, false);
  const { phase: p, keyDepth: d } = v1;
  const k = keyAngle(d),
    w = lift(capstan, k);
  const j = turn(jack, wippen, w);
  const rel = p > phases.held;
  const driven = drive(w);
  let hammer = driven;
  if (p >= phases.escapement && p < phases.strike) {
    // Escape is confined to the last 1.35 mm. Retain the V1 takeoff
    // and contact frames, with a continuous free flight between them.
    const u = (p - phases.escapement) / (phases.strike - phases.escapement);
    hammer = headAngle(letoff * (1 - u) * (1 - 0.03 * u));
  } else if (p >= phases.strike && !rel) {
    const distance = (1 - v1.hammerAngle / ((25 * Math.PI) / 180)) / 0.41;
    hammer = headAngle(check * clamp(distance));
  } else if (rel) {
    // The check disengages. The repetition spring carries the roller
    // until the jack is free to slide back underneath it.
    const carried = headAngle(check - 3.1 * ease((1 - d) / 0.28));
    hammer = Math.max(carried, driven - 0.014 * ease((d - 0.2) / 0.26));
  }
  const roller = rollerAt(hammer);
  const limit = Math.asin(clamp((button[1] - j[1]) / toe, -1, 1)) - toeAngle;
  let fly = Math.min(w, limit);
  if (rel) {
    const length = dist(jack, jackTip),
      to = dist(j, roller);
    const rollDir = Math.atan2(roller[1] - j[1], roller[0] - j[0]);
    const tipDir = Math.atan2(jackTip[1] - jack[1], jackTip[0] - jack[0]);
    const bound =
      (length * length + to * to - reach * reach) / (2 * length * to);
    const guide = rollDir - tipDir - Math.acos(clamp(bound, -1, 1));
    const ramp = ease((d - 0.385) / 0.105);
    fly = Math.min(fly, w + (Math.min(w, guide - 0.012) - w) * ramp);
  }
  const tip = turn(shift(j, sub(jackTip, jack)), j, fly);
  const heel = turn(shift(j, sub(tender, jack)), j, fly);
  const rep = turn(repetition, wippen, w);
  // The two fork cheeks support the roller either side of the jack slot.
  const reset = offset(rep, roller, rollerRadius + forkRise);
  const contact = offset(rep, drop, dropRadius + forkRise);
  const forkAngle = Math.min(reset, contact);
  const forkGap =
    turn(roller, rep, -forkAngle)[1] - rep[1] - rollerRadius - forkRise;
  const dropGap =
    turn(drop, rep, -forkAngle)[1] - rep[1] - dropRadius - forkRise;
  const under = underLeverAngle(turn(keyTail, balance, k));
  const rod = turn(wireJoint, underlever, under);
  const strike = turn(crown, centre, hammer);
  const lifter = p >= stopPhase ? 0 : Math.max(0, rod[1] - wireJoint[1]);
  return {
    v1,
    phase: p,
    depth: d,
    key: k,
    wippen: w,
    hammer,
    roller,
    fly,
    jack: j,
    tip,
    heel,
    repetition: rep,
    forkAngle,
    forkGap,
    dropGap,
    under,
    rod,
    lifter,
    strike,
    gap: tangent - strike[1],
    clearance: dist(roller, tip) - reach,
    checking: turn(tail, centre, hammer),
    travel: dip * d,
  };
}
export type Pose = ReturnType<typeof sample>;
