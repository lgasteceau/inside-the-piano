import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeftRight,
  AudioWaveform,
  BookOpen,
  Layers,
  MoveHorizontal,
  Pin,
  Piano,
  PinOff,
  RotateCcw,
  ScanSearch,
  VolumeX,
  Pause,
  Play,
} from "lucide-react";
import { MapView, StringView } from "./panels";
import { cycles, type Note, fmt, hz, ideal, notes, pair } from "./scale";
import { studio } from "./scene";
import "../../docs/piano-v2/base.css";
import "./style.css";

const modes = ["longueurs", "macro", "experience", "piano"];
const params = new URLSearchParams(location.search);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
function Keyboard({
  active,
  select,
}: {
  active: Note;
  select: (n: Note) => void;
}) {
  const whites = Array.from({ length: 88 }, (_, i) => i + 21).filter(
    (m) => ![1, 3, 6, 8, 10].includes(m % 12),
  );
  return (
    <fieldset className="keyboard" aria-label="Situer sur les 88 touches">
      {whites.map((m) => (
        <span
          key={m}
          className={[0, 2, 5, 7, 9].includes(m % 12) && m < 108 ? "black" : ""}
        />
      ))}
      {notes.map((n) => (
        <button
          type="button"
          key={n.id}
          style={{ left: ((whites.indexOf(n.midi) + 0.5) * 100) / 52 + "%" }}
          aria-pressed={active === n}
          onClick={() => select(n)}
        >
          {n.name}
        </button>
      ))}
    </fieldset>
  );
}
function Board({
  close,
  active,
  select,
}: {
  close: boolean;
  active: Note;
  select: (n: Note) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    context = useRef<ReturnType<typeof studio> | null>(null);
  const [stopped, freeze] = useState(false);
  const [failed, fail] = useState(false),
    [angle, turn] = useState(14),
    [running, run] = useState(false),
    [reduced, reduce] = useState(motion.matches);
  const [zoom, magnify] = useState(false),
    redraw = useRef(() => {});
  const focus = zoom && close && !failed ? notes.indexOf(active) : -1;
  const slider = useRef<HTMLInputElement>(null),
    clock = useRef<HTMLSpanElement>(null);
  const seconds = useRef(0);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const loss = (e: Event) => {
      e.preventDefault();
      fail(true);
      run(false);
    };
    const restore = () => fail(false);
    const stop = () => {
      run(false);
      freeze(seconds.current > 0);
    };
    const pref = () => {
      stop();
      reduce(motion.matches);
    };
    try {
      context.current = studio(el);
    } catch {
      fail(true);
    }
    el.addEventListener("webglcontextlost", loss);
    el.addEventListener("webglcontextrestored", restore);
    motion.addEventListener("change", pref);
    document.addEventListener("visibilitychange", stop);
    window.addEventListener("blur", stop);
    return () => {
      context.current?.dispose();
      el.removeEventListener("webglcontextlost", loss);
      el.removeEventListener("webglcontextrestored", restore);
      motion.removeEventListener("change", pref);
      document.removeEventListener("visibilitychange", stop);
      window.removeEventListener("blur", stop);
    };
  }, []);
  useEffect(() => {
    if (!close) magnify(false);
    if (close) {
      seconds.current = 0;
      freeze(false);
      run(false);
    }
  }, [close]);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let frame = 0;
    const start = performance.now() - seconds.current * 1000;
    const draw = () => {
      if (failed) return;
      const info = context.current?.draw(close, angle, seconds.current, focus);
      if (slider.current) {
        slider.current.value = String(seconds.current);
        slider.current.style.setProperty(
          "--value",
          seconds.current * 12.5 + "%",
        );
      }
      if (clock.current)
        clock.current.textContent =
          seconds.current.toFixed(2).replace(".", ",") + " s";
      if (!close)
        el.closest(".plate")
          ?.querySelectorAll(".cycles")
          .forEach((e, i) => {
            const t = cycles(hz(notes[i].midi), seconds.current);
            e.textContent =
              t.toFixed(2).replace(".", ",") + " cycle" + (t >= 2 ? "s" : "");
          });
      if (info) {
        if (close)
          el.closest<HTMLElement>(".plate")?.style.setProperty(
            "--mm",
            info.unit + "px",
          );
        if (params.has("inspect"))
          el.dataset.metrics = JSON.stringify({
            ...info,
            time: seconds.current,
          });
      }
    };
    function tick(now: number) {
      seconds.current = Math.min(8, Math.max(0, (now - start) / 1000));
      draw();
      if (seconds.current < 8) frame = requestAnimationFrame(tick);
      else {
        seconds.current = 0;
        freeze(false);
        run(false);
      }
    }
    // Every observer emits an initial notification. Only a genuine size
    // change should add a render to an angle update.
    let width = el.clientWidth,
      height = el.clientHeight;
    const resize = new ResizeObserver(() => {
      if (width === el.clientWidth && height === el.clientHeight) return;
      width = el.clientWidth;
      height = el.clientHeight;
      draw();
    });
    resize.observe(el);
    redraw.current = draw;
    draw();
    if (running && !stopped && !close && !failed && !reduced)
      frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [running, close, angle, failed, reduced, stopped, focus]);
  function reset() {
    seconds.current = 0;
    freeze(false);
    run(false);
    turn(14);
    magnify(false);
  }
  return (
    <>
      <div className="tools">
        {failed ? (
          <span>3D indisponible · données conservées</span>
        ) : close ? (
          <>
            <label>
              Angle{" "}
              <input
                style={{
                  background:
                    "linear-gradient(90deg, var(--accent) " +
                    (angle / 90) * 100 +
                    "%,var(--track) 0) center / 100% 3px no-repeat",
                }}
                aria-label="Angle de la macro"
                type="range"
                min="0"
                max="90"
                value={angle}
                onChange={(e) => turn(+e.target.value)}
              />
              <output>{angle}°</output>
            </label>
            <button type="button" onClick={() => turn(angle === 90 ? 0 : 90)}>
              {angle === 90 ? "De face" : "En bout"}
            </button>
            <button
              type="button"
              aria-pressed={zoom}
              onClick={() => magnify(!zoom)}
            >
              Loupe
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="accent"
              onClick={() => {
                if (reduced) {
                  seconds.current = stopped ? 0 : 0.65;
                  freeze(!stopped);
                } else {
                  if (seconds.current >= 8) seconds.current = 0;
                  freeze(running);
                  run(!running);
                }
              }}
            >
              {running ? <Pause /> : <Play />}
              {reduced
                ? stopped
                  ? "Au repos"
                  : "Vibration figée"
                : running
                  ? "Pause"
                  : stopped
                    ? "Reprendre"
                    : "Faire vibrer"}
            </button>
            <label className="time">
              <input
                aria-label="Temps à l’écran en secondes"
                type="range"
                min="0"
                max="8"
                step=".01"
                ref={slider}
                defaultValue="0"
                onChange={(e) => {
                  seconds.current = +e.target.value;
                  run(false);
                  freeze(seconds.current > 0);
                  redraw.current();
                }}
              />
              <span ref={clock} />
            </label>
          </>
        )}
        {!failed && (
          <button
            type="button"
            onClick={reset}
            title="Réinitialiser la vue"
            aria-label="Réinitialiser la vue"
          >
            <RotateCcw />
          </button>
        )}
      </div>
      <div className={focus >= 0 ? "plate zoom" : "plate"}>
        <div className="axis">
          {close ? (
            <>
              <i />1 mm
            </>
          ) : (
            Array.from({ length: 14 }, (_, i) => i * 100).map((mm) => (
              <span key={mm} style={{ left: mm / 13 + "%" }}>
                {mm % 200 === 0 ? mm : ""}
              </span>
            ))
          )}
        </div>
        {notes.map((n, i) => (
          <button
            type="button"
            key={n.id}
            hidden={focus >= 0 && focus !== i}
            className="row"
            aria-pressed={n === active}
            onClick={() => select(n)}
          >
            <span className="label">
              <strong>{n.name}</strong>
              <small>{fmt(hz(n.midi), 2)} Hz</small>
            </span>
            <span className="value">
              {close ? n.kind : fmt(n.length) + " mm"}
              <small>
                {!close && (running || stopped) ? (
                  <span className="cycles" />
                ) : (
                  n.count + " corde" + (n.count > 1 ? "s" : "")
                )}
              </small>
            </span>
            {failed && (
              <span className="flat">
                <span className="bars" style={{ width: n.length / 13 + "%" }}>
                  {["gauche", "centre", "droite"]
                    .slice(0, n.count)
                    .map((side) => (
                      <i key={side} className={i === 2 ? "plain" : ""} />
                    ))}
                </span>
              </span>
            )}
          </button>
        ))}
        <div className="drawing">
          <canvas
            ref={canvas}
            hidden={failed}
            role="img"
            aria-label={
              close
                ? "Gros plan du filage et des âmes en acier, à grossissement commun"
                : "Cordes alignées à gauche, de la plus longue à la plus courte"
            }
          />
        </div>
      </div>
      <div className="caption">
        {failed
          ? "Schéma de longueur · rechargez pour réessayer la 3D."
          : close
            ? focus >= 0
              ? "Loupe · changez de note au clavier. Grossissement adapté, raccords illustratifs."
              : "Même grossissement · extrémités dégagées pour voir l’acier. Couches de La0 et espacements illustratifs."
            : "Même échelle en mm · épaisseurs élargies. Points rouges au milieu des groupes. Vibration illustrative amplifiée, ralentie 220 fois pour les trois notes."}
        {reduced && !failed && !close && " Instant figé sur demande."}
      </div>
    </>
  );
}
function Ideal() {
  const [mass, set] = useState(5);
  const x = (m: number) => 50 + (m - 5) * 24,
    y = (f: number) => 210 - f * 0.19;
  return (
    <section className="ideal">
      <div>
        <h2>Et si la corde était plus lourde ?</h2>
        <p>
          Gardez la longueur de La5 (208,3 mm) et sa tension (672 N). Changez
          seulement la masse d’un mètre de corde.
        </p>
        <div className="choices">
          {[5, 10, 20].map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={m === mass}
              onClick={() => set(m)}
            >
              {m} g/m
            </button>
          ))}
        </div>
        <output aria-live="polite">{fmt(ideal(mass), 1)} Hz</output>
        <StringView mass={mass} />{" "}
        <p>Multiplier la masse par quatre divise la fréquence par deux.</p>
      </div>
      <svg
        viewBox="0 0 450 255"
        role="img"
        aria-label="Fréquences calculées à 5, 10 et 20 grammes par mètre, environ 880, 622 et 440 hertz."
      >
        {[0, 250, 500, 750, 1000].map((f) => (
          <g key={f}>
            <path d={"M50 " + y(f) + "h360"} stroke="#cdbfa9" />
            <text x="42" y={y(f) + 4} textAnchor="end">
              {f}
            </text>
          </g>
        ))}
        <text x="54" y="13">
          Hz
        </text>
        <polyline
          stroke="#963629"
          strokeWidth="3"
          fill="none"
          points={Array.from(
            { length: 151 },
            (_, i) => x(5 + i / 10) + "," + y(ideal(5 + i / 10)),
          ).join(" ")}
        />
        {[5, 10, 15, 20].map((m) => (
          <text key={m} x={x(m)} y="229" textAnchor="middle">
            {m}
          </text>
        ))}
        <text x="230" y="249" textAnchor="middle">
          Masse linéique (g/m)
        </text>
        <path
          d={"M" + x(mass) + " 210V" + y(ideal(mass))}
          stroke="#8e3328"
          strokeDasharray="4 3"
        />
        <circle
          cx={x(mass)}
          cy={y(ideal(mass))}
          r="7"
          stroke="white"
          strokeWidth="2"
          fill="#932f26"
        />
      </svg>
      <p className="caption">
        Amplitude illustrative · corde idéale · f = √(T/μ) / (2L), avec μ en
        kg/m et L en m. Ni mesure sonore ni réglage du piano.
      </p>
    </section>
  );
}
function App() {
  const [view, change] = useState(
    Math.max(0, modes.indexOf(params.get("vue") ?? "")),
  );
  const [active, select] = useState<Note>(
    notes.find((n) => n.id === params.get("note")) ?? notes[0],
  );
  const [pin, fix] = useState<Note | null>(null),
    [flip, swap] = useState(false);
  const items = pair(pin, active, flip);
  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set("vue", modes[view]);
    url.searchParams.set("note", active.id);
    history.replaceState(null, "", url);
  }, [view, active]);
  return (
    <main>
      <header>
        <b>
          <Layers /> Inside the Piano
        </b>
        <span>
          <VolumeX /> Étude silencieuse
        </span>
        <a href="#sources">
          <BookOpen /> Sources
        </a>
      </header>
      <section className="title">
        <div>
          <small>
            {view === 3
              ? "Modèle D · Repérage"
              : "Estonia-Minion · Piano à queue"}
          </small>
          <h1>Du grave à l’aigu</h1>
        </div>
        {view !== 2 && <Keyboard active={active} select={select} />}
      </section>
      <div className="lab">
        <nav aria-label="Vue des cordes">
          {["Longueurs", "Macro", "Corde idéale", "Piano"].map((label, i) => {
            const Icon = [MoveHorizontal, ScanSearch, AudioWaveform, Piano][i];
            return (
              <button
                type="button"
                className="mode"
                key={label}
                aria-pressed={i === view}
                onClick={() => change(i)}
              >
                <Icon />
                {label}
              </button>
            );
          })}
        </nav>
        {view === 3 ? (
          <MapView active={active} select={select} compare={() => change(0)} />
        ) : view === 2 ? (
          <Ideal />
        ) : (
          <Board close={view === 1} active={active} select={select} />
        )}
      </div>
      {view < 2 && (
        <section className="readout">
          <div className="insight">
            <h2>
              {active.name} · {active.kind}
            </h2>
            <p>{active.why}</p>
            <button
              type="button"
              onClick={() => {
                fix(pin ? null : active);
                swap(false);
              }}
            >
              {pin ? <PinOff /> : <Pin />}
              {pin ? "Libérer " + pin.name : "Épingler " + active.name}
            </button>
            {pin && pin === active && <small>Choisissez une autre note</small>}
            {items.length > 1 && (
              <button type="button" onClick={() => swap(!flip)}>
                <ArrowLeftRight />
                Permuter
              </button>
            )}
          </div>
          <table aria-live="polite">
            <thead>
              <tr>
                <th>Par corde</th>
                {items.map((n) => (
                  <th key={n.id}>{n.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                "Longueur vibrante",
                "Diamètre de l’âme",
                "Masse linéique",
                "Tension",
              ].map((title, i) => (
                <tr key={title}>
                  <td>{title}</td>
                  {items.map((n) => (
                    <td key={n.id}>
                      {
                        [
                          fmt(n.length) + " mm",
                          fmt(n.core, 3) + " mm",
                          fmt(n.mass) + " g/m",
                          fmt(n.tension, 0) + " N",
                        ][i]
                      }
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <footer id="sources">
        <strong>Plan de cordage · Estonia-Minion</strong>
        <p className="source-text">
          Dimensions publiées dans{" "}
          <a href="https://homes.ioc.ee/stulov/appl08.pdf#page=5">
            Stulov, 2008, tableau 1, p. 981
          </a>
          . Cette étude est indépendante du modèle D. Fréquences théoriques en
          tempérament égal, La4 à 440 Hz. Accord réel et étouffoirs non
          documentés ici.
        </p>
        <p className="source-text">
          La0 · somme des diamètres des deux fils de cuivre de 3,70 mm,
          répartition illustrative. Do3 · fil de 0,20 mm. La5 · acier nu. Les
          segments de la macro sont raccourcis pour exposer les couches.
        </p>
        <p className="source-text">
          Références visuelles du cuivre et des raccords ·{" "}
          <a href="https://piano-strings.com/gallery">Piano Strings</a> et{" "}
          <a href="https://jemapianos.com.au/articles/piano-strings/">
            Jema Pianos
          </a>
          . Détails de surface illustratifs.
        </p>
      </footer>
    </main>
  );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
