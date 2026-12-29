import {
  inSection,
  radiationFrom,
  type Survey,
  type Site,
} from "./radiation-state";
import { softFrom, writeSoft, type SoftPose } from "./soft-state";
import {
  changePose,
  sostenutoFrom,
  writeSostenuto,
  type SostenutoAction,
  type SostenutoPose,
} from "./sostenuto-state";
import { phases } from "./regulation";
import {
  registersFrom,
  writeRegisters,
  type Registers,
} from "../registers/state";
import { boardView, scene, trail, type Stop } from "./trail";
import type { FeltLook } from "./felts";
import { createStore } from "zustand/vanilla";
import type { Part } from "../grand-key/assembly";
import { clamp } from "../grand-key/motion";
import { focus, full, type View, views } from "../grand-key/views";
import { Playback } from "./clock";
import {
  type Angle,
  advance,
  angles,
  atlas,
  type Item,
  momentAt,
  phaseFrom,
  phasesLink,
  type Reading,
  readings,
  type Setting,
  settings,
  stepIndex,
} from "./course";
export type Model = "jouer" | "anatomie" | "observer" | "comprendre";
export type Controls =
  | "in"
  | "out"
  | "left"
  | "right"
  | "up"
  | "down"
  | "pan-left"
  | "pan-right"
  | "pan-up"
  | "pan-down"
  | "reset";
