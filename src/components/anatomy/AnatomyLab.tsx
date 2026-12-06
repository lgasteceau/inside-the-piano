"use client";

import dynamic from "next/dynamic";
import { Box, Maximize, Minus, Plus, RotateCcw, RotateCw, X } from "lucide-react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useMedia, WIDE_VIEW } from "../../lib/useMedia";
import { usePianoStore } from "../../store/usePianoStore";
import { type InstrumentType, noteHasDamper, noteName } from "../../types/piano";
import { useLocale, useTranslations } from "../LocalePreference";
import { bindCameraKeyboard } from "../camera-navigation";
import {
  type AnatomyPart, counterpart, DIMENSIONS, INSTRUMENTS, isPresented, PART_IDS, PARTS,
  PRESENTATIONS, REFERENCE_NOTES, REGISTERS, SOUND_PATH, SYSTEMS, VISIBILITIES,
} from "./anatomy";
import { anatomyCopy, anatomyPartName } from "./anatomy-copy";
import type { ModelState } from "./anatomy-render";
import { AnatomyDiagram } from "./AnatomyDiagram";
import type { AnatomyState } from "./useAnatomy";

const AnatomyCanvas = dynamic(() => import("./AnatomyCanvas").then((module) => module.AnatomyCanvas), { ssr: false });

function AnatomyPanel({ model, sceneEnabled, anatomy }: {
  model: ModelState; sceneEnabled: boolean; anatomy: AnatomyState;
}) {
  const locale = useLocale();
  const t = useTranslations();
  const copy = anatomyCopy[locale];
  const [lost, setLost] = useState(false);
  const onLost = useCallback(() => setLost(true), []);
  const { instrument, selected, presentation } = model;

  function select(part: AnatomyPart) {
    usePianoStore.getState().setInstrument(instrument, true);
    anatomy.choosePart(part, false);
  }
  const { width, height, depth } = DIMENSIONS[instrument];
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  const diagram = <AnatomyDiagram model={model} rig={anatomy.rig} label={`${copy.preview} · ${t.instruments[instrument]}`} />;
  const part = selected && counterpart(selected, instrument);
  const fallback = !sceneEnabled || lost;

  return <section className="instrument-panel anatomy-panel" aria-label={t.instruments[instrument]} data-anatomy-instrument={instrument}>
    <header className="instrument-heading">
      <div>
        <h3>{t.instruments[instrument]}</h3>
        <p title={copy.dimensions}>{[width, height, depth].map((value) => format.format(value)).join(" × ")} m</p>
      </div>
    </header>
    <div className="instrument-viewport anatomy-viewport">
      {fallback ? diagram : <AnatomyCanvas {...{ model, onLost }} rig={anatomy.rig}
        label={`${t.view3d} · ${t.instruments[instrument]}`} onSelect={select} fallback={diagram} />}
    </div>
    {fallback && <span className="schematic-label">{copy.preview}</span>}
    {selected && <p className="part-tag" data-counterpart={Boolean(part)}>
      {part ? anatomyPartName(copy, part, instrument) : `${copy.families[PARTS[selected]]} · ${copy.noCounterpart}`}
      {part && !model.isolated && model.masks[PARTS[part]] === "hidden" ? ` · ${copy.visibilities.hidden}` : ""}
      {part && !model.isolated && model.masks[PARTS[part]] !== "hidden" && !isPresented(part, instrument, presentation)
        ? ` · ${copy.presentations[presentation]}` : ""}
    </p>}
  </section>;
}

