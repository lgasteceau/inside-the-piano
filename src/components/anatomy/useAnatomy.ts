"use client";

import { useEffect, useRef, useState } from "react";
import { attackNote, releaseNote, stopAllNotes } from "../../lib/audio/audioEngine";
import { usePianoStore } from "../../store/usePianoStore";
import {
  type AnatomyPart, type Register, type SoundStage, type Visibility, type System,
  INTERNAL_PARTS, PARTS, PRESENTATION_AMOUNTS, REFERENCE_NOTES, VISIBLE_SYSTEMS,
} from "./anatomy";
import { createAnatomyCamera } from "./anatomy-camera";

interface ReferenceRun {
  timers: number[];
}

function clearRun(run: ReferenceRun) {
  for (const timer of run.timers) window.clearTimeout(timer);
  stopAllNotes();
}

export function useAnatomy(reduced: boolean) {
  const [rig] = useState(createAnatomyCamera);
  const [amount, setAmount] = useState<number>(PRESENTATION_AMOUNTS.whole);
  const [masks, setMasks] = useState(VISIBLE_SYSTEMS);
  const [selected, setSelected] = useState<AnatomyPart | null>(null);
  const [isolated, setIsolated] = useState(false);
  const [register, setRegister] = useState<Register | null>(null);
  const [stage, setStage] = useState<SoundStage | "all" | null>(null);
  const [failedAudio, setFailedAudio] = useState(false);
  const run = useRef<ReferenceRun | null>(null);

  useEffect(() => () => {
    if (run.current) clearRun(run.current);
    run.current = null;
  }, []);

  function choosePart(part: AnatomyPart, fromList: boolean) {
    setSelected(part);
    if (fromList && !isolated && amount === PRESENTATION_AMOUNTS.whole && masks[PARTS[part]] !== "hidden" && INTERNAL_PARTS.has(part)) {
      setAmount(PRESENTATION_AMOUNTS.open);
    }
  }

  function clearSelection() {
    setSelected(null);
    setIsolated(false);
  }

  function changeMask(system: System, visibility: Visibility) {
    setMasks((current) => ({ ...current, [system]: visibility }));
  }

  function stop() {
    if (run.current) clearRun(run.current);
    run.current = null;
    setStage(null);
  }

  function play(next: Register, allowOpenWhenIsolated = false) {
    stop();
    if (amount === PRESENTATION_AMOUNTS.whole && masks.cabinet === "visible" && (allowOpenWhenIsolated || !isolated)) {
      setAmount(PRESENTATION_AMOUNTS.open);
    }
    setRegister(next);
    setFailedAudio(false);
    const current: ReferenceRun = { timers: [] };
    run.current = current;

    function later(ms: number, callback: () => void) {
      current.timers.push(window.setTimeout(() => {
        if (run.current === current) callback();
      }, ms));
    }

    setStage(reduced ? "all" : "strings");
    if (!reduced) {
      later(330, () => {
        setStage("bridge");
        later(350, () => {
          setStage("board");
          later(670, () => setStage(null));
        });
      });
    }
    const note = REFERENCE_NOTES[next];
    if (!usePianoStore.getState().preferences.muted) {
      void attackNote(note).then(() => {
        if (run.current === current) later(660, () => releaseNote(note, { ignoreSustain: true }));
      }).catch(() => {
        if (run.current === current) setFailedAudio(true);
      });
    }
  }

  return {
    rig, amount, setAmount, masks, changeMask, resetMasks: () => setMasks(VISIBLE_SYSTEMS),
    selected, choosePart, clearSelection, isolated, setIsolated, register, stage: reduced && stage ? "all" : stage, play, stop, failedAudio,
  };
}

export type AnatomyState = ReturnType<typeof useAnatomy>;
