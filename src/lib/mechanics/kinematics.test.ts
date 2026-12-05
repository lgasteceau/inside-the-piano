import { describe, expect, it } from "vitest";
import { PEDALS_UP } from "../../types/piano";
import { ACTION_PHASE, computeActionState, phaseDuringRepeat, REARM_PHASE } from "./kinematics";

describe.each(["grand", "upright"] as const)("cinématique du piano %s", (instrument) => {
  it("dégage le bâton avant le contact avec la corde", () => {
    const before = computeActionState(ACTION_PHASE.escapement, instrument, PEDALS_UP, 1);
    const impact = computeActionState(ACTION_PHASE.strike, instrument, PEDALS_UP, 1);
    expect(before.escaped).toBe(true);
    expect(before.atStrike).toBe(false);
    expect(before.hammerAngle).toBeLessThan(impact.hammerAngle);
    expect(impact.atStrike).toBe(true);
  });

  it("laisse rebondir le marteau alors que la touche reste enfoncée", () => {
    const impact = computeActionState(ACTION_PHASE.strike, instrument, PEDALS_UP, 1);
    const held = computeActionState(ACTION_PHASE.held, instrument, PEDALS_UP, 1);
    expect(held.keyAngle).toBe(impact.keyAngle);
    expect(held.hammerAngle).toBeLessThan(impact.hammerAngle);
    expect(held.escaped).toBe(true);
  });

  it("garde l’étouffoir levé après le relâchement avec la pédale forte", () => {
    const natural = computeActionState(1, instrument, PEDALS_UP, 3);
    const sustained = computeActionState(1, instrument, { ...PEDALS_UP, sustain: true }, 3);
    expect(natural.damperOpen).toBe(false);
    expect(sustained.damperOpen).toBe(true);
    expect(sustained.damperLift).toBeGreaterThan(natural.damperLift);
    expect(sustained.keyAngle).toBe(0);
  });

  it("réarme le bâton au seuil propre à l’instrument", () => {
    const state = (phase: number) => computeActionState(phase, instrument, PEDALS_UP, 4);
    expect(state(REARM_PHASE[instrument] - 0.001).canRepeat).toBe(false);
    expect(state(REARM_PHASE[instrument]).canRepeat).toBe(true);
    expect(state(REARM_PHASE[instrument]).jackAngle).toBeCloseTo(0);
    expect(state(1).canRepeat).toBe(true);
  });
});

it("réarme seulement le piano à queue au relâchement partiel de la comparaison", () => {
  expect(computeActionState(ACTION_PHASE.partialRelease, "grand", PEDALS_UP, 4).canRepeat).toBe(true);
  expect(computeActionState(ACTION_PHASE.partialRelease, "upright", PEDALS_UP, 4).canRepeat).toBe(false);
});

it("décale l’action du queue et rapproche le marteau du droit avec la pédale douce", () => {
  const pedals = { ...PEDALS_UP, unaCorda: true };
  const grand = computeActionState(0, "grand", pedals, 4);
  const upright = computeActionState(0, "upright", pedals, 4);
  expect(grand.unaCordaShift).toBeGreaterThan(0);
  expect(grand.softHammerOffset).toBe(0);
  expect(upright.unaCordaShift).toBe(0);
  expect(upright.softHammerOffset).toBeGreaterThan(0);
});

it("borne la phase et traite les entrées non finies", () => {
  const state = (phase: number) => computeActionState(phase, "grand", PEDALS_UP, 1);
  expect(state(-2)).toEqual(state(0));
  expect(state(NaN)).toEqual(state(0));
  expect(state(2)).toEqual(state(1));
});

it("gèle la frappe sur une mécanique qui ne s’est pas réarmée", () => {
  const { partialRelease, strike, released } = ACTION_PHASE;
  expect(phaseDuringRepeat(strike, partialRelease, "grand")).toBe(strike);
  expect(phaseDuringRepeat(strike, partialRelease, "upright")).toBe(partialRelease);
  expect(phaseDuringRepeat(released, partialRelease, "upright")).toBe(released);
});

it("réduit la course des pièces tout en gardant le point de frappe", () => {
  for (const instrument of ["grand", "upright"] as const) {
    const amplified = computeActionState(ACTION_PHASE.strike, instrument, PEDALS_UP, 1);
    const realistic = computeActionState(ACTION_PHASE.strike, instrument, PEDALS_UP, 1, false);
    expect(realistic.keyAngle).toBeLessThan(amplified.keyAngle);
    expect(realistic.hammerAngle).toBeLessThan(amplified.hammerAngle);
    expect(realistic.hammerAngle + realistic.hammerRestOffset).toBeCloseTo(amplified.hammerAngle);
    expect(realistic.atStrike).toBe(true);
  }
});
