"use client";

import { useEffect, useId, useState } from "react";
import { ArrowLeft, ArrowRight, AudioLines, ChevronLeft, ChevronRight, ListOrdered, Play, RotateCcw, Usb } from "lucide-react";
import { useMedia, WIDE_VIEW } from "../lib/useMedia";
import { usePianoStore } from "../store/usePianoStore";
import { CHAPTERS, CHAPTER_IDS, noteName, type ChapterId } from "../types/piano";
import { ACTION_PHASE, computeActionState, PHASE_STEPS } from "../lib/mechanics/kinematics";
import { useActionPlayback } from "../lib/mechanics/useActionPlayback";
import { useMidi, MIDI_STATUS_LABELS } from "../lib/audio/useMidi";
import { PianoBoard } from "./PianoBoard";
import { LessonInspector } from "./LessonInspector";
import { SettingsPanel } from "./SettingsPanel";
import { keyLabel, shortcutCodes } from "../lib/preferences";

type Playback = ReturnType<typeof useActionPlayback>;

function LabHeader({ selectChapter, prepareAudio, midi, onSettingsChange }: {
  selectChapter: Playback["selectChapter"]; prepareAudio: Playback["prepareAudio"]; midi: ReturnType<typeof useMidi>;
  onSettingsChange: (open: boolean) => void;
}) {
  const chapter = usePianoStore((state) => state.chapter);
  return (
    <>
      <header className="masthead">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <svg width="25" height="25" viewBox="0 0 25 25" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round">
              <rect x="3" y="5" width="19" height="15" rx="1.5" /><path d="M8 5v15m4.5-15v15m4.5-15v15" />
              <path d="M7 5h2v8H7zm4.5 0h2v8h-2zM16 5h2v8h-2z" fill="currentColor" />
            </svg>
          </div>
          <h1>Inside the Piano</h1>
        </div>
        <div className="header-controls">
          <button type="button" className="midi-button" aria-label={MIDI_STATUS_LABELS[midi.status]} title={MIDI_STATUS_LABELS[midi.status]}
            disabled={["connecting", "connected", "waiting", "unavailable"].includes(midi.status)}
            onClick={() => { prepareAudio(); void midi.connect(); }}>
            <Usb size={17} aria-hidden="true" /><span>{MIDI_STATUS_LABELS[midi.status]}</span>
          </button>
          <SettingsPanel midi={midi} onOpenChange={onSettingsChange} prepareAudio={prepareAudio} />
        </div>
      </header>
      <div className="lesson-heading">
        <div>
          <p className="chapter-index">CHAPITRE {String(chapter).padStart(2, "0")} <span>/ 04</span></p>
          <h2>{CHAPTERS[chapter].title}</h2>
        </div>
        <nav className="chapters" aria-label="Chapitres">
          {CHAPTER_IDS.map((id) => <button type="button" key={id} onClick={() => selectChapter(id)}
            aria-current={id === chapter ? "step" : undefined} aria-label={`Chapitre ${id} · ${CHAPTERS[id].title}`}>
            <span>{String(id).padStart(2, "0")}</span><strong>{CHAPTERS[id].shortTitle}</strong>
          </button>)}
        </nav>
      </div>
    </>
  );
}

function PhaseControls({ seek, id }: { seek: Playback["seek"]; id: string }) {
  const phase = usePianoStore((state) => state.phase);
  const active = PHASE_STEPS.findLast((step) => phase >= step.phase) ?? PHASE_STEPS[0];
  const previous = PHASE_STEPS.findLast((step) => phase - step.phase > 0.001);
  const next = PHASE_STEPS.find((step) => step.phase - phase > 0.001);
  return (
    <div className="phase-controls" id={id}>
      <div className="phase-label"><label htmlFor="phase">Progression mécanique</label><span>{active.label} · {Math.round(phase * 100)} %</span></div>
      <input id="phase" type="range" min="0" max="1" step="0.01" value={phase} onChange={(event) => seek(Number(event.target.value))} />
      <div className="phase-options">
        <button type="button" className="icon-button" aria-label="Phase précédente" disabled={!previous} onClick={() => previous && seek(previous.phase)}><ChevronLeft size={17} /></button>
        {PHASE_STEPS.map((step) => <button type="button" key={step.phase} aria-pressed={step === active} onClick={() => seek(step.phase)}>{step.label}</button>)}
        <button type="button" className="icon-button" aria-label="Phase suivante" disabled={!next} onClick={() => next && seek(next.phase)}><ChevronRight size={17} /></button>
      </div>
    </div>
  );
}

