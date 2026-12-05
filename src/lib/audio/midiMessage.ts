type MidiEvent =
  | { kind: "attack"; channel: number; note: number; velocity: number }
  | { kind: "release"; channel: number; note: number }
  | { kind: "sustain"; channel: number; down: boolean };

export function decodeMidiMessage(data: Uint8Array | null | undefined): MidiEvent | null {
  if (!data || data.length < 3) return null;
  const [status, number, value] = data;
  const channel = status & 0x0f;
  switch (status & 0xf0) {
    case 0x80:
      return { kind: "release", channel, note: number };
    case 0x90:
      return value > 0
        ? { kind: "attack", channel, note: number, velocity: value / 127 }
        : { kind: "release", channel, note: number };
    case 0xb0:
      return number === 64 ? { kind: "sustain", channel, down: value >= 64 } : null;
    default:
      return null;
  }
}