export type Mask = 0 | 1 | 2;
export const clearMasks = (): Mask[] => Array(9).fill(0);
export type PedalView = "soft" | "sostenuto" | "forte";
export function pedalFrom(q: URLSearchParams): PedalView {
  if (q.get("parcours") !== "pedale") return "forte";
  const side = q.get("cote");
  return side === "centre" ? "sostenuto" : side === "gauche" ? "soft" : "forte";
}
export type Nav = {
  mode: Model;
  repeating: boolean;
  comparative: boolean;
  preparation: number | null;
  registers: boolean;
  strings: Registers;
  after: Stop | null;
  radiation: Site;
  survey: Survey | null;
  // The original "pedale" route keeps the right pedal as its default.
  // Only the right pedal controls Playback. The two diagrams keep their
  // own silent poses, including while another view is active.
  sustain: boolean;
  pedalView: PedalView;
  shift: SoftPose;
  sostenuto: SostenutoPose;
  panorama: boolean;
  setting: Setting;
  audition: boolean;
  angle: Angle;
  piece: Item;
  isolated: boolean;
  macro: boolean;
  masks: Mask[];
  labels: boolean;
  loupe: boolean;
  full: boolean;
  reading: Reading;
  // Keep the chosen detail stable while the mechanism moves through a cycle.
  detail: View | null;
  selected: Part | null;
  shortcuts: boolean;
  setup: "auto" | "still" | "move";
  fallback: boolean;
};
export type Framing = {
  target: [number, number, number];
  az: number;
  el: number;
  zoom: number;
};
export type Instrument = {
  send?: (key: Controls) => void;
  read?: () => Record<string, unknown>;
  orbit?: (angle: number, anchor?: Framing) => void;
  settle?: () => void;
  shareFrame?: () => void;
  before?: () => void;
  after?: (calls: number, faces: number) => void;
  rendered?: (time: number) => void;
  tags: HTMLDivElement | null;
  lens: HTMLCanvasElement | null;
  foot?: HTMLCanvasElement | null;
  preview: HTMLCanvasElement | null;
};
function match<T extends object>(
  dictionary: T,
  entry: string | null,
  defaultKey: keyof T,
): keyof T {
  return entry && Object.hasOwn(dictionary, entry)
    ? (entry as keyof T)
    : defaultKey;
}
export function navFrom(q: URLSearchParams): Nav {
  const a = q.get("vue");
  const config = q.get("configuration");
  const plan = q.get("plan");
  const legacy = q.get("calques") ?? "";
  const masks = /^[012]{5}$/.test(legacy)
    ? legacy + legacy[4] + legacy[4] + legacy[0] + legacy[2]
    : legacy;
  const mode =
    q.get("mode") === "jouer"
      ? "jouer"
      : q.get("mode") === "comprendre"
        ? "comprendre"
        : q.get("mode") === "anatomie" ||
            q.has("isoler") ||
            q.has("macro") ||
            q.has("calques")
          ? "anatomie"
          : "observer";
  return {
    mode,
    comparative:
      q.get("parcours") === "repetition" && q.get("comparatif") === "1",
    repeating: q.get("parcours") === "repetition",
    preparation:
      q.has("remontee") && /^(0|1|0\.\d+)$/.test(q.get("remontee") ?? "")
        ? Number(q.get("remontee"))
        : null,
    registers: q.get("parcours") === "registres",
    strings: registersFrom(q),
    ...radiationFrom(q),
    sustain: q.get("parcours") === "pedale",
    pedalView: pedalFrom(q),
    sostenuto: sostenutoFrom(q),
    shift: softFrom(q),
    panorama: q.get("plan") === "piano",
    after:
      q.get("parcours") === "apres"
        ? match(trail, q.get("etape"), "marteau")
        : null,
    audition: false,
    setting: match(
      settings,
      config,
      config === "0"
        ? "ferme"
        : config === "60"
          ? "demonte"
          : config === "100"
            ? "eclate"
            : "ouvert",
    ),
    angle: match(
      angles,
      a,
      a === "side" ? "profil" : a === "top" ? "dessus" : "ensemble",
    ),
    piece: match(atlas, q.get("piece"), "keys"),
    isolated: q.get("isoler") === "1",
    macro: q.get("macro") === "1",
    labels: q.has("reperes") ? q.get("reperes") === "1" : mode === "comprendre",
    loupe: false,
    full: q.get("grand") === "1",
    masks: [...(/^[012]{9}$/.test(masks) ? masks : "000000000")].map(
      Number,
    ) as Mask[],
    reading: match(readings, plan, "action"),
    detail: null,
    selected: null,
    shortcuts: true,
    setup: "auto",
    fallback: q.has("diagramme"),
  };
}
export function frameKey(n: Nav) {
  if (n.sustain && n.mode === "comprendre")
    return n.panorama ? "pedal-whole" : "pedal-mute";
  if (boardView(n)) return "soundboard-do4";
  if (n.mode === "comprendre" && n.after === "cordes" && n.reading === "detail")
    return "unison-do4";
  if (n.mode === "comprendre")
    return n.reading === "coupe"
      ? "action"
      : n.reading === "detail"
        ? `detail-${n.detail ?? "escape"}`
        : n.reading;
  if (n.audition) return "do4-monte";
  return n.isolated
    ? `isolated-${n.piece}`
    : n.macro
      ? `focus-${n.piece}`
      : `${n.angle}-${n.setting}`;
}
function frameFrom(s: string | null): Framing | null {
  if (!s) return null;
  const [x, y, z, az, el, zoom, ...extra] = s.split(",").map(Number);
  if (
    extra.length ||
    ![x, y, z, az, el, zoom].every(Number.isFinite) ||
    Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 6 ||
    zoom < 0.15 ||
    zoom > 90 ||
    Math.abs(az) > Math.PI + 0.001 ||
    Math.abs(el) > 1.571
  )
    return null;
  return { target: [x, y, z], az, el, zoom };
}
export class Visit {
  readonly store: ReturnType<typeof createStore<Nav, []>>;
  // Kept outside Nav. Changing the light must never prepare the instrument
  // again, interrupt a transition or touch the camera's saved frames.
  readonly rendering: ReturnType<typeof createStore<FeltLook, []>>;
  readonly clock: Playback;
  readonly api: Instrument = { tags: null, lens: null, preview: null };
  readonly frames = new Map<string, Framing>();
  readonly compareFelts: boolean;
  readonly inspect: boolean;
  readonly capture: boolean;
  private reference: View | null = null;
  readonly openingRotation: number;
  onMessage: (text: string) => void = () => {};
  constructor(q: URLSearchParams, clock = new Playback()) {
    const init = navFrom(q);
    this.compareFelts = q.get("etude") === "feutres";
    const look = q.get("rendu");
    this.rendering = createStore<FeltLook>(() =>
      look === "A" || look === "interieur" ? "A" : look === "B" ? "B" : "C",
    );
    this.clock = clock;
    if (
      (init.registers ||
        init.repeating ||
        init.pedalView !== "forte" ||
        init.survey) &&
      init.mode === "comprendre"
    )
      init.full = false;
    const theta = Number(q.get("tour"));
    this.openingRotation = Number.isFinite(theta)
      ? clamp(theta, -Math.PI, Math.PI)
      : 0;
    this.capture = q.has("capture");
    this.inspect = q.has("inspect") || this.capture;
    this.lessonRate = q.get("vitesse") === "reel" ? "real" : "slow";
    clock.rate = init.mode !== "comprendre" ? "real" : this.lessonRate;
    if (q.get("son") === "0") clock.muted = true;
    const p = phaseFrom(q.get("phase"));
    if (p > 0) void clock.seek(p);
    if (init.reading === "detail")
      init.detail = match(focusViews, q.get("detail"), momentAt(p).view);
    if (init.after) this.lastStop = init.after;
    if (init.after)
      Object.assign(
        init,
        scene(
          init.after,
          q.get("plan") === "detail"
            ? false
            : q.get("plan") === "coupe"
              ? true
              : undefined,
        ),
      );
    if (init.sustain) {
      init.reading = init.fallback ? "coupe" : "detail";
      init.detail = "mute";
      if (init.mode === "comprendre") {
        clock.reset();
        clock.setRate("real");
      }
    }
    if (this.capture) init.labels = false;
    this.store = createStore<Nav>(() => init);
    const saved = frameFrom(q.get("cadre"));
    if (saved) this.frames.set(frameKey(init), saved);
    const view = q.get("temoin");
    if (this.capture && view && Object.hasOwn(views, view))
      this.calibrate(view as View);
    this.clock.subscribe(() => {
      if (!this.clock.live) this.backToLayout();
      if (
        this.clock.failed &&
        this.clock.state !== "loading" &&
        !this.lastError
      )
        this.onMessage(
          "Le son n’a pas pu démarrer. Rejouez le Do4 pour réessayer.",
        );
      this.lastError = this.clock.failed && this.clock.state !== "loading";
    });
  }
  private lessonRate: Playback["rate"] = "slow";
  private lastError = false;
  private beforePlay: Nav | null = null;
  private readyToPlay: (() => void) | null = null;
  // A single pending playback may acquire audio synchronously on the
  // initiating gesture. Its clock only starts after a joined frame.
  private backToLayout() {
    const prev = this.beforePlay;
    if (!prev) return;
    this.beforePlay = null;
    this.readyToPlay?.();
    this.readyToPlay = null;
    this.frames.delete("do4-monte");
    this.store.setState({
      ...prev,
      full: this.nav.full,
      setup: this.nav.setup,
      shortcuts: this.nav.shortcuts,
    });
  }
  submitted(n: Nav, joined: boolean) {
    if (!joined || !this.readyToPlay || n !== this.nav || !n.audition) return;
    const start = this.readyToPlay;
    this.readyToPlay = null;
    start();
  }