function Systems({ anatomy, instrument, wide }: { anatomy: AnatomyState; instrument: InstrumentType; wide: boolean }) {
  const locale = useLocale();
  const copy = anatomyCopy[locale];
  const { selected, masks, isolated, choosePart, changeMask, resetMasks, register } = anatomy;
  const counterpartPart = selected && counterpart(selected, instrument);

  function chooseFromList(part: AnatomyPart) {
    if (wide && !counterpart(part, instrument)) {
      usePianoStore.getState().setInstrument(instrument === "grand" ? "upright" : "grand", true);
    }
    choosePart(part, true);
  }
  return <aside className="inspector anatomy-inspector" aria-labelledby="anatomy-systems">
    <div className="board-header">
      <h2 id="anatomy-systems">{copy.systems}</h2>
      <button type="button" className="anatomy-reset" onClick={resetMasks}
        disabled={SYSTEMS.every((system) => masks[system] === "visible")}>{copy.resetSystems}</button>
    </div>
    {selected && <div className="anatomy-detail" aria-live="polite">
      <div className="anatomy-detail-heading">
        <h3>{counterpartPart ? anatomyPartName(copy, counterpartPart, instrument) : copy.noCounterpart}</h3>
        <button type="button" className="icon-button" aria-label={copy.clearSelection} onClick={anatomy.clearSelection}>
          <X size={15} aria-hidden="true" />
        </button>
      </div>
      <p>{counterpartPart ? copy.parts[selected].body : copy.families[PARTS[selected]]}</p>
      {selected === "dampers" && register && !noteHasDamper(REFERENCE_NOTES[register]) && <p>{copy.noDamper}</p>}
      {masks[PARTS[selected]] === "hidden" && !isolated && <p>{copy.hidden}</p>}
      <button type="button" className="soft-button" disabled={!counterpartPart && !isolated}
        onClick={() => anatomy.setIsolated(!isolated)}>{isolated ? copy.exitIsolation : copy.isolate}</button>
    </div>}
    {SYSTEMS.map((system) => <section key={system} className="anatomy-system" aria-label={copy.families[system]}>
      <h3>{copy.families[system]}</h3>
      <fieldset className="anatomy-mask" aria-label={copy.families[system]}>
        {VISIBILITIES.map((state) => <button key={state} type="button" aria-pressed={masks[system] === state}
          onClick={() => changeMask(system, state)}>{copy.visibilities[state]}</button>)}
      </fieldset>
      <details className="anatomy-parts">
        <summary>{copy.partsHeading}</summary>
        <ul className="part-list">
          {PART_IDS.filter((part) => PARTS[part] === system && (wide || counterpart(part, instrument) || part === selected))
            .map((part) => <li key={part}><button type="button" aria-pressed={selected === part}
              onClick={() => chooseFromList(part)}>{anatomyPartName(copy, part, instrument)}</button></li>)}
        </ul>
      </details>
    </section>)}
  </aside>;
}

function ReferenceNotes({ anatomy, onMechanics }: { anatomy: AnatomyState; onMechanics: () => void }) {
  const locale = useLocale();
  const t = useTranslations();
  const copy = anatomyCopy[locale];
  return <section className="anatomy-notes" aria-labelledby="anatomy-notes">
    <div className="anatomy-note-head">
      <h3 id="anatomy-notes">{copy.notes}</h3>
      <fieldset className="anatomy-note-controls" aria-labelledby="anatomy-notes">
        {REGISTERS.map((register) => <button key={register} type="button" className="soft-button"
          aria-pressed={anatomy.register === register} onClick={() => anatomy.play(register)}>
          {copy.registers[register]} <span>{noteName(REFERENCE_NOTES[register], locale)}</span>
        </button>)}
      </fieldset>
    </div>
    <ol className="anatomy-sound-path" aria-label={copy.path}>
      {SOUND_PATH.map((stage) => <li key={stage} data-active={anatomy.stage === stage || anatomy.stage === "all"}>
        {copy.stages[stage]}
      </li>)}
    </ol>
    {anatomy.register === "treble" && <p className="anatomy-note-detail">{copy.noDamper}</p>}
    {anatomy.failedAudio && <p className="anatomy-note-detail" role="status">{t.audioError}</p>}
    <button type="button" className="primary-button anatomy-mechanics" onClick={onMechanics}>{copy.seeMechanics}</button>
  </section>;
}

