import { expect, it } from "vitest";
import { decodeMidiMessage } from "./midiMessage";

it("reconnaît la pédale forte CC64 sur tout canal et applique le seuil MIDI", () => {
  expect(decodeMidiMessage(new Uint8Array([0xb4, 64, 64]))).toEqual({ kind: "sustain", channel: 4, down: true });
  expect(decodeMidiMessage(new Uint8Array([0xb4, 64, 63]))).toEqual({ kind: "sustain", channel: 4, down: false });
  expect(decodeMidiMessage(new Uint8Array([0xb4, 65, 127]))).toBeNull();
});

it("traite Note On à vélocité nulle comme un relâchement", () => {
  expect(decodeMidiMessage(new Uint8Array([0x93, 60, 127]))).toEqual({ kind: "attack", channel: 3, note: 60, velocity: 1 });
  expect(decodeMidiMessage(new Uint8Array([0x93, 60, 0]))).toEqual({ kind: "release", channel: 3, note: 60 });
  expect(decodeMidiMessage(new Uint8Array([0x83, 60, 127]))).toEqual({ kind: "release", channel: 3, note: 60 });
});
