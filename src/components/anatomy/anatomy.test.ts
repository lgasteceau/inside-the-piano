import { describe, expect, it } from "vitest";
import { noteHasDamper } from "../../types/piano";
import {
  acousticPart, counterpart, DIMENSIONS, EXPLODED_OFFSETS, isPresented,
  PRESENTATION_AMOUNTS, REFERENCE_NOTES, VISIBLE_SYSTEMS,
} from "./anatomy";
import { createAnatomyCamera } from "./anatomy-camera";
import { getAnatomyFrame } from "./anatomy-framing";
import { cabinetOffset, GEOMETRY, jointAngle } from "./anatomy-geometry";
import { type ModelState, shownParts } from "./anatomy-render";

const grand: ModelState = {
  instrument: "grand", amount: 0, masks: VISIBLE_SYSTEMS,
  selected: null, isolated: null, register: null, stage: null,
};

describe("full instrument comparison", () => {
  it("uses common dimensions and framing for both instruments", () => {
    expect(DIMENSIONS.grand).toEqual({ width: 1.46, height: 0.99, depth: 1.51 });
    expect(DIMENSIONS.upright).toEqual({ width: 1.53, height: 1.21, depth: 0.62 });
    for (const preset of ["three-quarter", "profile", "top"] as const) {
      const whole = getAnatomyFrame(0, preset);
      const exploded = getAnatomyFrame(100, preset);
      expect(exploded.width).toBeGreaterThan(whole.width);
      expect(exploded.height).toBeGreaterThan(whole.height);
      expect(exploded.target.grand).not.toEqual(exploded.target.upright);
    }
    expect(EXPLODED_OFFSETS.grand.strings[1]).toBeGreaterThan(EXPLODED_OFFSETS.grand.strings[2]);
    expect(EXPLODED_OFFSETS.upright.strings[2]).toBeGreaterThan(EXPLODED_OFFSETS.upright.structure[2]);
  });

  it("opens the covers continuously and then separates the internal groups", () => {
    const { open } = PRESENTATION_AMOUNTS;
    const lid = GEOMETRY.grand.cover?.[0].joint;
    if (!lid) throw new Error("Missing grand lid hinge");
    expect(jointAngle(lid, 0)).toBe(0);
    expect(jointAngle(lid, open / 2)).toBeCloseTo(jointAngle(lid, open) / 2);
    expect(isPresented("prop", "grand", 0)).toBe(false);
    expect(cabinetOffset("lowerPanel", "upright", 4)[0]).toBeCloseTo(0);
    expect(cabinetOffset("lowerPanel", "upright", 4)[2]).toBeGreaterThan(0);
    expect(cabinetOffset("lowerPanel", "upright", open / 2)[0]).toBeGreaterThan(cabinetOffset("lowerPanel", "upright", open)[0]);
    expect(cabinetOffset("cover", "grand", 100)).not.toEqual([0, 0, 0]);
    for (const [amount, multiplier] of [[0, 0], [open, 0], [55, 0.4], [100, 1]]) {
      const strings = shownParts({ ...grand, amount }).find(({ part }) => part === "bass");
      expect(strings?.offset).toEqual(EXPLODED_OFFSETS.grand.strings.map((value) => value * multiplier + 0));
    }
  });

  it("uses corresponding roles and preserves roles exclusive to an instrument", () => {
    expect(counterpart("cover", "grand")).toBe("cover");
    expect(counterpart("cover", "upright")).toBe("cover");
    expect(counterpart("pedalSupport", "upright")).toBe("pedalSupport");
    expect(counterpart("prop", "grand")).toBe("prop");
    expect(counterpart("prop", "upright")).toBeNull();
    expect(counterpart("lowerPanel", "grand")).toBeNull();
    expect(counterpart("lowerPanel", "upright")).toBe("lowerPanel");
  });

  it("temporarily promotes the isolated piece while leaving user masks intact", () => {
    const masks = { ...VISIBLE_SYSTEMS, structure: "hidden", cabinet: "ghost" } as const;
    const state = { ...grand, masks };
    expect(shownParts(state).some(({ part }) => part === "frame")).toBe(false);
    expect(shownParts(state).find(({ part }) => part === "shell")?.ghost).toBe(true);
    expect(shownParts({ ...state, isolated: "frame" }).map(({ part, ghost }) => [part, ghost])).toEqual([["frame", false]]);
    expect(shownParts({ ...state, isolated: "stringPlane" }).map(({ part }) => part)).toEqual(["bass", "middle", "treble"]);
    expect(shownParts({ ...state, instrument: "upright", isolated: "prop" })).toEqual([]);
    expect(shownParts(state).some(({ part }) => part === "frame")).toBe(false);
  });

  it("builds crossed string ranks in horizontal and vertical planes", () => {
    for (const instrument of ["grand", "upright"] as const) {
      const axis = instrument === "grand" ? 1 : 2;
      const model = GEOMETRY[instrument];
      const bass = model.bass?.[0];
      const steel = model.middle?.[0];
      if (bass?.kind !== "rod" || steel?.kind !== "rod") throw new Error("Missing string ranks");
      expect(bass.start[axis]).toBe(bass.end[axis]);
      expect(steel.start[axis]).toBe(steel.end[axis]);
      expect(bass.start[axis]).toBeGreaterThan(steel.start[axis]);
      expect(model.keyboard).toHaveLength(88);
      expect(model.dampers?.filter(({ finish }) => finish === "felt")).toHaveLength(68);
    }
  });

  it("maps the notes to the appropriate bridges and keeps hidden surfaces hidden", () => {
    expect(REFERENCE_NOTES).toEqual({ bass: 33, middle: 60, treble: 96 });
    expect(Object.values(REFERENCE_NOTES).map(noteHasDamper)).toEqual([true, true, false]);
    expect(acousticPart("bridge", "bass")).toBe("bassBridge");
    expect(acousticPart("bridge", "treble")).toBe("trebleBridge");
    const model = { ...grand, register: "treble", stage: "all" } as const;
    expect(shownParts(model).filter(({ acoustic }) => acoustic).map(({ part }) => part))
      .toEqual(["treble", "board", "trebleBridge"]);
    expect(shownParts({ ...model, masks: { ...VISIBLE_SYSTEMS, soundboard: "hidden" } })
      .filter(({ acoustic }) => acoustic).map(({ part }) => part)).toEqual(["treble"]);
  });

  it("keeps the current camera view available when changing instruments", () => {
    const rig = createAnatomyCamera();
    const initial = rig.getView();
    rig.move("zoom-in");
    expect(rig.getView().zoom).toBeGreaterThan(initial.zoom);
    rig.move("right");
    expect(rig.getView().theta).not.toBe(initial.theta);
    rig.move("reset");
    expect(rig.getView()).toEqual(initial);
  });
  it("applies named angles deterministically and keeps framing after orbiting", () => {
    const rig = createAnatomyCamera();
    rig.choosePreset("profile");
    expect(rig.getPreset()).toBe("profile");
    expect(rig.getView()).toMatchObject({ theta: Math.PI / 2, phi: Math.PI / 2, zoom: 1 });
    rig.move("zoom-in");
    expect(rig.getPreset()).toBe("profile");
    rig.move("right");
    expect(rig.getPreset()).toBeNull();
    expect(rig.getView().preset).toBe("profile");
    rig.toggleTop();
    expect(rig.getPreset()).toBe("top");
    rig.toggleTop();
    expect(rig.getPreset()).toBe("three-quarter");
    rig.choosePreset("top");
    rig.choosePreset("top");
    expect(rig.getPreset()).toBe("top");
    rig.move("reset");
    expect(rig.getPreset()).toBe("three-quarter");
  });
});
