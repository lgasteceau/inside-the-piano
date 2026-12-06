"use client";

import { type RefObject, useId, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, AudioLines, ChevronLeft, ChevronRight, ListOrdered, Play, RotateCcw, Usb } from "lucide-react";
import { useMedia, WIDE_VIEW } from "../lib/useMedia";
import { usePianoStore } from "../store/usePianoStore";
import { CHAPTERS, CHAPTER_IDS, noteHasDamper, noteName, type ChapterId } from "../types/piano";
import { ACTION_PHASE, computeActionState, PHASE_STEPS } from "../lib/mechanics/kinematics";
import { useActionPlayback } from "../lib/mechanics/useActionPlayback";
import { useMidi } from "../lib/audio/useMidi";
import { PianoBoard } from "./PianoBoard";
import { LessonInspector } from "./LessonInspector";
import { SettingsPanel } from "./SettingsPanel";
import { keyLabel, shortcutCodes } from "../lib/preferences";
import { localeNames, localePaths, type Locale } from "../data/locales";
import { PianoMark } from "./PianoMark";
import { useLocale, useTranslations } from "./LocalePreference";
import { CHAPTER_ONE_PART, REFERENCE_NOTES } from "./anatomy/anatomy";
import { anatomyCopy } from "./anatomy/anatomy-copy";
import { useAnatomy } from "./anatomy/useAnatomy";

const AnatomyLab = dynamic(() => import("./anatomy/AnatomyLab").then((module) => module.AnatomyLab), { ssr: false });

type Playback = ReturnType<typeof useActionPlayback>;
type LabMode = "anatomy" | "mechanics";

