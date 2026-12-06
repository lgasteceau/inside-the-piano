"use client";

import { useState, type KeyboardEvent } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  ArrowDown, ArrowRight, AudioLines, CircleDot, Crosshair, Feather, Hammer, Layers2, MoveDown, Piano, Waves, X,
} from "lucide-react";
import { usePianoStore } from "../store/usePianoStore";
import { ACTION_PHASE, computeActionState, phaseDuringRepeat, PHASE_STEPS } from "../lib/mechanics/kinematics";
import { CHAPTERS, noteHasDamper, noteName, stringCount, type PartId } from "../types/piano";
import { partForInstrument, partVisible } from "./piano-view";

import { useLocale, useTranslations } from "./LocalePreference";

const icons = {
  key: Piano, action: Layers2, jack: MoveDown, hammer: Hammer, damper: Feather, strings: AudioLines,
  bridge: Crosshair, soundboard: Waves, "repetition-lever": CircleDot, "bridle-strap": Layers2, "return-spring": Waves,
} satisfies Record<PartId, typeof Piano>;

function Overview() {
  const t = useTranslations();
  const chapter = usePianoStore((state) => state.chapter);
  const content = t.chapters[chapter];
  return (
    <>
      <h3 className="inspector-question">{content.question}</h3>
      <p className="overview-copy">{content.overview}</p>
      <div className="comparison-notes">
        <div><span className="comparison-icon"><ArrowDown size={17} /></span>
          <div><h4>{t.instruments.grand}</h4><p>{t.comparisons[chapter].grand}</p></div></div>
        <div><span className="comparison-icon"><ArrowRight size={17} /></span>
          <div><h4>{t.instruments.upright}</h4><p>{t.comparisons[chapter].upright}</p></div></div>
      </div>
    </>
  );
}

