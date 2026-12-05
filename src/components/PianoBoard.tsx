"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";
import dynamic from "next/dynamic";
import { Box, Maximize, Minus, Plus, RotateCcw, RotateCw, ScanLine } from "lucide-react";
import { usePianoStore } from "../store/usePianoStore";
import { useMedia, WIDE_VIEW } from "../lib/useMedia";
import { noteName, type CameraPreset, type InstrumentType } from "../types/piano";
import { PianoDiagram } from "./PianoDiagram";
import { partForInstrument, partVisible } from "./piano-view";
import { bindCameraKeyboard, createCameraNavigation, type CameraNavigation } from "./camera-navigation";
import { CAMERA_ORBIT, CAMERA_PAN, keyLabel, shortcutCodes, type Preferences, type ShortcutAction } from "../lib/preferences";

import { useLocale, useTranslations } from "./LocalePreference";

const PianoCanvas = dynamic(() => import("./PianoCanvas").then((module) => module.PianoCanvas), { ssr: false });
const instruments = ["grand", "upright"] as const;

function DiagramNavigation({ instrument, preset, navigation }: {
  instrument: InstrumentType; preset: CameraPreset; navigation: CameraNavigation;
}) {
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0);
  const [tilt, setTilt] = useState(1);
  const [pan, setPan] = useState<[number, number]>([0, 0]);

  useEffect(() => navigation.subscribe((action, distance) => {
    if (action === "reset") {
      setTurn(0);
      setTilt(1);
      setZoom(1);
      setPan([0, 0]);
    } else if (action === "zoom-in" || action === "zoom-out") {
      setZoom((value) => Math.min(1.7, Math.max(0.7, value * 1.15 ** (action === "zoom-in" ? distance : -distance))));
    } else if (action === "left" || action === "right") {
      setTurn((value) => Math.max(-28, Math.min(28, value + (action === "left" ? -8 : 8) * distance)));
    } else if (action === "up" || action === "down") {
      setTilt((value) => Math.min(1.2, Math.max(0.65, value + CAMERA_ORBIT[action][1] * 0.1 * distance)));
    } else {
      const [x, y] = CAMERA_PAN[action];
      setPan(([left, top]) => [left - x * 25 * distance, top + y * 25 * distance]);
    }
  }), [navigation]);

  return <PianoDiagram {...{ instrument, preset, zoom, turn, tilt, pan }} />;
}

function InstrumentPanel({ instrument, schematic, mobile, gestures, preset, navigation }: {
  instrument: InstrumentType; schematic: boolean; mobile: boolean; gestures: boolean; preset: CameraPreset;
  navigation: CameraNavigation;
}) {
  const t = useTranslations();
  const [lost, setLost] = useState(false);
  const onContextLost = useCallback(() => setLost(true), []);
  const part = usePianoStore((state) => partForInstrument((state.preferences.hoverLabels ? state.hoveredPartId : null) ?? state.selectedPartId, instrument));
  const chapter = usePianoStore((state) => state.chapter);
  const note = usePianoStore((state) => state.note);
  const diagram = <DiagramNavigation {...{ instrument, preset, navigation }} />;
  return (
    <section className="instrument-panel" aria-label={t.instruments[instrument]} data-instrument={instrument}>
      <div className="instrument-viewport" data-gestures={!mobile || gestures}>
        {schematic || lost ? diagram : <PianoCanvas instrument={instrument} preset={preset} navigation={navigation}
          gestures={!mobile || gestures} onContextLost={onContextLost} fallback={diagram} />}
      </div>
      <div className="instrument-heading">
        <span className="instrument-number">{instrument === "grand" ? "A" : "B"}</span>
        <div><h3>{t.instruments[instrument]}</h3>
          <p>{instrument === "grand" ? t.horizontalStrings : t.verticalStrings}</p></div>
      </div>
      {part && partVisible({ chapter, note }, part, instrument) && (
        <span className="part-tag">{t.parts[part].name}</span>
      )}
      {(schematic || lost) && <span className="schematic-label">{t.schematic}</span>}
      <span className="model-axis" aria-hidden="true">
        <svg viewBox="0 0 34 29" width="31" height="27" fill="none" stroke="currentColor">
          <path d="M17 16V2m0 14 13 8m-13-8L4 24m13-22-2 3m2-3 2 3" /><circle cx="17" cy="16" r="2" fill="currentColor" />
        </svg>
      </span>
    </section>
  );
}

function CameraShortcuts({ preferences }: { preferences: Preferences }) {
  const t = useTranslations();
  const locale = useLocale();
  const groups: { label: string; actions: ShortcutAction[] }[] = [
    { label: t.orbit, actions: ["left", "right", "up", "down"] },
    { label: t.pan, actions: ["pan-up", "pan-left", "pan-down", "pan-right"] },
    { label: "Zoom", actions: ["zoom-in", "zoom-out"] },
    { label: t.reset, actions: ["reset"] },
    { label: t.top, actions: ["top"] },
    { label: t.play, actions: ["play"] },
  ];

  return <p className="camera-shortcuts" aria-label={t.shortcuts}>
    {groups.map(({ label, actions }) => {
      const keys = actions.flatMap((action) => {
        const codes = shortcutCodes(action, preferences);
        return codes.filter((code, index) => index === 0 || (code.startsWith("Key") && action.startsWith("pan-")));
      });
      return keys.length > 0 && <span key={label}><kbd>{keys.map((code) => keyLabel(code, preferences.layout, locale)).join(" ")}</kbd> {label}</span>;
    })}
  </p>;
}

