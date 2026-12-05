export const CAMERA_PAN = {
  "pan-left": [-1, 0],
  "pan-right": [1, 0],
  "pan-up": [0, 1],
  "pan-down": [0, -1],
} as const;

export const CAMERA_ORBIT = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  down: [0, 1],
} as const;

export const SHORTCUT_LABELS = {
  left: "Orbite à gauche", right: "Orbite à droite", up: "Orbite vers le haut", down: "Orbite vers le bas",
  "pan-left": "Translation à gauche", "pan-right": "Translation à droite",
  "pan-up": "Translation vers le haut", "pan-down": "Translation vers le bas",
  "zoom-in": "Zoom avant", "zoom-out": "Zoom arrière",
  reset: "Réinitialiser la vue", top: "Vue de dessus", play: "Jouer la note",
} as const;

export type ShortcutAction = keyof typeof SHORTCUT_LABELS;
export type CameraAction = Exclude<ShortcutAction, "top" | "play">;
export type KeyboardLayout = "azerty" | "qwerty";
export type ArrowMode = "orbit" | "pan";
export const SHORTCUT_ACTIONS = Object.keys(SHORTCUT_LABELS) as ShortcutAction[];

export interface Preferences {
  layout: KeyboardLayout;
  arrowMode: ArrowMode;
  bindings: Partial<Record<ShortcutAction, string>>;
  volume: number;
  muted: boolean;
  playbackRate: 1 | 0.5 | 0.25;
  amplified: boolean;
  hoverLabels: boolean;
  reducedMotion: boolean | null;
  shadowSize: 1024 | 2048;
}

export const DEFAULT_PREFERENCES: Preferences = {
  layout: "azerty", arrowMode: "orbit", bindings: {}, volume: 85, muted: false,
  playbackRate: 1, amplified: true, hoverLabels: true, reducedMotion: null, shadowSize: 1024,
};

const orbitBindings: Record<ShortcutAction, readonly string[]> = {
  left: ["ArrowLeft", "KeyQ"], right: ["ArrowRight", "KeyE"], up: ["ArrowUp"], down: ["ArrowDown"],
  "pan-left": ["KeyA"], "pan-right": ["KeyD"], "pan-up": ["KeyW"], "pan-down": ["KeyS"],
  "zoom-in": ["Equal", "NumpadAdd"], "zoom-out": ["Minus", "NumpadSubtract"],
  reset: ["KeyR"], top: ["KeyT"], play: ["Space"],
};

const panBindings: Record<ShortcutAction, readonly string[]> = {
  ...orbitBindings,
  left: ["KeyQ"], right: ["KeyE"], up: [], down: [],
  "pan-left": ["ArrowLeft", "KeyA"], "pan-right": ["ArrowRight", "KeyD"],
  "pan-up": ["ArrowUp", "KeyW"], "pan-down": ["ArrowDown", "KeyS"],
};

export function shortcutCodes(action: ShortcutAction, preferences: Pick<Preferences, "arrowMode" | "bindings">): readonly string[] {
  const custom = preferences.bindings[action];
  if (custom) return [custom];
  const defaults = preferences.arrowMode === "orbit" ? orbitBindings : panBindings;
  const assigned = Object.values(preferences.bindings);
  return defaults[action].filter((code) => !assigned.includes(code));
}

export function resolveShortcut(code: string, preferences: Pick<Preferences, "arrowMode" | "bindings">) {
  return SHORTCUT_ACTIONS.find((action) => shortcutCodes(action, preferences).includes(code));
}

const labels: Partial<Record<string, string>> = {
  ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓",
  Equal: "+", Minus: "−", NumpadAdd: "+ pavé", NumpadSubtract: "− pavé",
  Space: "Espace", Backspace: "Retour arrière", Enter: "Entrée", Delete: "Suppr.",
};
const azerty: Partial<Record<string, string>> = { KeyA: "Q", KeyQ: "A", KeyW: "Z", KeyZ: "W" };

export function keyLabel(code: string, layout: KeyboardLayout) {
  return (layout === "azerty" ? azerty[code] : undefined)
    ?? labels[code] ?? code.replace(/^Key|^Digit/, "");
}

export function canBindCode(code: string) {
  return /^(Key[A-Z]|Digit[0-9]|Arrow(Left|Right|Up|Down)|Numpad(Add|Subtract|[0-9])|Equal|Minus|Space|Enter|Backspace|Delete|Home|End|PageUp|PageDown|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Backquote|Backslash|IntlBackslash)$/.test(code);
}

export function readPreferences(value: unknown): Preferences {
  if (typeof value !== "object" || value === null) return DEFAULT_PREFERENCES;
  const stored = value as Partial<Preferences>;
  const bindings: Preferences["bindings"] = {};
  const claimed = new Set<string>();
  for (const action of SHORTCUT_ACTIONS) {
    const code = stored.bindings?.[action];
    if (typeof code !== "string" || !canBindCode(code) || claimed.has(code)) continue;
    bindings[action] = code;
    claimed.add(code);
  }

  return {
    ...DEFAULT_PREFERENCES,
    layout: stored.layout === "qwerty" ? "qwerty" : "azerty",
    arrowMode: stored.arrowMode === "pan" ? "pan" : "orbit",
    bindings,
    volume: typeof stored.volume === "number" && Number.isFinite(stored.volume) ? Math.min(100, Math.max(0, stored.volume)) : DEFAULT_PREFERENCES.volume,
    muted: stored.muted === true,
    playbackRate: stored.playbackRate === 0.5 || stored.playbackRate === 0.25 ? stored.playbackRate : 1,
    amplified: stored.amplified !== false,
    hoverLabels: stored.hoverLabels !== false,
    reducedMotion: typeof stored.reducedMotion === "boolean" ? stored.reducedMotion : null,
    shadowSize: stored.shadowSize === 2048 ? 2048 : 1024,
  };
}