function LabHeader({ selectChapter, prepareAudio, midi, onSettingsChange, mode, onMode, mechanicsButton }: {
  selectChapter: Playback["selectChapter"]; prepareAudio: Playback["prepareAudio"]; midi: ReturnType<typeof useMidi>;
  onSettingsChange: (open: boolean) => void;
  mode: LabMode;
  onMode: (mode: LabMode) => void;
  mechanicsButton: RefObject<HTMLButtonElement | null>;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const copy = anatomyCopy[locale];
  const setLocale = usePianoStore((state) => state.setLocale);
  const chapter = usePianoStore((state) => state.chapter);
  const router = useRouter();

  function chooseLocale(next: Locale) {
    setLocale(next);
    router.replace(localePaths[next], { scroll: false });
  }

  return (
    <>
      <header className="masthead">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <PianoMark size={25} />
          </div>
          <h1>Inside the Piano</h1>
        </div>
        <div className="header-controls">
          <div className="locale-selector" role="group" aria-label={t.language}>
            <button type="button" lang="fr" aria-label={localeNames.fr} aria-pressed={locale === "fr"} onClick={() => chooseLocale("fr")}>FR</button>
            <button type="button" lang="en" aria-label={localeNames.en} aria-pressed={locale === "en"} onClick={() => chooseLocale("en")}>EN</button>
          </div>
          <button type="button" className="midi-button" aria-label={t.midi[midi.status]} title={t.midi[midi.status]}
            disabled={["connecting", "connected", "waiting", "unavailable"].includes(midi.status)}
            onClick={() => { prepareAudio(); void midi.connect(); }}>
            <Usb size={17} aria-hidden="true" /><span>{t.midi[midi.status]}</span>
          </button>
          <SettingsPanel midi={midi} onOpenChange={onSettingsChange} prepareAudio={prepareAudio} />
        </div>
      </header>
      <nav className="lab-mode" aria-label={copy.mode}>
        {(["anatomy", "mechanics"] as const).map((item) => <button key={item} type="button"
          ref={item === "mechanics" ? mechanicsButton : undefined} aria-pressed={mode === item} onClick={() => onMode(item)}>{copy[item]}</button>)}
      </nav>
      {mode === "mechanics" && <div className="lesson-heading">
        <div>
          <p className="chapter-index">{t.chapter.toLocaleUpperCase(locale)} {String(chapter).padStart(2, "0")} <span>/ 04</span></p>
          <h2>{t.chapters[chapter].title}</h2>
        </div>
        <nav className="chapters" aria-label={t.chapterList}>
          {CHAPTER_IDS.map((id) => <button type="button" key={id} onClick={() => selectChapter(id)}
            aria-current={id === chapter ? "step" : undefined} aria-label={`${t.chapter} ${id} · ${t.chapters[id].title}`}>
            <span>{String(id).padStart(2, "0")}</span><strong>{t.chapters[id].shortTitle}</strong>
          </button>)}
        </nav>
      </div>}
    </>
  );
}

function PhaseControls({ seek, id }: { seek: Playback["seek"]; id: string }) {
  const t = useTranslations();
  const phase = usePianoStore((state) => state.phase);
  const active = PHASE_STEPS.findLast((step) => phase >= step.phase) ?? PHASE_STEPS[0];
  const previous = PHASE_STEPS.findLast((step) => phase - step.phase > 0.001);
  const next = PHASE_STEPS.find((step) => step.phase - phase > 0.001);
  return (
    <div className="phase-controls" id={id}>
      <div className="phase-label"><label htmlFor="phase">{t.actionProgress}</label><span>{t.phases[active.id]} · {Math.round(phase * 100)} %</span></div>
      <input id="phase" type="range" min="0" max="1" step="0.01" value={phase} onChange={(event) => seek(Number(event.target.value))} />
      <div className="phase-options">
        <button type="button" className="icon-button" aria-label={t.previousPhase} disabled={!previous} onClick={() => previous && seek(previous.phase)}><ChevronLeft size={17} /></button>
        {PHASE_STEPS.map((step) => <button type="button" key={step.phase} aria-pressed={step === active} onClick={() => seek(step.phase)}>{t.phases[step.id]}</button>)}
        <button type="button" className="icon-button" aria-label={t.nextPhase} disabled={!next} onClick={() => next && seek(next.phase)}><ChevronRight size={17} /></button>
      </div>
    </div>
  );
}

function ActionBar({ playback }: { playback: Playback }) {
  const t = useTranslations();
  const locale = useLocale();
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
  const playKeys = playCodes.map((code) => keyLabel(code, preferences.layout, locale)).join(" / ");
  const pedal = CHAPTERS[chapter].pedal;
  const needsRelease = chapter === 4 && phase >= ACTION_PHASE.held && phase < 1
    && !computeActionState(phase, desktop ? "grand" : instrument, pedals, chapter).canRepeat;
  const notes = [33, 45, 64, 84, 96];
  return (
    <section className="action-area" aria-label={t.labControls}>
      {chapter === 2 && <div className="note-picker" role="group" aria-label={t.noteRegister}>
        {([[t.bass, 33], [t.middle, 45], [t.treble, 84]] as const).map(([label, midi]) => (
          <button key={midi} type="button" aria-pressed={note === midi} onClick={() => playback.selectNote(midi)}>
            {label} <small>{noteName(midi, locale)}</small>
          </button>
        ))}
      </div>}
      {chapter === 3 && <div className="note-picker">
        <label htmlFor="damper-note">{t.testNote}</label>
        <select id="damper-note" value={note} onChange={(event) => playback.selectNote(Number(event.target.value))}>
          {Array.from(new Set([...notes, note])).sort((a, b) => a - b).map((midi) => <option key={midi} value={midi}>{noteName(midi, locale)}</option>)}
        </select>
      </div>}
      {steps && <PhaseControls seek={playback.seek} id={id} />}
      <div className="action-bar">
        <div className="action-controls">
          <button type="button" className="primary-button" title={playKeys ? `${t.playNote} (${playKeys})` : undefined} disabled={playing || needsRelease} onClick={() => playback.play()}>
            <Play size={16} fill="currentColor" aria-hidden="true" /> {playing ? t.playing : t.playNote}
          </button>
          <button type="button" className="soft-button" aria-expanded={steps} aria-controls={steps ? id : undefined} onClick={() => {
            setSteps(!steps);
            if (!steps && !desktop) {
              requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
            }
          }}>
            <ListOrdered size={17} aria-hidden="true" /> {t.stepByStep}
          </button>
          <button type="button" className="soft-button" onClick={() => playback.play(true)}>
            <RotateCcw size={16} aria-hidden="true" /> {t.replay}
          </button>
          {pedal && <button type="button" className="soft-button pedal-button" aria-pressed={pedals[pedal]} onClick={() => setPedal(pedal, !pedals[pedal])}>
            <AudioLines size={17} aria-hidden="true" /> {pedal === "sustain" ? t.sustainPedal : t.softPedal}
          </button>}
        </div>
        <div className="chapter-arrows" role="group" aria-label={t.chapterNavigation}>
          <button type="button" className="icon-button" aria-label={t.previousChapter} disabled={chapter === 1}
            onClick={() => playback.selectChapter((chapter - 1) as ChapterId)}><ArrowLeft size={17} /></button>
          <button type="button" className="soft-button next-chapter" aria-label={t.nextChapter} disabled={chapter === 4}
            onClick={() => playback.selectChapter((chapter + 1) as ChapterId)}><span>{t.nextChapter}</span><ArrowRight size={17} /></button>
        </div>
      </div>
      {needsRelease && <p className="feedback" role="status">{t.releaseFurther}</p>}
      {playback.audioError && <p className="feedback" role="status">{t.audioError}</p>}
    </section>
  );
}

export function PianoLab() {
  const playback = useActionPlayback();
  const [mode, setMode] = useState<LabMode>("mechanics");
  const mechanicsButton = useRef<HTMLButtonElement>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const motionPreference = usePianoStore((state) => state.preferences.reducedMotion);
  const systemReduced = useMedia("(prefers-reduced-motion: reduce)");
  const reduced = motionPreference ?? systemReduced;
  const anatomy = useAnatomy(reduced);
  const midi = useMidi({
    onNoteOn: (note, velocity) => { if (mode === "mechanics") playback.onNoteOn(note, velocity); },
    onNoteOff: (note) => { if (mode === "mechanics") playback.onNoteOff(note); },
    onSustain: (down) => { if (mode === "mechanics") usePianoStore.getState().setPedal("sustain", down); },
  });

  function changeMode(next: LabMode) {
    if (mode === next) return;
    if (next === "anatomy") playback.pause();
    else anatomy.stop();
    setMode(next);
  }

  function openMechanics() {
    const store = usePianoStore.getState();
    const note = anatomy.register ? REFERENCE_NOTES[anatomy.register] : store.note;
    const part = anatomy.selected && CHAPTER_ONE_PART[anatomy.selected];
    changeMode("mechanics");
    playback.selectChapter(1);
    playback.selectNote(note);
    if (part && (part !== "damper" || noteHasDamper(note))) store.selectPart(part);
    mechanicsButton.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  return (
    <main className="lab mx-auto w-full" data-reduced-motion={reduced} data-lab-mode={mode}>
      <LabHeader selectChapter={playback.selectChapter} prepareAudio={playback.prepareAudio} midi={midi}
        onSettingsChange={setSettingsOpen} mode={mode} onMode={changeMode} mechanicsButton={mechanicsButton} />
      {mode === "anatomy"
        ? <AnatomyLab {...{ anatomy, reduced }} shortcutsEnabled={!settingsOpen} onMechanics={openMechanics} />
        : <>
          <div className="workspace grid items-stretch">
            <PianoBoard shortcutsEnabled={!settingsOpen} onPlay={() => {
              if (!usePianoStore.getState().isPlaying) void playback.play();
            }} />
            <LessonInspector />
          </div>
          <ActionBar playback={playback} />
        </>}
    </main>
  );
}