  get nav() {
    return this.store.getState();
  }
  get path() {
    return this.reference;
  }
  // Review only. No change of geometry, clock or materials for the capture.
  calibrate(view: View) {
    if (!this.capture || !Object.hasOwn(views, view)) return;
    this.reference = view;
    this.patch({
      mode: full(view) ? "observer" : "comprendre",
      setting: view === "cordes" || view === "lane" ? "demonte" : "ouvert",
      reading:
        view === "ghost" ? "ghost" : view === "action" ? "action" : "detail",
      detail: view,
      selected: null,
      labels: false,
      loupe: false,
      angle: "ensemble",
      masks: clearMasks(),
      isolated: false,
      macro: false,
    });
  }
  patch(p: Partial<Nav>) {
    if (
      this.beforePlay &&
      ("mode" in p ||
        "setting" in p ||
        "angle" in p ||
        "masks" in p ||
        "isolated" in p ||
        "piece" in p ||
        "macro" in p ||
        "fallback" in p)
    ) {
      this.clock.pause();
    }
    this.store.setState(p);
  }
  get index() {
    return stepIndex(this.clock.p);
  }
  get spot() {
    return momentAt(this.clock.p);
  }
  private restoreMacro = false;
  isolate() {
    if (!this.nav.isolated) this.restoreMacro = this.nav.macro;
    this.patch({
      isolated: !this.nav.isolated,
      macro: this.nav.isolated && this.restoreMacro,
      loupe: false,
    });
  }
  private lessonLabels = true;
  private observerLabels = false;
  private anatomyMasks = clearMasks();
  private beforeStrings?: Pick<Nav, "piece" | "macro" | "isolated" | "masks">;
  showStrings() {
    const { piece, macro, isolated, masks, fallback } = this.nav;
    this.toggle("anatomie");
    this.beforeStrings = { piece, macro, isolated, masks };
    this.patch({
      piece: "strings",
      macro: false,
      isolated: !fallback,
      loupe: false,
    });
  }
  toggle(next: Model) {
    if (this.nav.mode === next) return;
    if (this.nav.sustain) this.clock.reset();
    else if (this.clock.live || this.clock.sounding) this.clock.pause();
    if (this.nav.mode === "comprendre" && !this.nav.sustain)
      this.lessonRate = this.clock.rate;
    this.clock.setRate(
      this.nav.sustain || next !== "comprendre" ? "real" : this.lessonRate,
    );
    const n = this.nav;
    if (n.mode === "comprendre") this.lessonLabels = n.labels;
    else this.observerLabels = n.labels;
    const previous =
      next === "comprendre" && n.registers ? this.beforeStrings : undefined;
    this.beforeStrings = undefined;
    if (n.mode === "anatomie") this.anatomyMasks = previous?.masks ?? n.masks;
    this.patch({
      mode: next,
      ...(next === "jouer" ? { full: false } : {}),
      ...previous,
      ...(next === "comprendre" &&
      (n.registers ||
        n.repeating ||
        n.pedalView !== "forte" ||
        (n.after === "table" && n.survey))
        ? { full: false }
        : {}),
      loupe: false,
      labels: next === "comprendre" ? this.lessonLabels : this.observerLabels,
      ...(next === "observer"
        ? { isolated: false, macro: false, masks: clearMasks() }
        : next === "anatomie" && n.mode === "observer"
          ? { masks: this.anatomyMasks }
          : {}),
    });
  }
  private gestureView: Pick<Nav, "reading" | "detail"> = {
    reading: "action",
    detail: null,
  };
  private prior?: Pick<Nav, "after" | "reading" | "detail"> & { phase: number };
  private gestureFull = false;
  fromGesture = false;
  chooseRepetition(link = false) {
    const n = this.nav;
    if (n.repeating) {
      this.toggle("comprendre");
      return;
    }
    const from =
      n.mode === "comprendre" && !n.after && !n.registers && !n.sustain;
    this.chooseCourse(false);
    this.clock.stop();
    const phase = this.clock.p;
    this.fromGesture = link;
    this.gestureFull = from && n.full;
    this.patch({
      repeating: true,
      full: false,
      loupe: false,
      preparation:
        from && phase >= phases.held && phase < 1
          ? Math.round(((phase - phases.held) / (1 - phases.held)) * 1e8) / 1e8
          : null,
    });
  }
  private leaveRepetition() {
    if (!this.nav.repeating) return;
    this.patch({
      repeating: false,
      comparative: false,
      full: this.gestureFull && this.nav.mode === "comprendre",
      preparation: null,
    });
    this.gestureFull = false;
  }
  chooseRegisters() {
    if (this.nav.registers) this.toggle("comprendre");
    else this.chooseCourse(false);
    this.clock.stop();
    this.patch({ registers: true, full: false, loupe: false, selected: null });
  }
  editStrings(update: Partial<Registers>) {
    this.patch({ strings: { ...this.nav.strings, ...update } });
  }
  editShift(change: Partial<SoftPose>) {
    if (this.nav.pedalView === "soft" && this.nav.mode === "comprendre")
      this.patch({ shift: { ...this.nav.shift, ...change } });
  }
  moveSostenuto(action: SostenutoAction) {
    if (this.nav.mode === "comprendre" && this.nav.pedalView === "sostenuto")
      this.patch({ sostenuto: changePose(this.nav.sostenuto, action) });
  }
  private lastPedal: PedalView = "forte";
  get pedalChoice() {
    return this.nav.sustain ? this.nav.pedalView : this.lastPedal;
  }
  get fromDamper() {
    return this.nav.sustain && this.prior?.after === "etouffoir";
  }
  choosePedal(pedalView: PedalView = "forte") {
    this.leaveRepetition();
    if (this.nav.registers) this.patch({ registers: false });
    this.toggle("comprendre");
    if (this.nav.sustain) {
      if (pedalView === this.nav.pedalView) return;
      this.clock.reset();
      this.patch({ pedalView, full: false, loupe: false });
      return;
    }
    const { after, reading, detail } = this.nav;
    this.prior = { after, reading, detail, phase: this.clock.p };
    this.lessonRate = this.clock.rate;
    this.clock.reset();
    this.clock.setRate("real");
    this.patch({
      sustain: true,
      pedalView,
      full: false,
      after: null,
      selected: null,
      reading: this.nav.fallback ? "coupe" : "detail",
      detail: "mute",
      loupe: false,
    });
  }
  private exitPedal() {
    if (!this.nav.sustain) return;
    this.lastPedal = this.nav.pedalView;
    const { phase, ...view } = this.prior ?? {
      phase: 0,
      after: null,
      reading: "action" as const,
      detail: null,
    };
    this.clock.reset();
    this.clock.setRate(this.lessonRate);
    this.patch({ sustain: false, pedalView: "forte", ...view });
    if (phase) void this.clock.seek(phase);
  }
  // Reading the paper suspends even a pending attack. The gesture stays at
  // its current phase and is never restarted by switching views.
  readSurvey(survey: Survey | null) {
    if (!inSection(this.nav)) return;
    if (survey && (this.clock.live || this.clock.sounding)) this.clock.pause();
    this.patch({
      survey,
      ...(survey ? { full: false, ...scene("table", true) } : {}),
    });
  }
  private lastStop: Stop = "marteau";
  follow(stop: Stop, section?: boolean) {
    this.leaveRepetition();
    if (this.nav.registers) this.patch({ registers: false });
    this.exitPedal();
    const { after, reading, detail } = this.nav;
    if (!after) this.gestureView = { reading, detail };
    this.lastStop = stop;
    this.patch({
      after: stop,
      survey: null,
      ...scene(stop, section),
      selected: null,
      loupe: false,
    });
  }
  chooseCourse(after: boolean) {
    this.leaveRepetition();
    if (this.nav.registers) this.patch({ registers: false });
    this.toggle("comprendre");
    this.exitPedal();
    if (after === !!this.nav.after) return;
    if (after) this.follow(this.lastStop);
    else this.patch({ after: null, ...this.gestureView, selected: null });
  }
  get lessonLink() {
    const piece = this.nav.piece;
    if (piece === "lyre")
      return {
        label: this.nav.fallback
          ? "Pédale forte · coupe"
          : "Explorer la pédale forte",
        view: "mute" as const,
      };
    if (piece === "strings")
      return {
        label: "Suivre les trois cordes du Do4",
        stop: "cordes" as const,
      };
    if (piece === "board")
      return { label: "De la table à l’air", stop: "table" as const };
    if (this.nav.fallback) return { label: "Voir la coupe du Do4", view: null };
    switch (this.nav.piece) {
      case "keys":
        return { label: "Voir la touche du Do4", view: "front" as const };
      case "pins":
      case "frame":
        return { label: "Voir les cordes du Do4", view: "strike" as const };

      case "action":
        return { label: "Suivre la mécanique du Do4", view: null };
      default:
        return { label: "Découvrir le geste du Do4", view: null };
    }
  }
  openLesson() {
    if (this.nav.piece === "lyre") return this.choosePedal();
    const link = this.lessonLink;
    this.toggle("comprendre");
    if (link.stop) return this.follow(link.stop);
    this.chooseCourse(false);
    const view = link.view;
    this.read(this.nav.fallback ? "coupe" : view ? "detail" : "action", view);
  }
  configure(setting: Setting) {
    if (
      this.nav.setting !== setting &&
      setting === "eclate" &&
      (this.clock.live || this.clock.sounding)
    )
      this.clock.pause();
    this.patch({ setting, macro: false, isolated: false, loupe: false });
  }
  layer(i: number, state: Mask) {
    this.patch({
      isolated: false,
      masks: this.nav.masks.map((x, j) => (i === j ? state : x)),
    });
  }
  angle(angle: Angle) {
    const n = this.nav;
    const next = { ...n, angle, macro: false, isolated: false, loupe: false };
    if (frameKey(next) === frameKey(n)) this.api.send?.("reset");
    this.patch(next);
  }
  part(piece: Item) {
    if (this.nav.mode === "observer") {
      this.toggle("anatomie");
      this.layer(atlas[piece].layer, 0);
    }
    this.patch({ piece, macro: false, loupe: false });
  }
  inspectPart(part: Part) {
    if (this.nav.sustain && this.nav.mode === "comprendre") {
      if (part === "key") this.clock.toggleKey();
      return;
    }
    if (this.nav.mode === "comprendre" && this.nav.after) {
      this.follow(
        part === "damper" || part === "lift"
          ? "etouffoir"
          : part === "strings"
            ? "cordes"
            : "marteau",
      );
      return;
    }
    if (part === "key") {
      this.play();
      return;
    }
    if (this.nav.mode !== "comprendre") {
      this.part(part === "strings" || part === "damper" ? "strings" : "action");
      return;
    }
    this.patch({ selected: part, reading: "detail", detail: focus[part] });
  }
  read(reading: Reading, view: View | null = null) {
    this.patch({
      after: null,
      reading,
      detail: reading === "detail" ? (view ?? this.spot.view) : null,
      selected: null,
      loupe: false,
    });
  }
  step(dir: number) {
    return this.go(advance(this.clock.p, dir), dir > 0);
  }
  go(p: number, sound = false) {
    if (this.nav.selected) this.patch({ selected: null });
    return this.clock.seek(clamp(p), sound);
  }
  reset() {
    this.clock.reset();
    if (this.nav.selected) this.patch({ selected: null });
  }
  play(hold = false, resume = false) {
    const n = this.nav;
    const exploded = n.setting === "eclate" && !n.macro && !n.isolated;
    if (
      n.mode !== "comprendre" &&
      !n.fallback &&
      (exploded || this.beforePlay)
    ) {
      this.beforePlay ??= n;
      this.readyToPlay?.();
      const mounted = new Promise<void>((ready) => {
        this.readyToPlay = ready;
      });
      this.store.setState({
        audition: true,
        setting: "demonte",
        masks: clearMasks(),
        selected: null,
        labels: false,
        loupe: false,
        piece: "keys",
      });
      void this.clock.play(hold, resume, mounted);
      return;
    }
    if (this.nav.selected) this.patch({ selected: null });
    void this.clock.play(hold, resume);
  }
  run() {
    if (this.clock.live) this.clock.pause();
    else if (
      this.nav.mode === "comprendre" &&
      this.nav.after &&
      this.clock.state === "step"
    )
      this.play();
    else this.play(false, this.clock.p > 0 && this.clock.p < 1);
  }
  query(withCamera = false) {
    const n = this.nav,
      c = this.clock,
      q = new URLSearchParams();
    const look = this.rendering.getState();
    if (look !== "C") q.set("rendu", look);
    if (n.mode === "jouer") return new URLSearchParams("mode=jouer");
    if (n.mode !== "observer") q.set("mode", n.mode);
    if (n.registers) {
      writeRegisters(q, n.strings);
      if (n.mode === "comprendre") {
        if (c.muted) q.set("son", "0");
        return q;
      }
    }
    if (n.repeating) {
      q.set("parcours", "repetition");
      if (n.comparative) q.set("comparatif", "1");
      if (n.preparation !== null) q.set("remontee", String(n.preparation));
    }
    if (n.sustain) {
      q.set("parcours", "pedale");
      if (n.pedalView !== "forte") {
        if (n.pedalView === "soft") writeSoft(q, n.shift);
        else writeSostenuto(q, n.sostenuto);
        if (n.mode === "comprendre") {
          if (c.muted) q.set("son", "0");
          return q;
        }
      }
    }
    if (n.after) {
      q.set("parcours", "apres");
      q.set("etape", n.after);
      if (n.after === "table") {
        if (n.radiation !== "air") q.set("rayonnement", n.radiation);
        if (n.survey) q.set("mesure", n.survey);
      }
    }
    if (n.reading !== "action") q.set("plan", n.reading);
    if (n.detail) q.set("detail", n.detail);
    if (n.sustain && n.panorama) q.set("plan", "piano");
    if (c.p > 0 && !n.sustain) q.set("phase", phasesLink(c.p));
    if ((n.mode !== "comprendre" ? this.lessonRate : c.rate) === "real")
      q.set("vitesse", "reel");
    if (c.muted) q.set("son", "0");
    if (n.angle !== "ensemble") q.set("vue", n.angle);
    if (n.setting !== "ouvert") q.set("configuration", n.setting);
    if (n.piece !== "keys") q.set("piece", n.piece);
    if (n.macro) q.set("macro", "1");
    if (n.isolated) q.set("isoler", "1");
    if (n.masks.some(Boolean)) q.set("calques", n.masks.join(""));
    if (n.labels !== (n.mode === "comprendre"))
      q.set("reperes", n.labels ? "1" : "0");
    if (n.full) q.set("grand", "1");
    const frame = this.frames.get(frameKey(n));
    if (frame && withCamera)
      q.set(
        "cadre",
        [...frame.target, frame.az, frame.el, frame.zoom]
          .map((a) => Math.round(a * 1e7) / 1e7)
          .join(","),
      );
    return q;
  }
}
export const focusViews = {
  balance: "Balancier",
  front: "Touche",
  escape: "Échappement",
  strike: "Frappe",
  check: "Attrape",
  mute: "Étouffoir",
  vibration: "Cordes",
  profile: "Profil",
  top: "Dessus",
  length: "Chevalet de table",
};
