import { inWorkspace, shortcutsEnabled } from "./keyboard";

import { PlayTools } from "./PlayTools";
import release from "./release.json";
import { focusLesson, gallery, Picker, Welcome } from "./Catalogue";
import {
  currentCourse,
  entry,
  remember,
  courseQuery,
  previewQuery,
  resume,
} from "./discovery";
import { inSection, measuring } from "./radiation-state";
import { Support, useScrub } from "./SoundPath";
import { quietRoom } from "./audio";
import { examples } from "./soft-state";
import { sampleKeys } from "./sostenuto-state";
import { ArrowLeft, Info, Keyboard } from "lucide-react";
import {
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createRoot } from "react-dom/client";
import { useStore } from "zustand";
import {
  CameraBar,
  Rendering,
  Guide,
  Header,
  Notice,
  type Panel,
  Player,
  picture,
  Rail,
  Title,
} from "./Controls";
import { Paper } from "./Paper";
import { Sheet } from "./Sheet";
import { clearMasks, type Controls, type Nav, Visit } from "./visit";
import "./style.css";
import "./trail.css";
import "./pedal.css";
import "./access.css";
import "./rendering.css";
import "./lessons.css";

const loadRadiation = () => import("./Radiation");
const loadSoft = () => import("./SoftPedal");
const loadSostenuto = () => import("./Sostenuto");
const loadPaper = () => import("./RepeatPaper");
const loadScene = () => import("./PianoScene");
const loadRegisters = () => import("../registers/app");

