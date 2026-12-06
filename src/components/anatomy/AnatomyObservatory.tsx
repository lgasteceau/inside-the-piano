"use client";

import { AudioLines, Box, Grid2X2, Minimize, Piano, Waves } from "lucide-react";
import { type RefObject, useId, useLayoutEffect, useRef, useState } from "react";
import type { InstrumentType } from "../../types/piano";
import { useLocale } from "../LocalePreference";
import { counterpart, SYSTEMS, VISIBILITIES } from "./anatomy";
import { anatomyCopy, anatomyPartName } from "./anatomy-copy";
import type { SceneFrame } from "./anatomy-framing";
import { CameraControls, InstrumentSwitch, PresentationControls, ReferenceNotes } from "./AnatomyControls";
import { AnatomyScene, type SceneProps } from "./AnatomyScene";
import type { AnatomyState } from "./useAnatomy";

const LAYER_ICONS = { cabinet: Box, structure: Grid2X2, strings: AudioLines, soundboard: Waves, action: Piano };

function Layers({ anatomy }: { anatomy: AnatomyState }) {
  const copy = anatomyCopy[useLocale()];
  return <fieldset className="observatory-layers observatory-glass" aria-label={copy.systems}>
    {SYSTEMS.map((system) => {
      const Icon = LAYER_ICONS[system];
      const current = anatomy.masks[system];
      const next = VISIBILITIES[(VISIBILITIES.indexOf(current) + 1) % VISIBILITIES.length];
      const label = `${copy.hudSystems[system]} · ${copy.visibilities[current]}`;
      return <button type="button" className="observatory-layer soft-button" key={system} aria-label={label}
        data-visibility={current} onClick={() => anatomy.changeMask(system, next)}>
        <Icon size={20} aria-hidden="true" />
        <span className="observatory-tooltip" aria-hidden="true">{label}</span>
      </button>;
    })}
  </fieldset>;
}

export function AnatomyObservatory({ anatomy, dialogRef, onDismiss, setInstrument, ...scene }: SceneProps & {
  anatomy: AnatomyState;
  dialogRef: RefObject<HTMLDialogElement | null>;
  onDismiss: () => void;
  setInstrument: (instrument: InstrumentType) => void;
}) {
  const copy = anatomyCopy[useLocale()];
  const heading = useId();
  const frameRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [frame, setFrame] = useState<SceneFrame>();
  const { instrument, selected } = scene.model;
  const part = selected && counterpart(selected, instrument);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const slot = frameRef.current;
    if (!dialog || !slot) return;
    dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });

    function measure() {
      if (!slot || !dialog) return;
      const area = slot.getBoundingClientRect();
      const bounds = dialog.getBoundingClientRect();
      const { width, height } = area;
      if (!width || !height) return;
      const x = area.x - bounds.x;
      const y = area.y - bounds.y;
      setFrame((old) => old?.x === x && old.y === y && old.width === width && old.height === height
        ? old : { x, y, width, height });
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(slot);
    observer.observe(dialog);
    return () => {
      observer.disconnect();
      dialog.close();
    };
  }, [dialogRef]);

  return <dialog ref={dialogRef} className="anatomy-observatory fixed inset-0 z-50" aria-labelledby={heading}
    onCancel={(event) => {
      event.preventDefault();
      onDismiss();
    }}>
    <div className="observatory-viewport instrument-grid">
      <AnatomyScene {...scene} frame={frame} />
    </div>
    <div className="observatory-layout">
      <header className="observatory-header">
        <h2 id={heading}>{copy.observatory}</h2>
        <InstrumentSwitch instrument={instrument} setInstrument={setInstrument} className="observatory-switch observatory-glass" />
        <button ref={closeRef} type="button" className="observatory-exit observatory-glass"
          aria-label={copy.exitObservatory} title={copy.exitObservatory} aria-keyshortcuts="Escape" onClick={onDismiss}>
          <Minimize size={17} aria-hidden="true" /> <span>{copy.exitObservatory}</span>
        </button>
      </header>
      <div className="observatory-frame" ref={frameRef}>
        {!scene.sceneEnabled && <span className="schematic-label">{copy.preview}</span>}
        {part && <p className="part-tag" aria-live="polite">
          {anatomyPartName(copy, part, instrument)}
        </p>}
      </div>
      <Layers anatomy={anatomy} />
      <div className="observatory-controls observatory-glass">
        <PresentationControls amount={anatomy.amount} setAmount={anatomy.setAmount} />
        <CameraControls rig={anatomy.rig} compact />
        <ReferenceNotes anatomy={anatomy} />
      </div>
    </div>
  </dialog>;
}
