"use client";

import { useEffect, useRef, useState } from "react";
import { WIDE_VIEW } from "../useMedia";
import { usePianoStore } from "../../store/usePianoStore";
import { attackNote, initializeAudio, releaseNote, setAudioPedals, setAudioPreferences, stopAllNotes } from "../audio/audioEngine";
import { ACTION_PHASE, computeActionState, PHASE_STEPS } from "./kinematics";

const store = usePianoStore;
const { strike, held } = ACTION_PHASE;

interface VisualRun {
  frame: number | null;
  note: number;
  source: "demo" | "midi";
}

export function useActionPlayback() {
  const visual = useRef<VisualRun | null>(null);
  const [audioError, setAudioError] = useState(false);

  useEffect(() => {
    setAudioPreferences(store.getState().preferences);
    const unsubscribe = store.subscribe((state, previous) => {
      if (state.pedals !== previous.pedals) setAudioPedals(state.pedals);
      if (state.preferences.volume !== previous.preferences.volume || state.preferences.muted !== previous.preferences.muted) {
        setAudioPreferences(state.preferences);
      }
    });
    return () => {
      unsubscribe();
      if (visual.current?.frame != null) cancelAnimationFrame(visual.current.frame);
      visual.current = null;
      stopAllNotes();
    };
  }, []);

  function reportAudioError() {
    setAudioError(true);
  }

  function prepareAudio() {
    setAudioError(false);
    if (!store.getState().preferences.muted) void initializeAudio().catch(reportAudioError);
  }

  function playSound(note: number, velocity = 0.75) {
    if (!store.getState().preferences.muted) void attackNote(note, velocity).catch(reportAudioError);
  }

  function cancelVisual(repeatFrom: number | null = null) {
    const run = visual.current;
    if (run?.frame != null) cancelAnimationFrame(run.frame);
    if (run?.source === "demo") releaseNote(run.note);
    visual.current = null;
    store.getState().setPlaying(false, repeatFrom);
  }

  function animate(
    run: VisualRun,
    from: number,
    to: number,
    duration: number,
    onPhase?: (phase: number) => void,
    done?: () => void,
  ) {
    let previousFrame = performance.now();
    let elapsed = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function frame(time: number) {
      if (visual.current !== run) return;
      const state = store.getState();
      const rate = run.source === "demo" ? state.preferences.playbackRate : 1;
      elapsed += Math.max(0, time - previousFrame) * rate;
      previousFrame = time;
      const progress = Math.min(1, elapsed / duration);
      const phase = from + (to - from) * progress;
      if (state.preferences.reducedMotion ?? reducedMotion.matches) {
        const pose = progress === 1 ? to : PHASE_STEPS.findLast((step) => phase >= step.phase)?.phase ?? from;
        if (pose >= from && pose > state.phase) state.setPhase(pose);
      } else {
        state.setPhase(phase);
      }
      onPhase?.(phase);
      if (progress < 1) run.frame = requestAnimationFrame(frame);
      else {
        run.frame = null;
        done?.();
      }
    }
    run.frame = requestAnimationFrame(frame);
  }

  async function play(replay = false) {
    const state = store.getState();
    const partial = !replay && state.chapter === 4 && state.phase >= held && state.phase < 1;
    const instrument = window.matchMedia(WIDE_VIEW).matches ? "grand" : state.activeInstrument;
    if (partial && !computeActionState(state.phase, instrument, state.pedals, 4).canRepeat) {
      return;
    }
    cancelVisual();
    setAudioError(false);
    const run: VisualRun = { note: state.note, source: "demo", frame: null };
    visual.current = run;
    state.setPlaying(true, partial ? state.phase : null);
    let audioReady = true;
    try {
      if (!state.preferences.muted) await initializeAudio();
    } catch {
      audioReady = false;
      if (visual.current === run) reportAudioError();
    }
    if (visual.current !== run) return;
    const startPhase = partial ? 0.24 : 0;
    state.setPhase(startPhase);
    let attacked = false;
    let released = false;
    animate(run, startPhase, 1, (1 - startPhase) * 1450, (phase) => {
      if (!attacked && phase >= strike) {
        attacked = true;
        if (audioReady) playSound(run.note);
      }
      if (!released && phase >= 0.93) {
        released = true;
        releaseNote(run.note);
      }
    }, () => {
      visual.current = null;
      store.getState().setPlaying(false);
    });
  }

  function seek(phase: number) {
    const state = store.getState();
    const alreadySounding = visual.current?.source === "demo" && visual.current.frame === null && !state.isPlaying;
    if (alreadySounding && phase >= strike && phase < 0.93) {
      state.setPhase(phase);
      return;
    }
    cancelVisual();
    state.setPhase(phase);
    if (state.phase < strike && phase >= strike && phase < 0.93) {
      prepareAudio();
      visual.current = { note: state.note, source: "demo", frame: null };
      playSound(state.note);
    }
  }

  function onNoteOn(note: number, velocity: number) {
    cancelVisual();
    const state = store.getState();
    state.setNote(note);
    state.setPhase(strike);
    state.setPlaying(true);
    const run: VisualRun = { note, source: "midi", frame: null };
    visual.current = run;
    playSound(note, velocity);
    animate(run, strike, held, 145);
  }

  function onNoteOff(note: number) {
    releaseNote(note);
    const run = visual.current;
    if (!run || run.source !== "midi" || run.note !== note) return;
    if (run.frame != null) cancelAnimationFrame(run.frame);
    animate(run, Math.max(held, store.getState().phase), 1, 200, undefined, () => {
      visual.current = null;
      store.getState().setPlaying(false);
    });
  }

  function selectChapter(chapter: ReturnType<typeof store.getState>["chapter"]) {
    cancelVisual();
    stopAllNotes();
    store.getState().setChapter(chapter);
  }

  function selectNote(note: number) {
    cancelVisual();
    stopAllNotes();
    store.getState().setNote(note);
    store.getState().setPhase(0);
  }

  function pause() {
    cancelVisual(store.getState().repeatFrom);
    stopAllNotes();
  }

  return { audioError, play, seek, selectChapter, selectNote, onNoteOn, onNoteOff, prepareAudio, pause };
}
