"use client";

import { useState, type KeyboardEvent } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  ArrowDown, ArrowRight, AudioLines, CircleDot, Crosshair, Feather, Hammer, Layers2, MoveDown, Piano, Waves, X,
} from "lucide-react";
import { usePianoStore } from "../store/usePianoStore";
import { ACTION_PHASE, computeActionState, phaseDuringRepeat, PHASE_STEPS } from "../lib/mechanics/kinematics";
import { CHAPTERS, PARTS, noteHasDamper, noteName, stringCount, type ChapterId, type PartId } from "../types/piano";
import { partForInstrument, partVisible } from "./piano-view";

const tabs = ["Vue d’ensemble", "Pièces", "Mécanisme", "Mesures"] as const;
const icons = {
  key: Piano, action: Layers2, jack: MoveDown, hammer: Hammer, damper: Feather, strings: AudioLines,
  bridge: Crosshair, soundboard: Waves, "repetition-lever": CircleDot, "bridle-strap": Layers2, "return-spring": Waves,
} satisfies Record<PartId, typeof Piano>;

const comparison: Record<ChapterId, { grand: string; upright: string }> = {
  1: { grand: "Le marteau monte. Son poids le ramène au repos.", upright: "Le marteau avance. Ressort et lanière assistent son retour." },
  2: { grand: "Les cordes reposent sur un chevalet horizontal.", upright: "Le chevalet transmet le mouvement à une table verticale." },
  3: { grand: "Les étouffoirs se lèvent au-dessus des cordes.", upright: "Les étouffoirs s’écartent vers l’avant." },
  4: { grand: "La mécanique se décale sur le côté. Le levier permet un réarmement partiel.", upright: "Les marteaux se rapprochent des cordes. La touche revient plus haut pour se réarmer." },
};

function Overview() {
  const chapter = usePianoStore((state) => state.chapter);
  const content = CHAPTERS[chapter];
  return (
    <>
      <h3 className="inspector-question">{content.question}</h3>
      <p className="overview-copy">{content.overview}</p>
      <div className="comparison-notes">
        <div><span className="comparison-icon"><ArrowDown size={17} /></span>
          <div><h4>Piano à queue</h4><p>{comparison[chapter].grand}</p></div></div>
        <div><span className="comparison-icon"><ArrowRight size={17} /></span>
          <div><h4>Piano droit</h4><p>{comparison[chapter].upright}</p></div></div>
      </div>
    </>
  );
}

