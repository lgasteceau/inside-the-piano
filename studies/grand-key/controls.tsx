import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleAlert,
  CornerDownLeft,
  Eye,
  Hand,
  LoaderCircle,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { type Ref, useEffect, useRef, useSyncExternalStore } from "react";
import {
  balance,
  capstan,
  centre,
  damperFoot,
  keyTail,
  note,
  phases,
  sample,
  steps,
  turn,
  underlever,
  wippen,
  type ZY,
} from "./motion";
import type { Playback } from "./playback";
import { full, type View, views } from "./views";

const knots = steps.map(([k]) => phases[k]);
const number = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const mm = (v: number) => number.format(Math.max(v, 0));
const pad = (n: number) => String(n).padStart(2, "0");
const target: View[] = [
  "action",
  "balance",
  "escape",
  "strike",
  "check",
  "vibration",
  "escape",
  "mute",
  "action",
];
function usePlayback(c: Playback) {
  useSyncExternalStore(c.subscribe, c.snapshot);
  return c;
}

export function Inspector({
  clock,
  witness,
  change,
  compare,
  view,
  fallback,
}: {
  fallback: boolean;
  clock: Playback;
  witness: boolean;
  change: (v: View) => void;
  compare: () => void;
  view: View;
}) {
  const c = usePlayback(clock);
  const i =
    c.step === 0 && c.p > 0
      ? 1
      : c.step === 5 && c.p > phases.held
        ? 6
        : c.step;
  const pose = c.pose;
  const to = target[i];
  const back = view === to && to !== "action";
  if (witness)
    return (
      <aside>
        <div className="story">
          <div className="eyebrow">Référence · D</div>
          <h1>Témoin fixe</h1>
          <p>
            {full(view)
              ? "Le piano D complet, dans le cadrage actuel."
              : "Les seules pièces de D associées au Do4, extraites dans la même vue. La transmission est absente dans cette version."}
          </p>
          <button type="button" className="locate" onClick={compare}>
            Revenir au Do4 <ChevronRight />
          </button>
        </div>
        {!fallback && (
          <div className="witness">
            <p>Comparaison</p>
            <h2>Même caméra</h2>
            <p>
              Utilisez la touche V pour alterner entre D et le prototype en
              conservant la rotation et le zoom.
            </p>
            {(
              ["ensemble", "clavier", "cordes", "ghost", "action"] as const
            ).map((v) => (
              <button type="button" key={v} onClick={() => change(v)}>
                {views[v].name}
                <ArrowUpRight />
              </button>
            ))}
          </div>
        )}
      </aside>
    );
  return (
    <aside>
      <div className="story">
        <div className="eyebrow">
          Do4 <i /> <span>MIDI {note} · 261,63 Hz</span>
          <small>{fallback ? "Profil simplifié" : views[view].name}</small>
        </div>
        <div className="heading">
          <h1>{steps[i][1]}</h1>
          <span>{pad(i + 1)} / 09</span>
        </div>
        <p>{steps[i][2]}</p>
        {!fallback && (
          <button
            type="button"
            className="locate"
            onClick={() => change(back ? "action" : to)}
          >
            <Eye />
            {back
              ? "Revoir la mécanique"
              : to === "action"
                ? "Voir la mécanique"
                : `Voir · ${views[to].name}`}
            <ChevronRight />
          </button>
        )}
      </div>
      <dl aria-label="Distances en millimètres">
        <div title="Enfoncement de la touche à 218 mm du balancier">
          <dt>Touche</dt>
          <dd>{mm(pose.travel)}</dd>
        </div>
        <div title="Distance verticale entre la couronne et le dessous des cordes">
          <dt>Écart marteau</dt>
          <dd>{mm(pose.gap)}</dd>
        </div>
        <div title="Levée de l’étouffoir">
          <dt>Levée</dt>
          <dd>{mm(pose.lifter)}</dd>
        </div>
        <small>mm</small>
      </dl>
      <div className="chapters">
        <div className="eyebrow">Pas à pas</div>
        <ol aria-label="Pas à pas">
          {steps.map(([p, label], j) => (
            <li key={p}>
              <button
                type="button"
                aria-current={i === j ? "step" : undefined}
                aria-label={label}
                title={label}
                onClick={(e) => {
                  if (innerWidth <= 760 && innerHeight > 540)
                    e.currentTarget.closest("main")?.scrollTo(0, 0);
                  void c.stepTo(j);
                }}
              >
                <span>{pad(j + 1)}</span>
                <i />
                <b>{label}</b>
                {i === j ? <ChevronRight /> : j < i ? <Check /> : null}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="legend">
        Vibration amplifiée et ralentie
        <br /> Son échantillonné à hauteur réelle
      </div>
    </aside>
  );
}
function Hold({ clock: c }: { clock: Playback }) {
  const pressed = useRef(false);
  function start() {
    if (pressed.current) return;
    pressed.current = true;
    void c.play(true);
  }
  function end() {
    if (!pressed.current) return;
    pressed.current = false;
    c.release();
  }
  return (
    <button
      type="button"
      className="hold"
      aria-label="Maintenir le Do4"
      aria-keyshortcuts="K"
      title="Appuyez puis relâchez pour commander l’étouffoir · K"
      data-held={c.state === "holding"}
      onPointerDown={(e) => {
        if (e.isPrimary && e.button === 0) {
          e.currentTarget.setPointerCapture(e.pointerId);
          start();
        }
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onBlur={end}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ([" ", "Enter"].includes(e.key)) {
          e.preventDefault();
          e.stopPropagation();
          if (!e.repeat) start();
        }
      }}
      onKeyUp={(e) => {
        if ([" ", "Enter"].includes(e.key)) {
          e.preventDefault();
          e.stopPropagation();
          end();
        }
      }}
      onClick={(e) => {
        if (e.detail === 0 && !pressed.current) void c.play();
      }}
    >
      <Hand />
      <span>Maintenir</span>
      <small>Tenir</small>
      <kbd>K</kbd>
    </button>
  );
}
export function Player({
  clock,
  witness,
  activate,
}: {
  clock: Playback;
  witness: boolean;
  activate: () => void;
}) {
  const c = usePlayback(clock);
  const pos = c.step;
  const live = c.live;
  const label =
    c.state === "loading"
      ? "Chargement"
      : live
        ? "Pause"
        : c.state === "paused"
          ? "Reprendre"
          : "Jouer Do4";
  const toggle = c.muted ? "Activer le son" : "Couper le son";
  if (witness)
    return (
      <footer className="static">
        <span>D · Témoin fixe</span>
        <button type="button" className="play" onClick={activate}>
          <CornerDownLeft />
          Revenir au Do4
        </button>
      </footer>
    );
  return (
    <footer>
      <div className="buttons">
        <button
          type="button"
          className="play"
          onClick={() => c.toggle()}
          aria-label={label}
        >
          {c.state === "loading" ? (
            <LoaderCircle className="spin" />
          ) : live ? (
            <Pause fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
          <span>{label}</span>
        </button>
        <button
          type="button"
          title="Étape précédente · Page ↑"
          aria-label="Étape précédente"
          disabled={pos === 0 && c.p === 0}
          onClick={() => void c.stepTo(pos - Number(c.p === knots[pos]))}
        >
          <SkipBack />
        </button>
        <button
          type="button"
          title="Étape suivante · Page ↓"
          aria-label="Étape suivante"
          disabled={pos === steps.length - 1}
          onClick={() => void c.stepTo(pos + 1)}
        >
          <SkipForward />
        </button>
        <button
          type="button"
          title="Au repos · Échap"
          aria-label="Au repos"
          onClick={() => c.reset()}
        >
          <RotateCcw />
        </button>
      </div>
      <div className="scrubber">
        <div className="track">
          <div className="rule">
            <b style={{ width: `${c.p * 100}%` }} />
            {knots.map((p, j) => (
              <i
                key={p}
                data-active={j <= pos}
                data-impact={j === 3}
                style={{ left: `${100 * p}%` }}
              />
            ))}
          </div>
          <input
            type="range"
            min="0"
            max="1000"
            step="1"
            value={Math.round(c.p * 1000)}
            aria-label="Parcours de la touche"
            aria-valuetext={`${steps[pos][1]} · ${Math.round(100 * c.p)} %`}
            onChange={(e) => void c.seek(Number(e.target.value) / 1000)}
          />
        </div>
        <div className="scale">
          <span>Repos</span>
          <span style={{ left: `${100 * phases.strike}%` }}>Frappe</span>
          <span>Retour</span>
        </div>
      </div>
      <fieldset className="switch tempo" aria-label="Vitesse de lecture">
        <button
          type="button"
          aria-pressed={c.rate === "real"}
          onClick={() => c.setRate("real")}
        >
          Réel
        </button>
        <button
          type="button"
          aria-pressed={c.rate === "slow"}
          onClick={() => c.setRate("slow")}
        >
          Ralenti
        </button>
      </fieldset>
      <Hold clock={c} />
      <button
        type="button"
        className="sound"
        aria-label={toggle}
        title={toggle}
        onClick={() => c.toggleSound()}
      >
        {c.muted || c.failed ? <VolumeX /> : <Volume2 />}
      </button>
      {c.failed && !c.muted && (
        <span role="status" className="alert">
          <CircleAlert />
          Son indisponible. Rejouez pour réessayer.
        </span>
      )}
    </footer>
  );
}

export function Help({ ref }: { ref: Ref<HTMLDialogElement> }) {
  return (
    <dialog ref={ref} aria-label="Sources et protocole">
      <button
        type="button"
        className="close"
        aria-label="Fermer"
        onClick={(e) => e.currentTarget.closest("dialog")?.close()}
      >
        <X />
      </button>
      <div className="eyebrow">Inside the Piano · Étude privée</div>
      <h2>Une touche, trois cordes</h2>
      <p>
        Do4 au centre du clavier, sans pédale. La vue Mécanique retire la caisse
        et les notes voisines. La vue Fantôme dessine les pièces au premier plan
        sur le piano translucide à l’échelle. Les vues Ensemble, Clavier et
        Cordes retrouvent le piano à queue D.
      </p>
      <h3>Manipuler</h3>
      <p>
        Glissez pour tourner, pincez ou utilisez la molette pour zoomer.
        Déplacez le cadre à deux doigts ou avec le bouton droit. Touchez le Do4
        pour le jouer, gardez le doigt immobile pour le tenir. Cliquez sur une
        autre pièce pour la repérer.
      </p>
      <p>
        <kbd>K</kbd> ou espace pour tenir la note, <kbd>Échap</kbd> pour revenir
        au repos. Les touches Page ↑ et Page ↓ changent d’étape. Les flèches
        tournent, W A S D déplacent, + et − zooment. <kbd>R</kbd> recadre,{" "}
        <kbd>L</kbd> affiche les repères et <kbd>V</kbd> alterne avec D.
      </p>
      <p>
        Le curseur explore la course en silence. En pas à pas, le son part
        lorsqu’on avance jusqu’à la frappe. La pause interrompt le son. En
        mouvement réduit, la lecture montre les positions clés.
      </p>
      <h3>Modèle et limites</h3>
      <p>
        La V1 commande les phases et l’enfoncement. La tringlerie est ajustée
        aux points de D. La touche descend de 10,1 mm. Le marteau parcourt 46 mm
        et s’échappe à 1,35 mm des cordes. L’attrape le retient à 15 mm. Ces
        valeurs sont des choix d’étude inspirés des réglages Kawai, sans relevé
        de mécanique du Yamaha GB1K.
      </p>
      <p>
        Frappe visée à 86 ms en temps réel et à 1,94 s au ralenti pédagogique,
        qui dilate surtout l’échappement. La corde est animée avec une amplitude
        exagérée et une fréquence réduite. Sa vibration affichée ne produit pas
        le son.
      </p>
      <h3>Références</h3>
      <ul>
        <li>
          Yamaha ·{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href="https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism003.html"
          >
            Mécanique du piano à queue
          </a>
          ,{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href="https://usa.yamaha.com/musical-instruments/pianos/explore/musical-instrument-guide/piano/manufacturing/manufacturing002.html"
          >
            bois et feutres
          </a>{" "}
          et{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href="https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/"
          >
            étouffoirs
          </a>
          .
        </li>
        <li>
          Kawai ·{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href="https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=15"
          >
            Réglage d’un piano à queue
          </a>
          , p. 15 à 24 du PDF.
        </li>
        <li>
          Steinway ·{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href="https://www.indyptg.org/PTG/SteinwayServiceManuals/Chp2.pdf#page=3"
          >
            Schéma de la mécanique
          </a>
          .
        </li>
        <li>
          Goebl, Bresin et Galembo, 2005 ·{" "}
          <a
            target="_blank"
            rel="noreferrer"
            href="https://iwk.mdw.ac.at/goebl/papers/Goebl-Bresin-Galembo_JASA2005_PianoAction.pdf#page=10"
          >
            Chronologie de la frappe
          </a>
          .
        </li>
        <li>
          Son ·{" "}
          <a
            href="/audio/salamander/credits.txt"
            target="_blank"
            rel="noreferrer"
          >
            Salamander Grand Piano
          </a>{" "}
          d’Alexander Holm, échantillons de la V1 via Tone.js,{" "}
          <a
            href="https://creativecommons.org/licenses/by/3.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY 3.0
          </a>
          .
        </li>
      </ul>
      <h3>Revue locale</h3>
      {import.meta.env.VITE_REVIEW === "1" && (
        <p>
          <a href="/review/index.html" rel="noreferrer" target="_blank">
            Planche Do4 et vidéo
          </a>{" "}
          ·{" "}
          <a
            href="http://127.0.0.1:5469/?page=history&amp;id=grandkey"
            rel="noreferrer"
            target="_blank"
          >
            Fiche de revue du prototype
          </a>
        </p>
      )}
      <p>
        <a
          href="http://127.0.0.1:5612/?v=D&amp;vue=ensemble"
          target="_blank"
          rel="noreferrer"
        >
          D originale
        </a>{" "}
        ·{" "}
        <a
          href="http://127.0.0.1:5469/?page=history&amp;id=photod"
          target="_blank"
          rel="noreferrer"
        >
          Validation de D
        </a>{" "}
        ·{" "}
        <a
          href="https://github.com/lgasteceau/inside-the-piano/commit/f5dec3f8a9fd3df7e91c9c292d2b07c73896d234"
          target="_blank"
          rel="noreferrer"
        >
          Git f5dec3f
        </a>
      </p>
    </dialog>
  );
}

export function Diagram({
  clock,
  witness,
}: {
  clock: Playback;
  witness: boolean;
}) {
  const c = usePlayback(clock);
  useEffect(() => {
    let raf = 0;
    function tick() {
      raf = 0;
      if (c.tick()) wake();
    }
    function wake() {
      if (!raf) raf = requestAnimationFrame(tick);
    }
    c.wake = wake;
    wake();
    return () => {
      cancelAnimationFrame(raf);
      c.wake = () => {};
    };
  }, [c]);
  const p = witness ? sample(0) : c.pose;
  const at = (a: ZY) => turn(a, balance, p.key);
  const line = (u: ZY, v: ZY, stroke: string, n: number) => (
    <line
      x1={u[0]}
      y1={u[1]}
      x2={v[0]}
      y2={v[1]}
      stroke={stroke}
      strokeWidth={n}
      strokeLinecap="round"
    />
  );
  const dot = ([z, y]: ZY) => (
    <circle
      cx={z}
      cy={y}
      r={3.5}
      fill="#b98f54"
      stroke="#382a1c"
      strokeWidth="1.2"
    />
  );
  return (
    <div className="diagram">
      <svg
        viewBox="0 0 640 315"
        role="img"
        aria-label="Profil animé de la mécanique"
      >
        <g transform="translate(790 958) scale(-1 -1)">
          {line(at([737, 725]), at([296, 725]), "#b38056", 24)}
          {line(at([733, 741]), at([586, 741]), "#282b2b", 5)}
          {line([170, 888], [458, 888], "#64523d", 1.3)}
          {line([256, 894 + p.lifter], [307, 894 + p.lifter], "#17201d", 11)}
          {line(
            turn([312, 810], centre, p.hammer),
            turn([312, 877], centre, p.hammer),
            "#856037",
            6,
          )}
          {line(
            turn([312, 843], centre, p.hammer),
            turn([312, 878], centre, p.hammer),
            "#ae7560",
            18,
          )}
          {!witness && (
            <>
              {line(
                underlever,
                turn([303, 742], underlever, p.under),
                "#a67848",
                7,
              )}
              {line(
                [damperFoot[0], p.rod[1]],
                [281, 899 + p.lifter],
                "#807664",
                1.6,
              )}
              {line(at([capstan[0], 729]), at(capstan), "#bd9036", 6)}
              {line(wippen, p.jack, "#a5784a", 12)}
              {line(p.jack, p.tip, "#985236", 6)}
              {line(p.jack, p.heel, "#985236", 5)}
              {line(
                p.repetition,
                turn(
                  [p.repetition[0] + 58, p.repetition[1]],
                  p.repetition,
                  p.forkAngle,
                ),
                "#875835",
                4,
              )}
              {line(centre, turn([312, 845], centre, p.hammer), "#956238", 6)}
              {line(p.roller, p.roller, "#443025", 11)}
              {line(at(keyTail), at([303, 783]), "#633927", 4)}
              {line(at([301, 778]), at([302, 788]), "#803423", 7)}
              {dot(balance)}
              {dot(p.jack)}
              {dot(wippen)}
              {dot(centre)}
              {dot(underlever)}
            </>
          )}
        </g>
        <text x="50" y="286" fontSize="13">
          Touche
        </text>
        <text x="310" y="286" fontSize="13">
          Transmission
        </text>
        <text x="408" y="38" fontSize="13">
          Marteau et étouffoir
        </text>
      </svg>
      <span>Profil simplifié · mode sans WebGL</span>
    </div>
  );
}