function Pieces() {
  const t = useTranslations();
  const state = usePianoStore(useShallow(({ chapter, note, selectedPartId, hoveredPartId, selectPart, hoverPart, focusPart }) =>
    ({ chapter, note, selectedPartId, hoveredPartId, selectPart, hoverPart, focusPart })));
  const ids = CHAPTERS[state.chapter].visibleParts.filter((id) =>
    partVisible(state, id, "grand") || partVisible(state, id, "upright"));
  return (
    <>
      <div className="section-title"><h3>{t.lessonParts}</h3>
        {state.selectedPartId && <button type="button" className="icon-button" aria-label={t.clearSelection} onClick={() => state.selectPart(null)}><X size={15} /></button>}
      </div>
      <ul className="part-list">
        {ids.map((id) => {
          const Icon = icons[id];
          const chosen = state.selectedPartId === id;
          return (
            <li key={id}>
              <button type="button" aria-pressed={chosen} data-highlight={state.hoveredPartId === id}
                onClick={() => state.focusPart(id)}
                onPointerEnter={() => state.hoverPart(id)} onPointerLeave={() => state.hoverPart(null)}>
                <Icon size={16} aria-hidden="true" /><span>{t.parts[id].name}</span>
              </button>
              {chosen && <p>{t.parts[id].role}</p>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Mechanism() {
  const t = useTranslations();
  const chapter = usePianoStore((state) => state.chapter);
  const phase = usePianoStore((state) => state.phase);
  const pedals = usePianoStore((state) => state.pedals);
  const note = usePianoStore((state) => state.note);
  const amplified = usePianoStore((state) => state.preferences.amplified);
  const repeatFrom = usePianoStore((state) => state.repeatFrom);
  const grand = computeActionState(phaseDuringRepeat(phase, repeatFrom, "grand"), "grand", pedals, chapter, amplified);
  const upright = computeActionState(phaseDuringRepeat(phase, repeatFrom, "upright"), "upright", pedals, chapter, amplified);
  const current = PHASE_STEPS.findLast((step) => phase >= step.phase) ?? PHASE_STEPS[0];
  const damper = !noteHasDamper(note) ? t.noDamperRegister : grand.damperOpen ? t.freeStrings : t.dampedStrings;
  return (
    <>
      <h3 className="inspector-question">{t.strikeCycle}</h3>
      <ol className="mechanism-steps">
        {PHASE_STEPS.map((step) => (
          <li key={step.phase} aria-current={step === current ? "step" : undefined}>
            <span>{t.phases[step.id]}</span><span>{Math.round(step.phase * 100)} %</span>
          </li>
        ))}
      </ol>
      <p className="inspector-caption">{amplified ? t.movementAmplified : t.movementReference}</p>
      {chapter === 3 && <p className="state-line">{damper}</p>}
      {chapter === 4 && <p className="state-line">
        {pedals.unaCorda
          ? t.softDown
          : t.softUp}
      </p>}
      {chapter === 4 && <dl className="measure-list">
        <div><dt>{t.grandShort}</dt><dd>{grand.canRepeat ? t.resetReady : t.notReset}</dd></div>
        <div><dt>{t.uprightShort}</dt><dd>{upright.canRepeat ? t.resetReady : t.notReset}</dd></div>
      </dl>}
    </>
  );
}

function Measures() {
  const t = useTranslations();
  const chapter = usePianoStore((state) => state.chapter);
  const note = usePianoStore((state) => state.note);
  const locale = useLocale();
  const count = stringCount(note);
  const frequency = 440 * 2 ** ((note - 69) / 12);
  return (
    <>
      <h3 className="inspector-question">{t.observedNote}</h3>
      <dl className="measure-list">
        <div><dt>{t.note}</dt><dd>{noteName(note, locale)}</dd></div>
        <div><dt>{t.frequency}</dt><dd>{frequency.toLocaleString(locale, { maximumFractionDigits: 2 })} Hz</dd></div>
        <div><dt>{t.modelStrings}</dt><dd>{count}</dd></div>
        <div><dt>{t.material}</dt><dd>{note < 54 ? t.copperWoundSteel : t.steel}</dd></div>
        <div><dt>{t.damper}</dt><dd>{noteHasDamper(note) ? t.present : t.absent}</dd></div>
      </dl>
      {chapter === 2 ? <><p className="formula">f = (1 / 2L) × √(T / μ)</p>
        <p className="inspector-caption">{t.frequencyFormula}</p></>
        : chapter === 4 ? <p className="inspector-caption">{t.repetitionMeasure(Math.round(ACTION_PHASE.partialRelease * 100))}</p>
          : null}
    </>
  );
}

export function LessonInspector() {
  const t = useTranslations();
  const tabs = t.tabs;
  const [active, setActive] = useState(0);
  const part = usePianoStore((state) => partForInstrument(state.selectedPartId, state.activeInstrument));

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "Tab" && !event.shiftKey) {
      const panel = document.getElementById(`inspector-panel-${index}`);
      if (panel) {
        event.preventDefault();
        panel.focus();
      }
      return;
    }
    const next = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    document.getElementById(`inspector-tab-${next}`)?.focus();
  }

  return (
    <aside className="inspector" aria-label={t.inspector}>
      <div className="inspector-tab-list" role="tablist" aria-label={t.lessonInfo}>
        {tabs.map((tab, index) => <button key={tab} type="button" id={`inspector-tab-${index}`} role="tab"
          aria-selected={active === index} aria-controls={`inspector-panel-${index}`} tabIndex={active === index ? 0 : -1}
          onClick={() => setActive(index)} onKeyDown={(event) => navigate(event, index)}>{tab}</button>)}
      </div>
      <section className="inspector-content" role="tabpanel" id={`inspector-panel-${active}`} aria-labelledby={`inspector-tab-${active}`} tabIndex={-1}>
        {active === 0 && <Overview />}
        {active === 1 && <Pieces />}
        {active === 2 && <Mechanism />}
        {active === 3 && <Measures />}
        {active !== 1 && part && (
          <button type="button" className="part-link" onClick={() => setActive(1)}>
            <Crosshair size={15} /> {t.parts[part].name} <ArrowRight size={14} />
          </button>
        )}
      </section>
    </aside>
  );
}
