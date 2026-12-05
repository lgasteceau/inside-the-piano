import type { ChapterId, InstrumentType, PedalState } from "../../types/piano";

export const EXAGGERATION_FACTOR = 1.45;

export const ACTION_PHASE = {
  rest: 0,
  transmission: 0.21,
  escapement: 0.34,
  strike: 0.44,
  rebound: 0.54,
  held: 0.65,
  partialRelease: 0.79,
  released: 1,
} as const;

export const REARM_PHASE = { grand: 0.77, upright: 0.94 } as const;

type Keyframe = readonly [phase: number, value: number];
const { transmission, escapement, strike, rebound, held } = ACTION_PHASE;
const keyTravel: readonly Keyframe[] = [[0, 0], [escapement, 0.83], [strike, 1], [held, 1], [1, 0]];
const jackTravel: readonly Keyframe[] = [[0, 0], [escapement, 1], [held, 1]];
const hammerFlight: readonly Keyframe[] = [[0, 0], [transmission, 0.39], [escapement, 0.77], [strike, 1]];

function sample(phase: number, points: readonly Keyframe[]) {
  for (let index = 1; index < points.length; index += 1) {
    const [start, from] = points[index - 1];
    const [end, to] = points[index];
    if (phase <= end) return from + ((phase - start) / (end - start)) * (to - from);
  }
  return points[points.length - 1][1];
}

export function computeActionState(
  phase: number,
  instrument: InstrumentType,
  pedals: PedalState,
  chapter: ChapterId,
  amplified = true,
) {
  const p = Number.isFinite(phase) ? Math.min(1, Math.max(0, phase)) : 0;
  const grand = instrument === "grand";
  const rearm = chapter === 4 ? REARM_PHASE[instrument] : 0.98;
  const keyDepth = sample(p, keyTravel);
  const hammerTravel = sample(p, [
    ...hammerFlight,
    [rebound, grand ? 0.59 : 0.47],
    [held, grand ? 0.59 : 0.47],
    [rearm, grand && chapter === 4 ? 0.41 : 0.12],
    [1, 0],
  ]);
  const jackDeflection = sample(p, [...jackTravel, [rearm, 0], [1, 0]]);
  const damperLift = pedals.sustain ? 1 : sample(p, [[0, 0], [0.1, 0], [0.3, 1], [held, 1], [0.93, 0], [1, 0]]);
  const amplitude = amplified ? EXAGGERATION_FACTOR : 1;
  const angle = (degrees: number) => degrees * Math.PI / 180 * amplitude;
  const hammerStrike = grand ? 25 : 31;

  return {
    phase: p,
    keyDepth,
    keyAngle: angle(5) * keyDepth,
    actionAngle: -angle(8) * keyDepth,
    actionLift: keyDepth * 0.11 * amplitude,
    jackAngle: -angle(24) * jackDeflection,
    hammerAngle: angle(hammerStrike) * hammerTravel,
    // Preserve the contact point by mounting the shorter stroke closer to the strings.
    hammerRestOffset: hammerStrike * Math.PI / 180 * (EXAGGERATION_FACTOR - amplitude),
    damperAngle: grand ? 0 : -angle(9) * damperLift,
    damperLift: damperLift * 0.2 * amplitude,
    damperOpen: damperLift > 0,
    repetitionAngle: grand ? angle(8) * (keyDepth - hammerTravel * 0.5) : 0,
    bridleTravel: grand ? 0 : (hammerTravel - keyDepth * 0.4) * 0.19 * amplitude,
    unaCordaShift: grand && pedals.unaCorda ? 0.095 * amplitude : 0,
    softHammerOffset: !grand && pedals.unaCorda
      ? angle(6) * (1 - hammerTravel)
      : 0,
    escaped: p >= escapement && p < rearm,
    atStrike: Math.abs(p - strike) < 1e-8,
    canRepeat: p === 0 || p >= rearm,
  };
}

// A second strike leaves an action that has not reset at its existing pose.
export function phaseDuringRepeat(phase: number, repeatFrom: number | null, instrument: InstrumentType) {
  if (repeatFrom !== null && repeatFrom < REARM_PHASE[instrument]) {
    return Math.max(phase, repeatFrom);
  }
  return phase;
}

export type ActionState = ReturnType<typeof computeActionState>;

export const PHASE_STEPS = [
  { phase: ACTION_PHASE.rest, label: "Repos" },
  { phase: transmission, label: "Transmission" },
  { phase: escapement, label: "Échappement" },
  { phase: strike, label: "Frappe" },
  { phase: held, label: "Touche maintenue" },
  { phase: ACTION_PHASE.partialRelease, label: "Relâchement partiel" },
  { phase: ACTION_PHASE.released, label: "Relâchement complet" },
];