export function PianoBoard({ onPlay, shortcutsEnabled }: { onPlay: () => void; shortcutsEnabled: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const views = [["three-quarter", "3/4"], ["profile", t.profile], ["top", t.top]] as const;
  const desktop = useMedia(WIDE_VIEW);
  const systemReduced = useMedia("(prefers-reduced-motion: reduce)");
  const preferences = usePianoStore((state) => state.preferences);
  const reduced = preferences.reducedMotion ?? systemReduced;
  const [webgl, setWebgl] = useState(false);
  const [gestures, setGestures] = useState(false);
  const [navigation] = useState(createCameraNavigation);
  const active = usePianoStore((state) => state.activeInstrument);
  const setInstrument = usePianoStore((state) => state.setInstrument);
  const preset = usePianoStore((state) => state.cameraPreset);
  const setPreset = usePianoStore((state) => state.setCameraPreset);
  const cutaway = usePianoStore((state) => state.cutawayMode);
  const setCutaway = usePianoStore((state) => state.setCutaway);
  const note = usePianoStore((state) => state.note);

  useEffect(() => {
    if (reduced) return;
    const canvas = document.createElement("canvas");
    try {
      const gl = canvas.getContext("webgl2");
      if (gl) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        setWebgl(true);
      }
    } catch {
      setWebgl(false);
    }
  }, [reduced]);

  function chooseView(view: CameraPreset) {
    setPreset(view);
    navigation.move("reset");
  }

  const chooseShortcutView = useEffectEvent((action: "reset" | "top" | "play") => {
    if (action === "play") {
      onPlay();
      return;
    }
    const current = usePianoStore.getState().cameraPreset;
    chooseView(action === "top" && current !== "top" ? "top" : "three-quarter");
  });

  useEffect(() => {
    if (!shortcutsEnabled) return;
    return bindCameraKeyboard(window, navigation.move, (action) => {
      chooseShortcutView(action);
    }, () => usePianoStore.getState().preferences);
  }, [navigation, shortcutsEnabled]);

  return (
    <section className="board" aria-labelledby="board-title">
      <header className="board-header">
        <div className="board-heading"><Box size={17} strokeWidth={1.6} aria-hidden="true" />
          <h2 id="board-title">{t.board}</h2></div>
        <span className="board-note"><span>{t.note}</span> {noteName(note, locale)}</span>
      </header>
      <div className="instrument-switch" role="group" aria-label={t.instrument}>
        {instruments.map((instrument) => <button key={instrument} type="button" aria-pressed={active === instrument}
          onClick={() => setInstrument(instrument)}>{t.instruments[instrument]}</button>)}
      </div>
      <div className="instrument-grid" data-paired={desktop}>
        {(desktop ? instruments : [active]).map((instrument) => <InstrumentPanel key={instrument}
          instrument={instrument} schematic={reduced || !webgl} mobile={!desktop}
          {...{ gestures, preset, navigation }} />)}
      </div>
      <div className="board-tools" aria-label={t.cameraControls} role="group">
        <div className="view-presets">
          {views.map(([value, name]) => <button key={value} type="button" aria-pressed={preset === value}
            onClick={() => chooseView(value)}>{name}</button>)}
        </div>
        <div className="icon-tools">
          <button type="button" aria-label={t.rotateLeft} title={t.rotateLeft} onClick={() => navigation.move("left")}><RotateCcw size={16} /></button>
          <button type="button" aria-label={t.rotateRight} title={t.rotateRight} onClick={() => navigation.move("right")}><RotateCw size={16} /></button>
          <button type="button" aria-label={t.zoomOut} title={t.zoomOut} onClick={() => navigation.move("zoom-out")}><Minus size={16} /></button>
          <button type="button" aria-label={t.zoomIn} title={t.zoomIn} onClick={() => navigation.move("zoom-in")}><Plus size={16} /></button>
          <button type="button" aria-label={t.resetView} title={t.resetView} onClick={() => chooseView("three-quarter")}><Maximize size={16} /></button>
        </div>
        <CameraShortcuts preferences={preferences} />
        <button type="button" className="cutaway-button" aria-pressed={cutaway} onClick={() => setCutaway(!cutaway)}><ScanLine size={16} /> {t.cutaway}</button>
        {!desktop && webgl && !reduced && (
          <button type="button" className="gesture-button" aria-pressed={gestures} onClick={() => setGestures(!gestures)}>{t.gestures}</button>
        )}
      </div>
    </section>
  );
}
