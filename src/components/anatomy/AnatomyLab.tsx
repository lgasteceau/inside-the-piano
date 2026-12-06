"use client";

import { Box, Maximize, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMedia, WIDE_VIEW } from "../../lib/useMedia";
import { usePianoStore } from "../../store/usePianoStore";
import { type InstrumentType, noteHasDamper } from "../../types/piano";
import { useLocale, useTranslations } from "../LocalePreference";
import { bindCameraKeyboard } from "../camera-navigation";
import {
  type AnatomyPart, counterpart, DIMENSIONS, INSTRUMENTS, isPresented, PART_IDS, PARTS,
  presentationFor, REFERENCE_NOTES, SYSTEMS, VISIBILITIES,
} from "./anatomy";
import { anatomyCopy, anatomyPartName } from "./anatomy-copy";
import type { ModelState } from "./anatomy-render";
import { CameraControls, InstrumentSwitch, PresentationControls, ReferenceNotes } from "./AnatomyControls";
import { AnatomyObservatory } from "./AnatomyObservatory";
import { AnatomyScene, type SceneProps } from "./AnatomyScene";
import type { AnatomyState } from "./useAnatomy";

function AnatomyPanel({ model, sceneEnabled, onSceneLost, anatomy, paused, onObservatory }: {
  model: ModelState; sceneEnabled: boolean; onSceneLost: SceneProps["onSceneLost"]; anatomy: AnatomyState;
  paused: boolean; onObservatory: (instrument: InstrumentType) => void;
}) {
  const locale = useLocale();
  const t = useTranslations();
  const copy = anatomyCopy[locale];
  const { instrument, selected, amount } = model;

  function select(part: AnatomyPart) {
    usePianoStore.getState().setInstrument(instrument, true);
    anatomy.choosePart(part, false);
  }
  const { width, height, depth } = DIMENSIONS[instrument];
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  const part = selected && counterpart(selected, instrument);

  return <section className="instrument-panel anatomy-panel" aria-label={t.instruments[instrument]} data-anatomy-instrument={instrument}>
    <header className="instrument-heading">
      <div>
        <h3>{t.instruments[instrument]}</h3>
        <p title={copy.dimensions}>{[width, height, depth].map((value) => format.format(value)).join(" × ")} m</p>
      </div>
    </header>
    <button type="button" className="anatomy-observatory-entry soft-button" aria-label={`${copy.openObservatory} · ${t.instruments[instrument]}`}
      aria-haspopup="dialog" aria-keyshortcuts="F" title={`${copy.openObservatory} (F)`}
      onClick={() => onObservatory(instrument)}>
      <Maximize size={15} aria-hidden="true" /> <span>{copy.observatory}</span>
    </button>
    <div className="instrument-viewport anatomy-viewport">
      {!paused && <AnatomyScene {...{ model, sceneEnabled, onSceneLost }} rig={anatomy.rig} onSelect={select} />}
    </div>
    {!sceneEnabled && !paused && <span className="schematic-label">{copy.preview}</span>}
    {selected && <p className="part-tag" data-counterpart={Boolean(part)}>
      {part ? anatomyPartName(copy, part, instrument) : `${copy.families[PARTS[selected]]} · ${copy.noCounterpart}`}
      {part && !model.isolated && model.masks[PARTS[part]] === "hidden" ? ` · ${copy.visibilities.hidden}` : ""}
      {part && !model.isolated && model.masks[PARTS[part]] !== "hidden" && !isPresented(part, instrument, amount)
        ? ` · ${copy.closed}` : ""}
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

export function AnatomyLab({ anatomy, reduced, shortcutsEnabled, onMechanics }: {
  anatomy: AnatomyState; reduced: boolean; shortcutsEnabled: boolean; onMechanics: () => void;
}) {
  const locale = useLocale();
  const copy = anatomyCopy[locale];
  const wide = useMedia(WIDE_VIEW);
  const instrument = usePianoStore((state) => state.activeInstrument);
  const setInstrument = usePianoStore((state) => state.setInstrument);
  const [webgl, setWebgl] = useState(false);
  const [observatory, setObservatory] = useState(false);
  const [lost, setLost] = useState<Partial<Record<InstrumentType, boolean>>>({});
  const dialogRef = useRef<HTMLDialogElement>(null);
  const entryFocus = useRef<HTMLElement | null>(null);
  const { rig, amount, setAmount, masks, selected, isolated, register, stage } = anatomy;

  const onSceneLost = useCallback((type: InstrumentType) => {
    setLost((previous) => previous[type] ? previous : { ...previous, [type]: true });
  }, []);

  const openObservatory = useCallback((type: InstrumentType) => {
    const active = document.activeElement;
    entryFocus.current = active instanceof HTMLElement && active !== document.body ? active : null;
    setInstrument(type, true);
    setObservatory(true);
  }, [setInstrument]);

  function dismissObservatory() {
    setObservatory(false);
    requestAnimationFrame(() => {
      const trigger = entryFocus.current;
      const current = usePianoStore.getState().activeInstrument;
      const entry = trigger?.isConnected ? trigger
        : document.querySelector<HTMLElement>(`[data-anatomy-instrument="${current}"] .anatomy-observatory-entry`);
      entry?.focus({ preventScroll: true });
    });
  }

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
    function openWithKeyboard(event: KeyboardEvent) {
      if (event.code !== "KeyF" || event.defaultPrevented || event.isComposing
        || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest("input, select, textarea, [contenteditable]:not([contenteditable=false])")) return;
      event.preventDefault();
      if (event.repeat || dialogRef.current?.open) return;
      openObservatory(usePianoStore.getState().activeInstrument);
    }

    window.addEventListener("keydown", openWithKeyboard, true);
    return () => window.removeEventListener("keydown", openWithKeyboard, true);
  }, [openObservatory, shortcutsEnabled]);

  useEffect(() => {
    if (!shortcutsEnabled) return;
    return bindCameraKeyboard(window, rig.move, (action) => {
      if (action === "reset") rig.move("reset");
      if (action === "top") rig.toggleTop();
    }, () => usePianoStore.getState().preferences, false, () => dialogRef.current);
  }, [rig, shortcutsEnabled]);

  function setComparisonInstrument(type: InstrumentType) {
    setInstrument(type, true);
  }

  function sceneEnabled(type: InstrumentType) {
    return webgl && !reduced && !lost[type];
  }

  return <>
    <div className="lesson-heading anatomy-heading"><h2>{copy.heading}</h2></div>
    <div className="workspace grid items-start anatomy-workspace">
      <section className="board" aria-labelledby="anatomy-comparison">
        <div className="board-header anatomy-board-header">
          <div className="board-heading"><Box size={17} aria-hidden="true" /><h2 id="anatomy-comparison">{copy.comparison}</h2></div>
          <span className="anatomy-scale">{copy.scale}</span>
        </div>
        <InstrumentSwitch instrument={instrument} setInstrument={setComparisonInstrument} className="instrument-switch" />
        <div className="instrument-grid" data-paired={wide} data-presentation={presentationFor(amount)}>
          {(wide ? INSTRUMENTS : [instrument]).map((type) => <AnatomyPanel key={type}
            model={{ instrument: type, amount, masks, selected, isolated: isolated ? selected : null, register, stage }}
            sceneEnabled={sceneEnabled(type)} anatomy={anatomy} paused={observatory} {...{ onSceneLost }} onObservatory={openObservatory} />)}
        </div>
        <div className="board-tools anatomy-tools">
          <PresentationControls {...{ amount, setAmount }} />
          <CameraControls rig={rig} />
        </div>
        <ReferenceNotes anatomy={anatomy} onMechanics={onMechanics} />
      </section>
      <Systems anatomy={anatomy} instrument={instrument} wide={wide} />
    </div>
    {observatory && <AnatomyObservatory anatomy={anatomy} rig={rig} dialogRef={dialogRef} onDismiss={dismissObservatory}
      setInstrument={setComparisonInstrument} sceneEnabled={sceneEnabled(instrument)} onSceneLost={onSceneLost}
      model={{ instrument, amount, masks, selected: isolated ? null : selected, isolated: null, register, stage }}
      onSelect={isolated ? undefined : (part) => anatomy.choosePart(part, false)} />}
  </>;
}