// Commit the scene as soon as the module arrives. Nesting a lazy Canvas
// inside Suspense delayed the first frame by ~275 ms on cold visits.
function useModule<T>(active: boolean, load: () => Promise<T>) {
  const [module, setModule] = useState<T | null | false>(null);
  useEffect(() => {
    if (!active || module !== null) return;
    let current = true;
    load().then(
      (value) => {
        if (current) setModule(() => value);
      },
      () => {
        if (current) setModule(false);
      },
    );
    return () => {
      current = false;
    };
  }, [active, load, module]);
  return module;
}
function Reload() {
  return (
    <p role="alert">
      Chargement interrompu.{" "}
      <button type="button" onClick={() => location.reload()}>
        Réessayer
      </button>
    </p>
  );
}
const {
  q: initial,
  welcome,
  direct,
} = entry(
  previewQuery(new URLSearchParams(location.search), location.hostname),
);
class Boundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}
declare global {
  interface Window {
    pianoVisit?: Visit;
  }
}
const commands: Record<string, Controls> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  KeyA: "pan-left",
  KeyD: "pan-right",
  KeyW: "pan-up",
  KeyS: "pan-down",
  KeyR: "reset",
  Equal: "in",
  NumpadAdd: "in",
  Minus: "out",
  NumpadSubtract: "out",
};
function useKeys(
  v: Visit,
  blocking: boolean,
  enter: () => void,
  open: (k: Panel) => void,
) {
  useEffect(() => {
    let held = false;
    const down = (e: KeyboardEvent) => {
      if (blocking || e.defaultPrevented) return;
      if (!inWorkspace(e) && !(v.nav.full && e.code === "Escape")) return;
      if (
        !v.nav.shortcuts &&
        (e.code.startsWith("Key") ||
          e.code.startsWith("Digit") ||
          (e.key.length === 1 && e.code !== "Space") ||
          (commands[e.code] && !e.code.startsWith("Arrow")))
      )
        return;
      const n = v.nav,
        c = v.clock;
      const obs = n.mode !== "comprendre";
      if (e.key === "?" && n.shortcuts && !e.repeat) {
        e.preventDefault();
        open("raccourcis");
        return;
      }
      if (measuring(n) && !["KeyO", "KeyN", "KeyC"].includes(e.code)) {
        if (e.code === "Escape") {
          e.preventDefault();
          v.readSurvey(null);
          requestAnimationFrame(() =>
            document.querySelector<HTMLElement>("[data-schematic]")?.focus(),
          );
        }
        return;
      }
      // Both diagrams are silent. No event reaches the Do4 transport, even
      // while their modules are loading. Keep native button activation.
      if (
        !obs &&
        n.pedalView !== "forte" &&
        !["KeyO", "KeyN", "KeyC"].includes(e.code)
      ) {
        if (e.repeat) {
          // A held Enter would otherwise fire native clicks on every repeat.
          if (n.pedalView === "sostenuto" && e.key === "Enter")
            e.preventDefault();
          return;
        }
        if (n.pedalView === "sostenuto") {
          if (e.code === "KeyP") v.moveSostenuto("pedal");
          else if (e.code === "Escape") v.moveSostenuto("reset");
          // Keep the number row on AZERTY but leave keypad arrows to the browser.
          else if (
            /^Digit[1-4]$/.test(e.code) ||
            (/^Numpad[1-4]$/.test(e.code) && /^[1-4]$/.test(e.key))
          )
            v.moveSostenuto(sampleKeys[Number(e.code.at(-1)) - 1]);
          else return;
          e.preventDefault();
          return;
        }
        if (e.code === "KeyP") v.editShift({ down: !n.shift.down });
        else if (e.code === "KeyK") {
          const next = {
            repos: "frappe",
            frappe: "rebond",
            rebond: "repos",
          } as const;
          v.editShift({ instant: next[n.shift.instant] });
        } else if (e.code === "Escape")
          v.editShift({ down: false, instant: "repos" });
        else if (/^Digit[1-4]$/.test(e.code))
          v.editShift({ key: examples[Number(e.code.at(-1)) - 1].id });
        else return;
        e.preventDefault();
        return;
      }
      if (
        !obs &&
        (n.registers || n.repeating) &&
        !["KeyO", "KeyN", "KeyC"].includes(e.code)
      )
        return;
      const cmd =
        e.key === "+" ? "in" : e.key === "-" ? "out" : commands[e.code];
      if (cmd) {
        if (n.fallback || (!obs && n.reading === "coupe")) return;
        if (n.loupe && e.key.startsWith("Arrow")) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        v.api.send?.(cmd);
        return;
      }
      if (
        e.code === "Space" &&
        e.target instanceof Element &&
        e.target.closest("button,a,summary")
      )
        return;
      if (e.repeat) {
        if (e.code === "Space") e.preventDefault();
        return;
      }
      if (!obs && n.sustain) {
        if (e.code === "KeyP") {
          e.preventDefault();
          c.setPedal(!c.pedal);
          return;
        }
        if (e.code === "Space") {
          e.preventDefault();
          c.toggleKey();
          return;
        }
        if (e.code === "Escape" && !n.full) {
          c.reset();
          return;
        }
        if (
          [
            "Digit1",
            "Digit2",
            "Digit3",
            "KeyT",
            "KeyL",
            "PageDown",
            "PageUp",
          ].includes(e.code)
        )
          return;
      }
      switch (e.code) {
        case "KeyO":
          v.toggle("observer");
          break;
        case "KeyN":
          v.toggle("anatomie");
          break;
        case "KeyC":
          enter();
          break;
        case "KeyK":
          // A key held by a button belongs to that button. K must neither
          // strike it twice nor release it on the subsequent keyup.
          if (c.manual) break;
          held = true;
          if (n.sustain && !obs) c.toggleKey();
          else v.play(true);
          break;
        case "Space":
          if (obs && !c.live) v.play();
          else v.run();
          break;
        case "PageDown":
        case "PageUp":
          if (obs) return;
          void v.step(e.code === "PageDown" ? 1 : -1);
          break;
        case "KeyT":
          if (obs) v.angle(n.angle === "dessus" ? "ensemble" : "dessus");
          else if (!n.after) v.read("detail", "top");
          break;
        case "KeyF":
          v.patch({ full: !n.full });
          break;
        case "KeyL":
          v.patch({ labels: !n.labels, loupe: false });
          break;
        case "Digit1":
        case "Digit2":
        case "Digit3": {
          const i = Number(e.code.at(-1)) - 1;
          if (obs) v.angle((["ensemble", "profil", "dessus"] as const)[i]);
          else if (n.after) v.follow(n.after, i === 1);
          else v.read((["action", "coupe", "detail"] as const)[i]);
          break;
        }
        case "Escape":
          if (n.loupe) v.patch({ loupe: false });
          else if (n.full) v.patch({ full: false });
          else if (obs && n.isolated) v.isolate();
          else if (obs && n.macro) v.patch({ isolated: false, macro: false });
          else if (c.live || c.sounding) c.pause();
          else if (!obs && n.after && n.reading === "coupe")
            v.follow(n.after, false);
          else if (!obs && !n.after && n.reading !== "action") v.read("action");
          else v.reset();
          break;
        default:
          return;
      }
      if (["KeyN", "KeyC", "KeyO"].includes(e.code)) {
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLElement>("[data-workspace]")
            ?.focus({ preventScroll: true }),
        );
      }
      e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "KeyK" && held) {
        held = false;
        v.clock.release();
      }
    };
    const leave = () => {
      held = false;
      if (v.nav.sustain && v.nav.mode === "comprendre") v.clock.reset();
      else if (v.clock.live || v.clock.sounding) v.clock.pause();
    };
    const hide = () => {
      if (document.hidden) leave();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("pagehide", leave);
    window.addEventListener("blur", leave);
    document.addEventListener("visibilitychange", hide);
    return () => {
      if (held) v.clock.release();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("blur", leave);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [v, blocking, enter, open]);
}
function pageTitle(n: Nav, landing: boolean) {
  if (landing) return "Du geste au son";
  if (n.mode === "jouer") return "Jouer";
  if (n.mode !== "comprendre") return "Piano à queue";
  if (n.repeating) return "La répétition";
  if (n.registers) return "Du grave à l’aigu";
  if (n.pedalView === "sostenuto") return "Pédale sostenuto";
  if (n.pedalView === "soft") return "Pédale douce";
  if (n.sustain) return "Pourquoi le son persiste-t-il ?";
  if (measuring(n)) return "Rayonnement · Mesure publiée";
  if (inSection(n)) return "Rayonnement · Table et air";
  return n.after ? "Après la frappe" : "De la touche au marteau";
}
function useVisit(v: Visit, n: Nav, landing: boolean, paperClock: boolean) {
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      v.clock.reduced =
        n.setup === "still" || (n.setup === "auto" && media.matches);
      if (v.clock.reduced) {
        v.api.settle?.();
        window.dispatchEvent(new Event("piano:reduce"));
      }
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [v, n.setup]);
  useEffect(() => {
    if (v.inspect) window.pianoVisit = v;
    document.title = `[Préproduction V${release.version}] ${pageTitle(n, landing)} · Inside the Piano`;
    const cordDetail =
      n.mode === "anatomie" &&
      n.macro &&
      (n.piece === "strings" || n.piece === "pins");
    const update = () => {
      if (v.clock.live) return;
      const q = courseQuery(v, landing, initial.has("cadre") || cordDetail);
      if (v.compareFelts) q.set("etude", "feutres");
      if (gallery) q.set("galerie", gallery);
      remember(q);
      if (v.inspect) return;
      if (n.mode === "jouer") {
        new URLSearchParams(location.search).forEach((value, key) => {
          if (key.startsWith("rep-")) q.set(key, value);
        });
      }
      if (n.fallback) q.set("diagramme", "1");
      const url = location.pathname + (q.size ? `?${q}` : "");
      if (location.pathname + location.search !== url)
        history.replaceState(null, "", url);
    };
    update();
    const unclock = v.clock.subscribe(update);
    const unlight = v.rendering.subscribe(update);
    if (cordDetail) v.api.shareFrame = update;
    return () => {
      unclock();
      unlight();
      v.api.shareFrame = undefined;
    };
  }, [v, n, landing]);
  useEffect(() => {
    if (!paperClock) return;
    let f = 0;
    function tick() {
      f = 0;
      if (v.clock.tick()) wake();
    }
    function wake() {
      if (!f) f = requestAnimationFrame(tick);
    }
    v.clock.wake = wake;
    wake();
    return () => {
      cancelAnimationFrame(f);
      if (v.clock.wake === wake) v.clock.wake = () => {};
    };
  }, [v, paperClock]);
}
function QuickPlay({ v }: { v: Visit }) {
  const c = v.clock;
  useSyncExternalStore(c.subscribe, () => c.live);
  return (
    <button
      type="button"
      onClick={() =>
        v.nav.mode !== "comprendre" && !c.live ? v.play() : v.run()
      }
    >
      {c.live ? "Pause" : "Jouer Do4"}
    </button>
  );
}
// A tap on « Centrer » can originate below the drawing on short screens.
// Bring back only the missing part, leaving the page alone during scrubbing.
function useStageVisibility(n: Nav) {
  const el = useRef<HTMLDivElement>(null);
  const context = [
    n.mode,
    n.macro,
    n.isolated,
    n.reading,
    n.full,
    n.piece,
  ].join("/");
  const last = useRef(context);
  const reveal = useCallback(() => {
    const rect = el.current?.getBoundingClientRect();
    if (!rect || rect.height > window.innerHeight) return;
    if (rect.top < 0 || rect.bottom > window.innerHeight)
      el.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, []);
  useEffect(() => {
    if (context === last.current) return;
    last.current = context;
    const id = requestAnimationFrame(reveal);
    return () => cancelAnimationFrame(id);
  }, [context, reveal]);

  return el;
}
function Study() {
  const [v] = useState(() => {
    const s = new Visit(initial);
    s.patch({ shortcuts: shortcutsEnabled() });
    if (typeof WebGL2RenderingContext === "undefined")
      s.patch({ fallback: true });
    s.clock.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return s;
  });
  const n = useStore(v.store);
  const playing = n.mode === "jouer";
  const playFrame = useRef<HTMLIFrameElement>(null);
  const leavingPlay = useRef(false);
  const [playReady, setPlayReady] = useState<boolean | null>(null);
  useEffect(() => {
    if (!playing) setPlayReady(null);
  }, [playing]);
  const measure = useRef<HTMLSpanElement>(null);
  const [largeText, reflow] = useState(false);
  useEffect(() => {
    // Text-only zoom can change glyph widths without changing the viewport.
    const element = measure.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      reflow(entry.contentRect.width > 135),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState("");
  const ready = useCallback(() => setLoaded(true), []);
  const fail = useCallback(() => {
    setLoaded(false);
    v.patch({ fallback: true });
  }, [v]);
  const open = useCallback(
    (k: Panel) => {
      if (v.nav.sustain && v.nav.mode === "comprendre") v.clock.reset();
      else if (v.clock.live || v.clock.sounding) v.clock.pause();
      if (v.nav.registers || v.nav.repeating)
        window.dispatchEvent(new Event("piano:quiet"));
      setPanel(k);
    },
    [v],
  );
  const desk = { v, n, open };
  const stageRef = useStageVisibility(n);
  const [intro, setIntro] = useState(welcome && n.mode === "comprendre");
  const strings = n.registers && n.mode === "comprendre";
  const landing = intro && n.mode === "comprendre";
  const pedalDiagram =
    !landing && n.mode === "comprendre" && n.pedalView !== "forte";
  const soft = pedalDiagram && n.pedalView === "soft";
  const centre = pedalDiagram && n.pedalView === "sostenuto";
  const left = useModule(soft, loadSoft);
  const middle = useModule(centre, loadSostenuto);
  const pedalModule = soft ? left : middle;
  const section = !playing && !landing && inSection(n);
  const study = !playing && !landing && measuring(n);
  const path = useModule(section, loadRadiation);
  useEffect(() => {
    if (pedalDiagram || study) quietRoom();
  }, [pedalDiagram, study]);
  const comparing =
    !landing &&
    n.mode === "comprendre" &&
    n.repeating &&
    (n.comparative || n.fallback);
  const scene = useModule(
    !playing &&
      !landing &&
      !strings &&
      !n.fallback &&
      !comparing &&
      !pedalDiagram &&
      !section,
    loadScene,
  );
  const registers = useModule(!landing && strings, loadRegisters);
  // A cold import may outlast the frame scheduled by the gallery or picker.
  // Never steal focus if the visitor moved on while waiting.
  useEffect(() => {
    if (
      strings &&
      !landing &&
      registers &&
      document.activeElement === document.body
    )
      document
        .querySelector<HTMLButtonElement>(".heading .opener")
        ?.focus({ preventScroll: true });
  }, [strings, landing, registers]);
  const first = useRef(n.mode !== "comprendre");
  useEffect(() => {
    if (playing || landing || strings || comparing || pedalDiagram)
      setLoaded(false);
    if (n.mode !== "comprendre" && !playing) setIntro(false);
    if (n.mode === "comprendre" && !landing) first.current = false;
  }, [playing, landing, n.mode, strings, comparing, pedalDiagram]);
  const enter = useCallback(() => {
    if (
      (v.nav.mode === "observer" || v.nav.mode === "jouer") &&
      first.current &&
      !direct
    ) {
      if (welcome) setIntro(true);
      else if (!v.clock.p) {
        resume(v);
        return;
      }
    }
    v.toggle("comprendre");
  }, [v]);
  // A direct link to the paper does not need a WebGL context. On a
  // round trip the existing Stage stays mounted and keeps its clock.
  useVisit(v, n, landing, n.fallback || (section && !scene));
  useKeys(v, playing || panel !== null || landing, enter, open);
  useEffect(() => {
    let active = 0;
    v.onMessage = (text) => {
      clearTimeout(active);
      setToast(text);
      active = window.setTimeout(() => setToast(""), 3700);
    };
    return () => {
      clearTimeout(active);
      v.onMessage = () => {};
      v.clock.stop();
    };
  }, [v]);
  const obs = n.mode !== "comprendre";
  const repeat = n.repeating && !obs && !landing;
  const paper = useModule(comparing, loadPaper);
  const sheet = !repeat && (n.fallback || (!obs && n.reading === "coupe"));
  useEffect(() => {
    if (repeat) {
      document
        .querySelector<HTMLButtonElement>(".heading .opener")
        ?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [repeat]);
  useEffect(() => {
    if (playing) {
      quietRoom();
      window.dispatchEvent(new Event("piano:quiet"));
    }
  }, [playing]);
  useLayoutEffect(() => {
    const exit = leavingPlay.current && !playing;
    leavingPlay.current = playing;
    if (exit) document.documentElement.removeAttribute("data-calm");
    if (!exit || v.clock.reduced || v.capture) return;
    document
      .querySelector(".lab > main")
      ?.animate([{ opacity: 0.4 }, { opacity: 1 }], {
        duration: 180,
        easing: "ease-out",
      });
  }, [playing, v]);
  const scrub = useScrub(v);
  const empty = obs && !n.isolated && n.masks.every((m) => m === 2);
  return (
    <div
      className="lab"
      data-large-text={largeText}
      data-repeat={repeat}
      data-registers={strings}
      data-welcome={landing}
      data-motion={n.setup !== "still" && !v.capture}
      data-mode={n.mode}
      data-sustain={!obs && n.sustain && !pedalDiagram}
      data-soft={soft}
      data-sostenuto={centre}
      data-study={study}
      data-after={!obs && !!n.after}
      data-case={n.mode !== "comprendre" && !n.isolated && !n.macro}
      data-plan={n.reading}
      data-big={!playing && n.full}
      data-capture={v.capture}
      data-calibrated={!!v.path}
      data-ready={
        playing
          ? playReady === true
          : !landing &&
            (section
              ? !!path
              : pedalDiagram
                ? !!pedalModule
                : comparing
                  ? !!paper
                  : strings || loaded || n.fallback)
      }
    >
      <span className="text-measure" aria-hidden="true" ref={measure}>
        MMMMMMMMMM
      </span>
      {!landing && (
        <button
          className="skip"
          type="button"
          onClick={() =>
            document.querySelector<HTMLElement>("[data-workspace]")?.focus()
          }
        >
          Aller à la zone de travail
        </button>
      )}
      <Header
        {...desk}
        enter={enter}
        landing={landing}
        playTools={<PlayTools frame={playFrame} ready={playReady === true} />}
      />
      {!playing && n.full && (
        <div className="shrink">
          <button type="button" onClick={() => v.patch({ full: false })}>
            <ArrowLeft />
            Retour
          </button>
          <QuickPlay v={v} />
          {!landing && <Rendering v={v} n={n} />}
        </div>
      )}
      <div className="visually-hidden" role="status" aria-atomic="true">
        {playing
          ? "Jouer"
          : n.mode === "observer"
            ? "Observer"
            : n.mode === "anatomie"
              ? "Anatomie"
              : landing
                ? "Choisir un parcours"
                : currentCourse(v).name}
      </div>
      {playing ? (
        <main
          className="play-space"
          data-workspace=""
          tabIndex={-1}
          aria-label="Jouer"
        >
          {playReady === null && (
            <p className="loading" role="status">
              Préparation du clavier…
            </p>
          )}
          {playReady === false ? (
            <Reload />
          ) : (
            <iframe
              ref={playFrame}
              title="Piano à queue · 88 touches"
              src={n.setup === "still" ? "./jouer.html?fixe" : "./jouer.html"}
              allowFullScreen
              onLoad={(event) =>
                setPlayReady(
                  !!event.currentTarget.contentDocument?.querySelector(
                    "#board button",
                  ),
                )
              }
            />
          )}
        </main>
      ) : landing ? (
        <Welcome
          v={v}
          start={() => {
            setIntro(false);
            focusLesson();
          }}
        />
      ) : pedalDiagram ? (
        <main
          data-workspace=""
          tabIndex={-1}
          aria-label={soft ? "Pédale douce" : "Pédale sostenuto"}
          className={soft ? "soft-lesson" : "sos-lesson"}
        >
          <Title {...desk} />
          {pedalModule ? (
            <pedalModule.default {...desk} />
          ) : pedalModule === false ? (
            <Reload />
          ) : (
            <p role="status">Préparation de la coupe…</p>
          )}
        </main>
      ) : strings ? (
        <main
          data-workspace=""
          tabIndex={-1}
          aria-label="Du grave à l’aigu"
          className="register-page"
        >
          {registers ? (
            <registers.default
              key={String(n.fallback)}
              {...desk}
              picker={<Picker {...desk} />}
            />
          ) : registers === false ? (
            <Reload />
          ) : (
            <p role="status">Préparation des cordes…</p>
          )}
        </main>
      ) : (
        <main
          data-workspace=""
          tabIndex={-1}
          aria-label={
            obs
              ? n.mode === "anatomie"
                ? "Anatomie"
                : "Observer"
              : "Comprendre"
          }
        >
          {!obs && <Title {...desk} />}
          <section aria-label="Scène" className="workspace">
            <div
              key={comparing ? "comparison" : "stage"}
              ref={stageRef}
              className="stage"
              data-large-text={largeText}
              data-paper={sheet}
              data-table={!obs && n.after === "table"}
              data-radiation={section}
              data-still={n.setup === "still"}
              data-loupe={n.loupe}
            >
              {!comparing && !n.fallback && scene && (
                <Boundary fail={fail}>
                  <scene.default
                    v={v}
                    n={n}
                    largeText={largeText}
                    repeat={repeat}
                    ready={ready}
                    fail={fail}
                  />
                </Boundary>
              )}
              {section ? (
                path ? (
                  <path.Radiation v={v} n={n} />
                ) : (
                  <div className="loading" role="status">
                    {path === false ? <Reload /> : "Préparation de la coupe…"}
                  </div>
                )
              ) : scene === false && !n.fallback && !comparing ? (
                <div className="loading">
                  <Reload />
                </div>
              ) : repeat ? (
                comparing ? (
                  paper ? (
                    <paper.RepeatPaper v={v} />
                  ) : paper === false ? (
                    <Reload />
                  ) : (
                    <p role="status">Préparation de la planche…</p>
                  )
                ) : null
              ) : n.fallback && obs ? (
                <div
                  className="still"
                  role="img"
                  aria-label="Piano à queue D, vue fixe"
                  style={picture(n.setting === "ferme" ? "closed" : "open")}
                />
              ) : sheet ? (
                <div className="large-paper" {...scrub}>
                  {n.after === "chevalet" ? <Support /> : <Paper v={v} />}
                </div>
              ) : (
                <>
                  {!loaded && (
                    <div className="loading" role="status">
                      Préparation du piano…
                    </div>
                  )}
                  {n.loupe && (
                    <canvas
                      className="lens"
                      width={440}
                      height={440}
                      ref={(c) => {
                        v.api.lens = c;
                      }}
                      aria-label="Loupe de la vue active"
                    />
                  )}
                  {empty && (
                    <button
                      type="button"
                      className="empty"
                      onClick={() => v.patch({ masks: clearMasks() })}
                    >
                      Réafficher toutes les pièces
                    </button>
                  )}
                </>
              )}
            </div>
            {!repeat && (
              <>
                <CameraBar {...desk} />
                <Guide {...desk} />
              </>
            )}
          </section>
          {!repeat && (
            <>
              {n.mode !== "observer" && <Notice {...desk} />}
              {!study && <Player {...desk} />}
              {!study && <Rail {...desk} />}
            </>
          )}
        </main>
      )}
      {!playing && (
        <footer>
          {landing ? <span>Comprendre</span> : <Picker {...desk} footer />}
          <span className="build-label">Préprod · V{release.version}</span>
          {!landing && (
            <button
              className="shortcut-link"
              type="button"
              onClick={() => open("raccourcis")}
              aria-haspopup="dialog"
              aria-label="Raccourcis clavier"
              title="Raccourcis clavier"
            >
              <Keyboard aria-hidden="true" />
              Raccourcis{n.shortcuts && <kbd>?</kbd>}
            </button>
          )}
          <button
            type="button"
            onClick={() => open("sources")}
            aria-haspopup="dialog"
          >
            <Info />
            Sources
          </button>
        </footer>
      )}
      <Sheet
        landing={landing}
        courseSources={
          section ? (
            path ? (
              <path.RadiationSources />
            ) : path === false ? (
              <Reload />
            ) : (
              <p role="status">Préparation des sources…</p>
            )
          ) : pedalDiagram ? (
            pedalModule ? (
              <pedalModule.Sources />
            ) : pedalModule === false ? (
              <Reload />
            ) : (
              <p role="status">Préparation des sources…</p>
            )
          ) : registers ? (
            <registers.Sources />
          ) : registers === false ? (
            <Reload />
          ) : (
            <p role="status">Préparation des sources…</p>
          )
        }
        {...desk}
        panel={panel}
        close={() => setPanel(null)}
      />
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<Study />);
