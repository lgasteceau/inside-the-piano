import { describe, expect, it } from "vitest";
import { noteHasDamper, stringCount } from "../../types/piano";
import {
  acousticPart, counterpart, DIMENSIONS, EXPLODED_OFFSETS, isPresented,
  PRESENTATION_AMOUNTS, REFERENCE_NOTES, VISIBLE_SYSTEMS,
} from "./anatomy";
import { createAnatomyCamera } from "./anatomy-camera";
import { getAnatomyFrame } from "./anatomy-framing";
import { cabinetOffset, GEOMETRY, jointAngle, type Box, type Plate, type Rod } from "./anatomy-geometry";
import { type ModelState, shownParts } from "./anatomy-render";

const grand: ModelState = {
  instrument: "grand", amount: 0, masks: VISIBLE_SYSTEMS,
  selected: null, isolated: null, register: null, stage: null,
};

function containsPoint(outline: Plate["points"], [x, y]: readonly number[]) {
  let inside = false;
  for (let index = 0; index < outline.length; index++) {
    const [x1, y1] = outline[index];
    const [x2, y2] = outline[(index + 1) % outline.length];
    if ((y1 > y) !== (y2 > y) && x < x1 + (x2 - x1) * (y - y1) / (y2 - y1)) inside = !inside;
  }
  return inside;
}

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

  it.each(["grand", "upright"] as const)("gives the %s rounded keys and progressively smaller hammer heads", (instrument) => {
    const { action, keyboard, hammers } = GEOMETRY[instrument];
    expect(keyboard).toHaveLength(88);
    expect(keyboard?.every((piece) => piece.kind === "box" && piece.rounded)).toBe(true);
    expect(action?.some(({ finish }) => finish === "felt")).toBe(true);
    const heads = hammers?.filter((piece): piece is Box => piece.kind === "box" && piece.finish === "hammerFelt") ?? [];
    expect(heads).toHaveLength(88);
    for (const [index, head] of heads.entries()) {
      expect(head.rounded).toBe(true);
      expect(head.size[0]).toBeGreaterThan((stringCount(index + 21) - 1) * 0.0035 + 0.0029);
      if (index > 0) expect(head.size.every((dimension, axis) => dimension < heads[index - 1].size[axis])).toBe(true);
    }
  });

  it.each(["grand", "upright"] as const)("supports the %s string ranks on curved bridges seated against the soundboard", (instrument) => {
    const model = GEOMETRY[instrument];
    const normal = instrument === "grand" ? 1 : 2;
    const along = instrument === "grand" ? 2 : 1;
    const board = model.board?.[0];
    if (board?.kind !== "plate") throw new Error("Missing soundboard");
    const boardFace = board.level + (instrument === "grand" ? 0 : board.depth);
    for (const [bridgeId, wires] of [["bassBridge", model.bass ?? []], ["trebleBridge", [...model.middle ?? [], ...model.treble ?? []]]] as const) {
      const bridges = model[bridgeId];
      expect(bridges).toHaveLength(1);
      const bridge = bridges?.[0];
      if (bridge?.kind !== "plate") throw new Error("Missing bridge");
      expect(bridge.points.length).toBeGreaterThan(8);
      expect(bridge.points.filter((point) => !containsPoint(board.points, point)), bridgeId).toEqual([]);
      const face = bridge.level + (instrument === "grand" ? 0 : bridge.depth);
      expect(face - bridge.depth).toBeCloseTo(boardFace);
      for (const wire of wires) {
        if (wire.kind !== "rod") throw new Error("Missing string");
        expect(wire.start[normal] - wire.radius).toBeCloseTo(face, 8);
        const crossesBridge = Array.from({ length: 101 }, (_, index) => {
          const t = index / 100;
          return containsPoint(bridge.points, [
            wire.start[0] + (wire.end[0] - wire.start[0]) * t,
            wire.start[along] + (wire.end[along] - wire.start[along]) * t,
          ]);
        }).some(Boolean);
        expect(crossesBridge).toBe(true);
      }
    }
  });

  it.each(["grand", "upright"] as const)("aligns each %s damper with its wire course through the damped range", (instrument) => {
    const model = GEOMETRY[instrument];
    const normal = instrument === "grand" ? 1 : 2;
    const along = instrument === "grand" ? 2 : 1;
    const strings = [...model.bass ?? [], ...model.middle ?? [], ...model.treble ?? []] as Rod[];
    const pads = model.dampers?.filter((piece): piece is Box => piece.kind === "box" && piece.finish === "felt") ?? [];
    let start = 0;
    for (let midi = 21; midi <= 108; midi++) {
      const count = stringCount(midi);
      const wires = strings.slice(start, start + count);
      start += count;
      const pad = pads[midi - 21];
      if (!noteHasDamper(midi)) {
        expect(pad).toBeUndefined();
        continue;
      }
      for (const wire of wires) {
        const t = (pad.center[along] - wire.start[along]) / (wire.end[along] - wire.start[along]);
        const contactX = wire.start[0] + (wire.end[0] - wire.start[0]) * t;
        expect(t).toBeGreaterThan(0);
        expect(t).toBeLessThan(1);
        expect(Math.abs(contactX - pad.center[0]) + wire.radius).toBeLessThan(pad.size[0] / 2);
        expect(pad.center[normal] - pad.size[normal] / 2).toBeCloseTo(wire.start[normal] + wire.radius, 8);
      }
    }
    expect(strings).toHaveLength(start);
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
