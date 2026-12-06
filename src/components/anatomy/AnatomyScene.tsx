"use client";

import dynamic from "next/dynamic";
import { useCallback } from "react";
import type { InstrumentType } from "../../types/piano";
import { useLocale, useTranslations } from "../LocalePreference";
import type { AnatomyPart } from "./anatomy";
import type { AnatomyCamera } from "./anatomy-camera";
import { anatomyCopy } from "./anatomy-copy";
import type { SceneFrame } from "./anatomy-framing";
import type { ModelState } from "./anatomy-render";
import { AnatomyDiagram } from "./AnatomyDiagram";

const AnatomyCanvas = dynamic(() => import("./AnatomyCanvas").then((module) => module.AnatomyCanvas), { ssr: false });

export type SceneProps = {
  model: ModelState;
  rig: AnatomyCamera;
  sceneEnabled: boolean;
  onSceneLost: (instrument: InstrumentType) => void;
  onSelect?: (part: AnatomyPart) => void;
  frame?: SceneFrame;
};

export function AnatomyScene({ model, rig, sceneEnabled, onSceneLost, onSelect, frame }: SceneProps) {
  const locale = useLocale();
  const t = useTranslations();
  const copy = anatomyCopy[locale];
  const { instrument } = model;
  const onLost = useCallback(() => onSceneLost(instrument), [instrument, onSceneLost]);
  const diagram = <AnatomyDiagram model={model} rig={rig} label={`${copy.preview} · ${t.instruments[instrument]}`} />;
  const fallback = frame ? <div className="observatory-diagram" style={{
    left: frame.x, top: frame.y, width: frame.width, height: frame.height,
  }}>{diagram}</div> : diagram;

  return sceneEnabled
    ? <AnatomyCanvas model={model} rig={rig} onLost={onLost} onSelect={onSelect} frame={frame} fallback={fallback}
        label={`${t.view3d} · ${t.instruments[instrument]}`} />
    : fallback;
}
