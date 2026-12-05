"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { decodeMidiMessage } from "./midiMessage";

export type MidiStatus = "idle" | "connecting" | "unavailable" | "denied" | "waiting" | "connected";

export const MIDI_STATUS_LABELS: Record<MidiStatus, string> = {
  idle: "Connecter le MIDI", connecting: "Connexion MIDI…", unavailable: "MIDI indisponible",
  denied: "Réessayer le MIDI", waiting: "Brancher un clavier MIDI", connected: "MIDI connecté",
};

interface MidiPort { id: string; name: string; }
type MidiActivity = ( { kind: "note"; note: number; velocity: number } | { kind: "sustain"; value: number; down: boolean } ) & { port: MidiPort };

function describePort(input: MIDIInput): MidiPort {
  return { id: input.id, name: input.name || input.manufacturer || input.id };
}

interface MidiHandlers {
  onNoteOn: (midi: number, velocity: number) => void;
  onNoteOff: (midi: number) => void;
  onSustain: (down: boolean) => void;
}

export function useMidi({ onNoteOn, onNoteOff, onSustain }: MidiHandlers) {
  const [access, setAccess] = useState<MIDIAccess>();
  const [status, setStatus] = useState<MidiStatus>("idle");
  const [ports, setPorts] = useState<MidiPort[]>([]);
  const [lastActivity, setLastActivity] = useState<MidiActivity | null>(null);
  const connecting = useRef(false);
  const notifyOn = useEffectEvent(onNoteOn);
  const notifyOff = useEffectEvent(onNoteOff);
  const notifySustain = useEffectEvent(onSustain);

  async function connect() {
    if (access || connecting.current) return;
    if (typeof navigator.requestMIDIAccess !== "function") {
      setStatus("unavailable");
      return;
    }
    connecting.current = true;
    setStatus("connecting");
    try {
      setAccess(await navigator.requestMIDIAccess());
    } catch {
      setStatus("denied");
    } finally {
      connecting.current = false;
    }
  }

  useEffect(() => {
    if (!access) return;
    const midiAccess = access;
    const inputs = new Map<MIDIInput, {
      held: Set<number>;
      dampers: Set<number>;
      handler: (event: MIDIMessageEvent) => void;
    }>();

    const anyHeld = (midi: number) => [...inputs.values()]
      .some(({ held }) => [...held].some((note) => note % 128 === midi));
    const anySustain = () => [...inputs.values()].some(({ dampers }) => dampers.size > 0);

    function syncInputs() {
      const dropped = new Set<number>();
      const previousSustain = anySustain();
      for (const [input, { held, handler }] of inputs) {
        if (input.state === "connected" && midiAccess.inputs.get(input.id) === input) continue;
        for (const note of held) dropped.add(note % 128);
        input.removeEventListener("midimessage", handler);
        inputs.delete(input);
      }
      for (const input of midiAccess.inputs.values()) {
        if (input.state !== "connected" || inputs.has(input)) continue;
        const held = new Set<number>();
        const dampers = new Set<number>();
        function handler({ data }: MIDIMessageEvent) {
          const event = decodeMidiMessage(data);
          if (!event) return;
          if (event.kind === "sustain") {
            setLastActivity({ kind: "sustain", value: data?.[2] ?? 0, down: event.down, port: describePort(input) });
            const before = anySustain();
            if (event.down) dampers.add(event.channel);
            else dampers.delete(event.channel);
            if (before !== anySustain()) notifySustain(anySustain());
            return;
          }
          const channelNote = event.channel * 128 + event.note;
          if (event.kind === "attack") {
            setLastActivity({ kind: "note", note: event.note, velocity: Math.round(event.velocity * 127), port: describePort(input) });
            held.add(channelNote);
            notifyOn(event.note, event.velocity);
          } else if (held.delete(channelNote) && !anyHeld(event.note)) {
            notifyOff(event.note);
          }
        }
        inputs.set(input, { held, dampers, handler });
        input.addEventListener("midimessage", handler);
      }
      if (previousSustain !== anySustain()) notifySustain(anySustain());
      for (const note of dropped) if (!anyHeld(note)) notifyOff(note);
      setPorts([...inputs.keys()].map(describePort));
      setLastActivity((current) => current && [...inputs.keys()].some((input) => input.id === current.port.id) ? current : null);
      setStatus(inputs.size ? "connected" : "waiting");
    }

    midiAccess.addEventListener("statechange", syncInputs);
    syncInputs();
    return () => {
      midiAccess.removeEventListener("statechange", syncInputs);
      for (const [input, { handler }] of inputs) input.removeEventListener("midimessage", handler);
    };
  }, [access]);

  return { connect, status, activePort: lastActivity?.port ?? ports[0] ?? null, lastActivity };
}