function Pieces() {
  const state = usePianoStore(useShallow(({ chapter, note, selectedPartId, hoveredPartId, selectPart, hoverPart, focusPart }) =>
    ({ chapter, note, selectedPartId, hoveredPartId, selectPart, hoverPart, focusPart })));
  const ids = CHAPTERS[state.chapter].visibleParts.filter((id) =>
    partVisible(state, id, "grand") || partVisible(state, id, "upright"));
  return (
    <>
      <div className="section-title"><h3>Pièces de la leçon</h3>
        {state.selectedPartId && <button type="button" className="icon-button" aria-label="Effacer la sélection" onClick={() => state.selectPart(null)}><X size={15} /></button>}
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
                <Icon size={16} aria-hidden="true" /><span>{PARTS[id].name}</span>
              </button>
              {chosen && <p>{PARTS[id].role}</p>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Mechanism() {
  const chapter = usePianoStore((state) => state.chapter);
  const phase = usePianoStore((state) => state.phase);
  const pedals = usePianoStore((state) => state.pedals);
  const note = usePianoStore((state) => state.note);
  const amplified = usePianoStore((state) => state.preferences.amplified);
  const repeatFrom = usePianoStore((state) => state.repeatFrom);
  const grand = computeActionState(phaseDuringRepeat(phase, repeatFrom, "grand"), "grand", pedals, chapter, amplified);
  const upright = computeActionState(phaseDuringRepeat(phase, repeatFrom, "upright"), "upright", pedals, chapter, amplified);
  const current = PHASE_STEPS.findLast((step) => phase >= step.phase) ?? PHASE_STEPS[0];
  const damper = !noteHasDamper(note) ? "Registre sans étouffoir" : grand.damperOpen ? "Cordes libres" : "Cordes étouffées";
  return (
    <>
      <h3 className="inspector-question">Le cycle de frappe</h3>
      <ol className="mechanism-steps">
        {PHASE_STEPS.map((step) => (
          <li key={step.phase} aria-current={step === current ? "step" : undefined}>
            <span>{step.label}</span><span>{Math.round(step.phase * 100)} %</span>
          </li>
        ))}
      </ol>
      <p className="inspector-caption">{amplified ? "Déplacements amplifiés pour rendre les contacts visibles." : "Déplacements à l’amplitude de référence du modèle."}</p>
      {chapter === 3 && <p className="state-line">{damper}</p>}
      {chapter === 4 && <p className="state-line">
        {pedals.unaCorda
          ? "Pédale douce enfoncée · Mécanique décalée sur le piano à queue, marteaux rapprochés sur le piano droit."
          : "Pédale douce relâchée"}
      </p>}
      {chapter === 4 && <dl className="measure-list">
        <div><dt>Queue</dt><dd>{grand.canRepeat ? "Réarmé" : "Non réarmé"}</dd></div>
        <div><dt>Droit</dt><dd>{upright.canRepeat ? "Réarmé" : "Non réarmé"}</dd></div>
      </dl>}
    </>
  );
}

function Measures() {
  const chapter = usePianoStore((state) => state.chapter);
  const note = usePianoStore((state) => state.note);
  const count = stringCount(note);
  const frequency = 440 * 2 ** ((note - 69) / 12);
  return (
    <>
      <h3 className="inspector-question">La note observée</h3>
      <dl className="measure-list">
        <div><dt>Note</dt><dd>{noteName(note)}</dd></div>
        <div><dt>Fréquence théorique</dt><dd>{frequency.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} Hz</dd></div>
        <div><dt>Cordes dans le modèle</dt><dd>{count}</dd></div>
        <div><dt>Matériau</dt><dd>{note < 54 ? "Acier filé de cuivre" : "Acier"}</dd></div>
        <div><dt>Étouffoir</dt><dd>{noteHasDamper(note) ? "Présent" : "Absent"}</dd></div>
      </dl>
      {chapter === 2 ? <><p className="formula">f = (1 / 2L) × √(T / μ)</p>
        <p className="inspector-caption">À longueur L et tension T égales, augmenter la masse linéique μ abaisse la fréquence.</p></>
        : chapter === 4 ? <p className="inspector-caption">À {Math.round(ACTION_PHASE.partialRelease * 100)} % du cycle, le piano à queue peut rejouer. Le piano droit demande un relâchement supplémentaire.</p>
          : null}
    </>
  );
}

export function LessonInspector() {
  const [active, setActive] = useState(0);
  const part = usePianoStore((state) => partForInstrument(state.selectedPartId, state.activeInstrument));

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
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
    <aside className="inspector" aria-label="Inspecteur pédagogique">
      <div className="inspector-tab-list" role="tablist" aria-label="Informations de la leçon">
        {tabs.map((tab, index) => <button key={tab} type="button" id={`inspector-tab-${index}`} role="tab"
          aria-selected={active === index} aria-controls={`inspector-panel-${index}`} tabIndex={active === index ? 0 : -1}
          onClick={() => setActive(index)} onKeyDown={(event) => navigate(event, index)}>{tab}</button>)}
      </div>
      <div className="inspector-content" role="tabpanel" id={`inspector-panel-${active}`} aria-labelledby={`inspector-tab-${active}`} tabIndex={0}>
        {active === 0 && <Overview />}
        {active === 1 && <Pieces />}
        {active === 2 && <Mechanism />}
        {active === 3 && <Measures />}
        {active !== 1 && part && (
          <button type="button" className="part-link" onClick={() => setActive(1)}>
            <Crosshair size={15} /> {PARTS[part].name} <ArrowRight size={14} />
          </button>
        )}
      </div>
    </aside>
  );
}