export function AnatomyLab({ anatomy, reduced, shortcutsEnabled, onMechanics }: {
  anatomy: AnatomyState; reduced: boolean; shortcutsEnabled: boolean; onMechanics: () => void;
}) {
  const locale = useLocale();
  const t = useTranslations();
  const copy = anatomyCopy[locale];
  const wide = useMedia(WIDE_VIEW);
  const instrument = usePianoStore((state) => state.activeInstrument);
  const setInstrument = usePianoStore((state) => state.setInstrument);
  const [webgl, setWebgl] = useState(false);
  const { rig, presentation, setPresentation, masks, selected, isolated, register, stage } = anatomy;
  const preset = useSyncExternalStore(rig.subscribe, rig.getPreset, rig.getPreset);
  const views = [["three-quarter", "3/4"], ["profile", t.profile], ["top", t.top]] as const;

  useEffect(() => {
    if (reduced) return;
    try {
      const probe = document.createElement("canvas").getContext("webgl2");
      if (probe) {
        probe.getExtension("WEBGL_lose_context")?.loseContext();
        setWebgl(true);
      }
    } catch {
      setWebgl(false);
    }
  }, [reduced]);

  useEffect(() => {
    if (!shortcutsEnabled) return;
    return bindCameraKeyboard(window, rig.move, (action) => {
      if (action === "reset") rig.move("reset");
      if (action === "top") rig.toggleTop();
    }, () => usePianoStore.getState().preferences, false);
  }, [rig, shortcutsEnabled]);

  return <>
    <div className="lesson-heading anatomy-heading"><h2>{copy.heading}</h2></div>
    <div className="workspace grid items-start anatomy-workspace">
      <section className="board" aria-labelledby="anatomy-comparison">
        <div className="board-header anatomy-board-header">
          <div className="board-heading"><Box size={17} aria-hidden="true" /><h2 id="anatomy-comparison">{copy.comparison}</h2></div>
          <span className="anatomy-scale">{copy.scale}</span>
        </div>
        <fieldset className="instrument-switch" aria-label={t.instrument}>
          {INSTRUMENTS.map((item) => <button key={item} type="button" aria-pressed={item === instrument}
            onClick={() => setInstrument(item, true)}>{t.instruments[item]}</button>)}
        </fieldset>
        <div className="instrument-grid" data-paired={wide} data-presentation={presentation}>
          {(wide ? INSTRUMENTS : [instrument]).map((type) => <AnatomyPanel key={type}
            model={{ instrument: type, presentation, masks, selected, isolated: isolated ? selected : null, register, stage }}
            sceneEnabled={webgl && !reduced} anatomy={anatomy} />)}
        </div>
        <div className="board-tools anatomy-tools">
          <fieldset className="view-presets" aria-label={copy.presentation}>
            {PRESENTATIONS.map((item) => <button type="button" key={item}
              aria-pressed={presentation === item} onClick={() => setPresentation(item)}>{copy.presentations[item]}</button>)}
          </fieldset>
          <fieldset className="anatomy-camera-tools" aria-label={t.cameraControls}>
            <div className="view-presets">
              {views.map(([value, name]) => <button key={value} type="button" aria-pressed={preset === value}
                onClick={() => rig.choosePreset(value)}>{name}</button>)}
            </div>
            <div className="icon-tools">
              <button type="button" aria-label={t.rotateLeft} title={t.rotateLeft} onClick={() => rig.move("left")}><RotateCcw size={16} aria-hidden="true" /></button>
              <button type="button" aria-label={t.rotateRight} title={t.rotateRight} onClick={() => rig.move("right")}><RotateCw size={16} aria-hidden="true" /></button>
              <button type="button" aria-label={t.zoomOut} title={t.zoomOut} onClick={() => rig.move("zoom-out")}><Minus size={16} aria-hidden="true" /></button>
              <button type="button" aria-label={t.zoomIn} title={t.zoomIn} onClick={() => rig.move("zoom-in")}><Plus size={16} aria-hidden="true" /></button>
              <button type="button" aria-label={t.resetView} title={t.resetView} onClick={() => rig.move("reset")}><Maximize size={16} aria-hidden="true" /></button>
            </div>
          </fieldset>
        </div>
        <ReferenceNotes anatomy={anatomy} onMechanics={onMechanics} />
      </section>
      <Systems anatomy={anatomy} instrument={instrument} wide={wide} />
    </div>
  </>;
}
