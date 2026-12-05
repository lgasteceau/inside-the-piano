"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AudioLines, Keyboard, Monitor, RotateCcw, Settings, Usb, X } from "lucide-react";
import { usePianoStore } from "../store/usePianoStore";
import { useMedia } from "../lib/useMedia";
import { type useMidi } from "../lib/audio/useMidi";
import {
  canBindCode, keyLabel, resolveShortcut, SHORTCUT_ACTIONS, shortcutCodes,
  type Preferences, type ShortcutAction,
} from "../lib/preferences";
import { useLocale, useTranslations } from "./LocalePreference";
import { noteName } from "../types/piano";

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function SegmentedControl<Value extends string | number | boolean>({
  label, value, options, onChange,
}: {
  label: string;
  value: Value;
  options: readonly { value: Value; label: string; description?: string }[];
  onChange: (value: Value) => void;
}) {
  const labelId = useId();
  const group = useRef<HTMLDivElement>(null);

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowUp":
        next = (index + options.length - 1) % options.length;
        break;
      case "ArrowRight":
      case "ArrowDown":
        next = (index + 1) % options.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = options.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    group.current?.querySelectorAll<HTMLButtonElement>('button[role="radio"]')[next]?.focus();
    onChange(options[next].value);
  }

  return (
    <div className="setting-row">
      <span id={labelId}>{label}</span>
      <div ref={group} className="setting-segments" role="radiogroup" aria-labelledby={labelId}>
        {options.map((option, index) => {
          const checked = option.value === value;
          return (
            <button key={option.label} type="button" role="radio" aria-checked={checked} tabIndex={checked ? 0 : -1}
              aria-description={option.description} title={option.description}
              onClick={() => onChange(option.value)} onKeyDown={(event) => navigate(event, index)}>
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="setting-row">
    <span>{label}</span>
    <input className="setting-switch" type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
  </label>;
}

function Keybindings({ preferences, update }: { preferences: Preferences; update: (patch: Partial<Preferences>) => void }) {
  const t = useTranslations();
  const locale = useLocale();
  const [editing, setEditing] = useState<ShortcutAction | null>(null);
  const [message, setMessage] = useState("");
  const messageId = useId();

  function capture(event: KeyboardEvent<HTMLButtonElement>, action: ShortcutAction) {
    if (editing !== action || event.code === "Tab") return;
    event.preventDefault();
    event.stopPropagation();
    if (event.code === "Escape") {
      setEditing(null);
      setMessage("");
      return;
    }
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || !canBindCode(event.code)) return;
    const owner = resolveShortcut(event.code, preferences);
    if (owner && owner !== action) {
      setMessage(t.assignedShortcut(keyLabel(event.code, preferences.layout, locale), t.shortcutActions[owner]));
      return;
    }
    update({ bindings: { ...preferences.bindings, [action]: event.code } });
    setEditing(null);
    setMessage("");
  }

  return <>
    <SegmentedControl label={t.layout} value={preferences.layout} onChange={(layout) => update({ layout })}
      options={[{ value: "azerty", label: "AZERTY", description: t.panAzerty }, { value: "qwerty", label: "QWERTY", description: t.panQwerty }]} />
    <SegmentedControl label={t.arrowKeys} value={preferences.arrowMode} onChange={(arrowMode) => update({ arrowMode })}
      options={[{ value: "orbit", label: t.orbit }, { value: "pan", label: t.pan }]} />
    <details className="keybindings">
      <summary>{t.customizeShortcuts}</summary>
      <ul>
        {SHORTCUT_ACTIONS.map((action) => {
          const label = t.shortcutActions[action];
          const keys = shortcutCodes(action, preferences).map((code) => keyLabel(code, preferences.layout, locale)).join(" / ");
          return <li key={action} className="setting-row">
            <span>{label}</span>
            <div className="binding-actions">
              <button type="button" className="binding-button" aria-label={t.editShortcut(label)}
                aria-describedby={editing === action ? messageId : undefined} aria-pressed={editing === action}
                onClick={() => { setEditing(editing === action ? null : action); setMessage(""); }}
                onKeyDown={(event) => capture(event, action)}
                onBlur={() => { setEditing(null); setMessage(""); }}>
                {editing === action ? t.pressKey : keys || t.assign}
              </button>
              {preferences.bindings[action] && <button type="button" className="icon-button binding-reset"
                aria-label={t.restoreShortcut(label)} title={t.restoreThisShortcut}
                onClick={() => {
                  const bindings = { ...preferences.bindings };
                  delete bindings[action];
                  update({ bindings });
                  setEditing(null);
                  setMessage("");
                }}><RotateCcw size={14} /></button>}
            </div>
            {editing === action && <p className="binding-message" id={messageId} role="status">{message || t.escapeToCancel}</p>}
          </li>;
        })}
      </ul>
    </details>
  </>;
}

export function SettingsPanel({ midi, onOpenChange, prepareAudio }: {
  midi: ReturnType<typeof useMidi>; onOpenChange: (open: boolean) => void; prepareAudio: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const preferences = usePianoStore((state) => state.preferences);
  const update = usePianoStore((state) => state.updatePreferences);
  const reset = usePianoStore((state) => state.resetPreferences);
  const systemReduced = useMedia(MOTION_QUERY);

  return <>
    <button ref={trigger} type="button" className="settings-button icon-button" aria-label={t.settings}
      aria-haspopup="dialog" title={t.settings} onClick={() => {
        dialog.current?.showModal();
        onOpenChange(true);
      }}>
      <Settings size={17} strokeWidth={1.7} aria-hidden="true" />
    </button>
    <dialog ref={dialog} className="settings-dialog" aria-labelledby={titleId}
      onClose={() => {
        onOpenChange(false);
        trigger.current?.focus();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}>
      <div className="settings-shell">
        <header className="settings-head">
          <h2 id={titleId}>{t.settings}</h2>
          <button type="button" className="icon-button" aria-label={t.closeSettings} autoFocus
            onClick={() => dialog.current?.close()}><X size={19} aria-hidden="true" /></button>
        </header>
        <div className="settings-body">
          <section aria-labelledby="settings-keyboard">
            <h3 id="settings-keyboard"><Keyboard size={18} aria-hidden="true" /> {t.keyboard}</h3>
            <Keybindings preferences={preferences} update={update} />
          </section>
          <section aria-labelledby="settings-audio">
            <h3 id="settings-audio"><AudioLines size={18} aria-hidden="true" /> {t.audioMidi}</h3>
            <label className="setting-row volume-row">
              <span>{t.masterVolume}</span>
              <input type="range" min="0" max="100" step="1" value={preferences.volume}
                onChange={(event) => update({ volume: Number(event.target.value) })} />
              <output>{preferences.volume} %</output>
            </label>
            <Switch label={t.mute} checked={preferences.muted} onChange={(muted) => update({ muted })} />
            <div className="setting-row midi-setting">
              <div><span>{t.activeMidiPort}</span><p>{midi.activePort?.name ?? t.midi[midi.status]}</p></div>
              {["idle", "denied"].includes(midi.status) && <button type="button" className="soft-button" onClick={() => {
                prepareAudio();
                void midi.connect();
              }}><Usb size={15} aria-hidden="true" /> {t.connect}</button>}
            </div>
            {midi.lastActivity && <p className="midi-activity">
              {midi.lastActivity.kind === "note"
                ? `${noteName(midi.lastActivity.note, locale)} · ${t.velocity} ${midi.lastActivity.velocity}/127`
                : `CC64 · ${midi.lastActivity.value}/127 · ${midi.lastActivity.down ? t.pedalDown : t.pedalUp}`}
            </p>}
          </section>
          <section aria-labelledby="settings-mechanics">
            <h3 id="settings-mechanics"><RotateCcw size={17} aria-hidden="true" /> {t.actionPlayback}</h3>
            <SegmentedControl label={t.playbackSpeed} value={preferences.playbackRate} onChange={(playbackRate) => update({ playbackRate })}
              options={[{ value: 1, label: "1×" }, { value: 0.5, label: `${(0.5).toLocaleString(locale)}×` }, { value: 0.25, label: `${(0.25).toLocaleString(locale)}×` }]} />
            <SegmentedControl label={t.movementRange} value={preferences.amplified} onChange={(amplified) => update({ amplified })}
              options={[{ value: true, label: t.amplified }, { value: false, label: t.realistic }]} />
          </section>
          <section aria-labelledby="settings-display">
            <h3 id="settings-display"><Monitor size={18} aria-hidden="true" /> {t.displayAccessibility}</h3>
            <Switch label={t.hoverLabels} checked={preferences.hoverLabels} onChange={(hoverLabels) => update({ hoverLabels })} />
            <Switch label={t.reduceMotion} checked={preferences.reducedMotion ?? systemReduced}
              onChange={(reducedMotion) => update({ reducedMotion })} />
            <SegmentedControl label={t.shadowQuality} value={preferences.shadowSize} onChange={(shadowSize) => update({ shadowSize })}
              options={[{ value: 1024, label: t.standard, description: "1024 px" }, { value: 2048, label: t.high, description: "2048 px" }]} />
          </section>
        </div>
        <footer className="settings-footer">
          <button type="button" className="soft-button" onClick={reset}><RotateCcw size={15} aria-hidden="true" /> {t.restoreDefaults}</button>
        </footer>
      </div>
    </dialog>
  </>;
}
