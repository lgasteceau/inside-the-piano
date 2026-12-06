"use client";

import { Maximize, Minus, Plus, RotateCcw, RotateCw } from "lucide-react";
import { useId, useSyncExternalStore } from "react";
import type { InstrumentType } from "../../types/piano";
import { noteName } from "../../types/piano";
import { useLocale, useTranslations } from "../LocalePreference";
import { INSTRUMENTS, PRESENTATIONS, PRESENTATION_AMOUNTS, REFERENCE_NOTES, REGISTERS, SOUND_PATH } from "./anatomy";
import type { AnatomyCamera } from "./anatomy-camera";
import { anatomyCopy } from "./anatomy-copy";
import type { AnatomyState } from "./useAnatomy";

export function InstrumentSwitch({ instrument, setInstrument, className }: {
  instrument: InstrumentType; setInstrument: (instrument: InstrumentType) => void; className: string;
}) {
  const t = useTranslations();
  return <fieldset className={className} aria-label={t.instrument}>
    {INSTRUMENTS.map((item) => <button key={item} type="button" aria-pressed={item === instrument}
      onClick={() => setInstrument(item)}>{t.instruments[item]}</button>)}
  </fieldset>;
}

export function PresentationControls({ amount, setAmount }: Pick<AnatomyState, "amount" | "setAmount">) {
  const locale = useLocale();
  const copy = anatomyCopy[locale];
  const id = useId();
  const formatter = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const percent = formatter.format(amount / 100);
  const preset = PRESENTATIONS.find((item) => PRESENTATION_AMOUNTS[item] === amount);
  const label = preset === "whole" ? copy.closed : preset ? copy.presentations[preset] : undefined;

  return <fieldset className="anatomy-presentation" aria-label={copy.presentation}>
    <div className="anatomy-explosion-label">
      <label htmlFor={id}>{copy.explosion}</label>
      <span aria-hidden="true">{percent}</span>
    </div>
    <input id={id} type="range" min={0} max={100} step={1} value={amount}
      aria-valuetext={label ? `${percent} · ${label}` : percent}
      onChange={(event) => setAmount(event.currentTarget.valueAsNumber)} />
    <div className="view-presets anatomy-presentation-presets">
      {PRESENTATIONS.map((item) => {
        const value = PRESENTATION_AMOUNTS[item];
        return <button type="button" key={item} aria-pressed={amount === value} onClick={() => setAmount(value)}>
          {item !== "open" && <>{formatter.format(value / 100)} <span aria-hidden="true">· </span></>}
          {item === "whole" ? copy.closed : copy.presentations[item]}
        </button>;
      })}
    </div>
  </fieldset>;
}

export function CameraControls({ rig, compact = false }: { rig: AnatomyCamera; compact?: boolean }) {
  const locale = useLocale();
  const t = useTranslations();
  const copy = anatomyCopy[locale];
  const preset = useSyncExternalStore(rig.subscribe, rig.getPreset, rig.getPreset);
  const views = [["three-quarter", "3/4"], ["profile", t.profile], ["top", t.top]] as const;

  return <fieldset className="anatomy-camera-tools" aria-label={t.cameraControls}>
    <div className="view-presets">
      {views.map(([value, name]) => <button key={value} type="button" aria-pressed={preset === value}
        onClick={() => rig.choosePreset(value)}>{name}</button>)}
      {compact && <button type="button" aria-label={t.resetView} title={t.resetView} onClick={() => rig.move("reset")}>
        <RotateCcw size={14} aria-hidden="true" /> {copy.resetView}
      </button>}
    </div>
    {!compact && <div className="icon-tools">
      <button type="button" aria-label={t.rotateLeft} title={t.rotateLeft} onClick={() => rig.move("left")}><RotateCcw size={16} aria-hidden="true" /></button>
      <button type="button" aria-label={t.rotateRight} title={t.rotateRight} onClick={() => rig.move("right")}><RotateCw size={16} aria-hidden="true" /></button>
      <button type="button" aria-label={t.zoomOut} title={t.zoomOut} onClick={() => rig.move("zoom-out")}><Minus size={16} aria-hidden="true" /></button>
      <button type="button" aria-label={t.zoomIn} title={t.zoomIn} onClick={() => rig.move("zoom-in")}><Plus size={16} aria-hidden="true" /></button>
      <button type="button" aria-label={t.resetView} title={t.resetView} onClick={() => rig.move("reset")}><Maximize size={16} aria-hidden="true" /></button>
    </div>}
  </fieldset>;
}

export function ReferenceNotes({ anatomy, onMechanics }: { anatomy: AnatomyState; onMechanics?: () => void }) {
  const locale = useLocale();
  const t = useTranslations();
  const copy = anatomyCopy[locale];
  const heading = useId();
  return <section className="anatomy-notes" aria-labelledby={heading}>
    <div className="anatomy-note-head">
      <h3 id={heading}>{copy.notes}</h3>
      <fieldset className="anatomy-note-controls" aria-labelledby={heading}>
        {REGISTERS.map((register) => <button key={register} type="button" className="soft-button"
          aria-pressed={anatomy.register === register} onClick={() => anatomy.play(register, !onMechanics)}>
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
    {onMechanics && <button type="button" className="primary-button anatomy-mechanics" onClick={onMechanics}>{copy.seeMechanics}</button>}
  </section>;
}
