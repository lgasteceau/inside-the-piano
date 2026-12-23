import { Canvas } from "@react-three/fiber";
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  ScanLine,
  Tags,
  X,
} from "lucide-react";
import {
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import type { Part } from "./assembly";
import { Diagram, Help, Inspector, Player } from "./controls";
import { phases, type Step } from "./motion";
import { Playback } from "./playback";
import { type Access, type Command, Scene } from "./Scene";
import { focus, full, nameOf, tags, type View, views } from "./views";
import "./style.css";

const query = new URLSearchParams(location.search);
const capture = query.has("capture");
const mode = query.get("v") === "D";
const turn = Number(query.get("tour"));
const initial = query.get("vue") as View;
const first = Object.hasOwn(views, initial) ? initial : "action";
const point = query.get("phase") as Step;
const initialPhase = Object.hasOwn(phases, point)
  ? phases[point]
  : Number(point ?? 0);
const standard = ["action", "ghost", "ensemble", "clavier", "cordes"] as const;
const special = (Object.keys(views) as View[]).filter(
  (v) => !(standard as readonly string[]).includes(v),
);
interface InspectorApi extends Access {
  clock: Playback;
  change: (v: View) => void;
  model: (d: boolean) => void;
  mark: (yes: boolean) => void;
  selected: (s: Part | null) => void;
}
declare global {
  interface Window {
    keyStudy?: InspectorApi;
  }
}
class Boundary extends Component<{ children: ReactNode; onFail: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
function App() {
  const [view, setView] = useState<View>(first);
  const [witness, setWitness] = useState(mode);
  const [marks, setMarks] = useState(!capture && query.get("reperes") !== "0");
  const [selected, select] = useState<Part | null>(null);
  const [fallback, setFallback] = useState(
    query.has("diagramme") || typeof WebGL2RenderingContext === "undefined",
  );
  const [clock] = useState(() => {
    const c = new Playback();
    c.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (query.get("vitesse") === "reel") c.rate = "real";
    if (initialPhase) void c.seek(initialPhase);
    return c;
  });
  const sources = useRef<HTMLDialogElement>(null);
  const api = useMemo<InspectorApi>(
    () => ({
      tags: null,
      openingRotation:
        Number.isFinite(turn) && Math.abs(turn) <= Math.PI ? turn : 0,
      clock,
      pick: () => {},
      change: setView,
      model: setWitness,
      mark: setMarks,
      selected: select,
    }),
    [clock],
  );
  const rig = useCallback((c: Command) => api.move?.(c), [api]);
  const resetSelection = useCallback(() => select(null), []);
  const switchTo = useCallback(
    (v: View) => {
      setView(v);
      resetSelection();
      if (v === view) rig("reset");
    },
    [view, rig, resetSelection],
  );
  const model = useCallback(
    (d: boolean) => {
      if (witness === d) return;
      if (d && (clock.live || clock.sounding)) clock.pause();
      setWitness(d);
      resetSelection();
    },
    [clock, witness, resetSelection],
  );
  api.model = model;
  api.pick = (part) => {
    if (part === "key") {
      void clock.play();
      return;
    }
    select(selected === part ? null : part);
  };
  const show = () => {
    clock.pause();
    sources.current?.showModal();
  };
  useEffect(() => {
    if (query.has("inspect")) window.keyStudy = api;
    return () => {
      clock.stop();
      delete window.keyStudy;
    };
  }, [clock, api]);
  useEffect(() => {
    const sync = () => {
      const url = new URL(location.href);
      url.searchParams.set("vue", view);
      url.searchParams.set("v", witness ? "D" : "K");
      url.searchParams.set("vitesse", clock.rate === "slow" ? "lent" : "reel");
      if (!capture) url.searchParams.set("reperes", marks ? "1" : "0");
      if (clock.p === 0) url.searchParams.delete("phase");
      else
        url.searchParams.set(
          "phase",
          String(Math.round(clock.p * 10000) / 10000),
        );
      history.replaceState(null, "", url);
    };
    sync();
    return clock.subscribe(() => {
      if (!clock.live) sync();
    });
  }, [view, witness, clock, marks]);
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        sources.current?.open ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.target instanceof HTMLInputElement && e.key.startsWith("Arrow"))
        return;
      if (e.code === "Space" && !witness) {
        if (
          e.target instanceof HTMLButtonElement &&
          e.target.matches(":focus-visible")
        )
          return;
        e.preventDefault();
        if (!e.repeat) void clock.play(true);
        return;
      }
      if (e.code === "KeyK" && !witness) {
        e.preventDefault();
        if (!e.repeat) void clock.play(true);
        return;
      }
      if (e.key === "Escape") {
        clock.reset();
        resetSelection();
        return;
      }
      if (e.key.toLowerCase() === "t") {
        switchTo("top");
        return;
      }
      if (e.key.toLowerCase() === "v") {
        if (!e.repeat) model(!witness);
        return;
      }
      if (e.key.toLowerCase() === "l") {
        if (!e.repeat) setMarks((m) => !m);
        return;
      }
      if (!witness && ["PageUp", "PageDown"].includes(e.key)) {
        e.preventDefault();
        void clock.stepTo(clock.step + (e.key === "PageUp" ? -1 : 1));
        return;
      }
      const keys: Record<string, Command> = {
        KeyR: "reset",
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
        KeyW: "pan-up",
        KeyA: "pan-left",
        KeyS: "pan-down",
        KeyD: "pan-right",
        "+": "in",
        "=": "in",
        "-": "out",
      };
      const cmd = keys[e.key] ?? keys[e.code];
      if (cmd) {
        e.preventDefault();
        rig(cmd);
      }
    }
    function up(e: KeyboardEvent) {
      if (["Space", "KeyK"].includes(e.code)) clock.release();
    }
    const stop = () => clock.stop();
    function hidden() {
      if (document.hidden) stop();
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [clock, witness, model, switchTo, resetSelection, rig]);
  const markers = marks && !witness && !fallback;
  return (
    <div
      className={capture ? "page capture" : "page"}
      data-view={view}
      data-model={witness ? "D" : "K"}
    >
      {!capture && (
        <header>
          <div className="brand">
            <svg width="37" height="35" viewBox="0 0 37 35" aria-hidden="true">
              <path
                d="M1 30V12Q22 -7 33 8Q28 13 28 20V30Z"
                fill="currentColor"
              />
              <path
                d="M5 22v8m5-12v12m5-15v15m5-11v11m5-8v8"
                stroke="#f8f6f1"
                strokeWidth="2.6"
              />
            </svg>
            <span>Inside the Piano</span>
          </div>
          <i className="division" />
          <span className="edition">Étude mécanique</span>
          <fieldset className="switch" aria-label="Instrument">
            <button
              type="button"
              aria-pressed={!witness}
              onClick={() => model(false)}
            >
              Do4 actif
            </button>
            <button
              type="button"
              aria-pressed={witness}
              onClick={() => model(true)}
            >
              Témoin D
            </button>
          </fieldset>
          {import.meta.env.VITE_REVIEW === "1" && (
            <a
              className="review"
              target="_blank"
              rel="noreferrer"
              href="/review/index.html"
            >
              Planche
            </a>
          )}
          <button
            type="button"
            className="sources"
            onClick={show}
            title="Sources et protocole"
            aria-label="Sources et protocole"
          >
            <BookOpen size={17} />
            <span>Sources</span>
          </button>
        </header>
      )}
      <main>
        <section
          aria-label={fallback ? "Profil animé" : "Vue en trois dimensions"}
          className="viewer"
        >
          {!capture && !fallback && (
            <nav aria-label="Cadrage">
              {standard.map((v) => (
                <button
                  type="button"
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => switchTo(v)}
                >
                  {views[v].name}
                </button>
              ))}
              <label data-picked={special.includes(view)}>
                <span className="short-plans" aria-hidden="true">
                  Plans
                </span>
                <select
                  value={special.includes(view) ? view : ""}
                  onChange={(e) => switchTo(e.target.value as View)}
                  title={
                    special.includes(view) ? views[view].name : "Gros plans"
                  }
                  aria-label="Angles et gros plans"
                >
                  <option value="" disabled>
                    Gros plans
                  </option>
                  {special.map((v) => (
                    <option key={v} value={v}>
                      {views[v].name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </label>
            </nav>
          )}
          <div className="stage" data-context={full(view)}>
            {fallback ? (
              <Diagram clock={clock} witness={witness} />
            ) : (
              <Boundary onFail={() => setFallback(true)}>
                <Canvas
                  orthographic
                  shadows="percentage"
                  frameloop="demand"
                  dpr={[1, 1.5]}
                  style={{ touchAction: "none" }}
                  camera={{ near: 0.012, far: 20, position: [3, 3, 4] }}
                  gl={{
                    alpha: true,
                    antialias: true,
                    powerPreference: "low-power",
                  }}
                  fallback="Vue en trois dimensions indisponible."
                  onCreated={({ gl }) =>
                    gl.domElement.addEventListener(
                      "webglcontextlost",
                      () => setFallback(true),
                      { once: true },
                    )
                  }
                  aria-label="Piano à queue en 3D"
                >
                  <Scene
                    view={view}
                    witness={witness}
                    clock={clock}
                    api={api}
                    labels={markers}
                    focus={selected}
                  />
                </Canvas>
              </Boundary>
            )}
            <div
              className="pins"
              ref={(el) => {
                api.tags = el;
              }}
            >
              {markers &&
                tags[view]?.map(([part, label]) => (
                  <button
                    type="button"
                    aria-label={`Situer ${label}`}
                    aria-pressed={selected === part}
                    key={part}
                    data-part={part}
                    onClick={() => select(part === selected ? null : part)}
                  >
                    <i />
                    <span>{label}</span>
                  </button>
                ))}
            </div>
            {!capture && !fallback && (
              <>
                <div className="tools">
                  <button
                    type="button"
                    aria-label="Tourner à gauche"
                    title="Tourner à gauche"
                    onClick={() => rig("left")}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    type="button"
                    aria-label="Tourner à droite"
                    title="Tourner à droite"
                    onClick={() => rig("right")}
                  >
                    <ChevronRight />
                  </button>
                  <i />
                  <button
                    type="button"
                    aria-label="Dézoomer"
                    title="Dézoomer"
                    onClick={() => rig("out")}
                  >
                    <Minus />
                  </button>
                  <button
                    type="button"
                    aria-label="Zoomer"
                    title="Zoomer"
                    onClick={() => rig("in")}
                  >
                    <Plus />
                  </button>
                  <button
                    type="button"
                    aria-label="Rétablir la vue"
                    title="Rétablir la vue · R"
                    onClick={() => rig("reset")}
                  >
                    <RotateCcw />
                  </button>
                  <i />
                  <button
                    type="button"
                    aria-pressed={view === "profile"}
                    aria-label="Profil"
                    title="Profil"
                    onClick={() =>
                      switchTo(view === "profile" ? "action" : "profile")
                    }
                  >
                    <ScanLine />
                  </button>
                  <button
                    type="button"
                    aria-label="Repères"
                    aria-pressed={marks}
                    title="Repères · L"
                    disabled={witness}
                    onClick={() => setMarks((m) => !m)}
                  >
                    <Tags />
                  </button>
                </div>
                {selected && (
                  <div className="selection">
                    <button
                      type="button"
                      onClick={() => {
                        setView(focus[selected]);
                        rig("reset");
                      }}
                    >
                      {nameOf[selected]} <span>Agrandir</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Désélectionner"
                      onClick={resetSelection}
                    >
                      <X size={15} />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
        {!capture && (
          <Inspector
            fallback={fallback}
            clock={clock}
            witness={witness}
            change={switchTo}
            compare={() => model(false)}
            view={view}
          />
        )}
      </main>
      {!capture && (
        <Player clock={clock} witness={witness} activate={() => model(false)} />
      )}
      <Help ref={sources} />
    </div>
  );
}
const container = document.getElementById("root");
if (!container) throw Error("Missing root");
createRoot(container).render(<App />);