function ActionBar({ playback }: { playback: Playback }) {
  const id = useId();
  const [steps, setSteps] = useState(false);
  const chapter = usePianoStore((state) => state.chapter);
  const pedals = usePianoStore((state) => state.pedals);
  const phase = usePianoStore((state) => state.phase);
  const instrument = usePianoStore((state) => state.activeInstrument);
  const desktop = useMedia(WIDE_VIEW);
  const setPedal = usePianoStore((state) => state.setPedal);
  const note = usePianoStore((state) => state.note);
  const playing = usePianoStore((state) => state.isPlaying);
  const preferences = usePianoStore((state) => state.preferences);
  const playCodes = shortcutCodes("play", preferences);
  const playKeys = playCodes.map((code) => keyLabel(code, preferences.layout)).join(" / ");
  const pedal = CHAPTERS[chapter].pedal;
  const needsRelease = chapter === 4 && phase >= ACTION_PHASE.held && phase < 1
    && !computeActionState(phase, desktop ? "grand" : instrument, pedals, chapter).canRepeat;
  const notes = [33, 45, 64, 84, 96];
  return (
    <section className="action-area" aria-label="Commandes de l’expérience">
      {chapter === 2 && <div className="note-picker" role="group" aria-label="Registre de la note">
        {[["Grave", 33], ["Médium", 45], ["Aigu", 84]].map(([label, midi]) => (
          <button key={midi} type="button" aria-pressed={note === midi} onClick={() => playback.selectNote(Number(midi))}>
            {label} <small>{noteName(Number(midi))}</small>
          </button>
        ))}
      </div>}
      {chapter === 3 && <div className="note-picker">
        <label htmlFor="damper-note">Note à tester</label>
        <select id="damper-note" value={note} onChange={(event) => playback.selectNote(Number(event.target.value))}>
          {Array.from(new Set([...notes, note])).sort((a, b) => a - b).map((midi) => <option key={midi} value={midi}>{noteName(midi)}</option>)}
        </select>
      </div>}
      {steps && <PhaseControls seek={playback.seek} id={id} />}
      <div className="action-bar">
        <div className="action-controls">
          <button type="button" className="primary-button" title={playKeys ? `Jouer la note (${playKeys})` : undefined} disabled={playing || needsRelease} onClick={() => playback.play()}>
            <Play size={16} fill="currentColor" aria-hidden="true" /> {playing ? "Lecture…" : "Jouer la note"}
          </button>
          <button type="button" className="soft-button" aria-expanded={steps} aria-controls={steps ? id : undefined} onClick={() => {
            setSteps(!steps);
            if (!steps && !desktop) {
              requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
            }
          }}>
            <ListOrdered size={17} aria-hidden="true" /> Pas à pas
          </button>
          <button type="button" className="soft-button" onClick={() => playback.play(true)}>
            <RotateCcw size={16} aria-hidden="true" /> Rejouer
          </button>
          {pedal && <button type="button" className="soft-button pedal-button" aria-pressed={pedals[pedal]} onClick={() => setPedal(pedal, !pedals[pedal])}>
            <AudioLines size={17} aria-hidden="true" /> {pedal === "sustain" ? "Pédale forte" : "Pédale douce"}
          </button>}
        </div>
        <div className="chapter-arrows" aria-label="Navigation entre chapitres">
          <button type="button" className="icon-button" aria-label="Chapitre précédent" disabled={chapter === 1}
            onClick={() => playback.selectChapter((chapter - 1) as ChapterId)}><ArrowLeft size={17} /></button>
          <button type="button" className="soft-button next-chapter" aria-label="Chapitre suivant" disabled={chapter === 4}
            onClick={() => playback.selectChapter((chapter + 1) as ChapterId)}><span>Chapitre suivant</span><ArrowRight size={17} /></button>
        </div>
      </div>
      {needsRelease && <p className="feedback" role="status">Relâchez davantage la touche pour réarmer le piano droit.</p>}
      {playback.audioError && <p className="feedback" role="status">Les échantillons audio sont indisponibles. Appuyez sur Rejouer pour réessayer.</p>}
    </section>
  );
}

export function PianoLab() {
  const playback = useActionPlayback();
  const setPedal = usePianoStore((state) => state.setPedal);
  const midi = useMidi({ onNoteOn: playback.onNoteOn, onNoteOff: playback.onNoteOff, onSustain: (down) => setPedal("sustain", down) });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const motionPreference = usePianoStore((state) => state.preferences.reducedMotion);
  const systemReduced = useMedia("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    void usePianoStore.persist?.rehydrate();
  }, []);

  return (
    <main className="lab mx-auto w-full" data-reduced-motion={motionPreference ?? systemReduced}>
      <LabHeader selectChapter={playback.selectChapter} prepareAudio={playback.prepareAudio} midi={midi} onSettingsChange={setSettingsOpen} />
      <div className="workspace grid items-stretch">
        <PianoBoard shortcutsEnabled={!settingsOpen} onPlay={() => {
          if (!usePianoStore.getState().isPlaying) void playback.play();
        }} />
        <LessonInspector />
      </div>
      <ActionBar playback={playback} />
    </main>
  );
}
