import { inSection, measuring } from "./radiation-state";
import { useStore } from "zustand";
import { Compare, PedalPanel, PedalViews, PedalStatus } from "./Sustain";
import { openPedal, Picker } from "./Catalogue";
import { questionFor } from "./discovery";
import { stringViews, tuningViews } from "./cord-views";
import { SoundNotice, TrailButtons } from "./SoundPath";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  ChevronDown,
  ChevronRight,
  Crosshair,
  Focus,
  Info,
  Layers,
  Maximize,
  Menu,
  Minimize,
  Minus,
  Pause,
  Piano,
  Play,
  Plus,
  RotateCcw,
  Scan,
  StepBack,
  StepForward,
  Target,
  Volume2,
  VolumeX,
  ZoomIn,
} from "lucide-react";
import {
  type ReactNode,
  type KeyboardEvent as Key,
  type PointerEvent as Pointer,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { clamp } from "../grand-key/motion";
import { views } from "../grand-key/views";
import {
  angles,
  atlas,
  configurations,
  layerState,
  fromPosition,
  items,
  lesson,
  number,
  position,
  type Reading,
  readings,
  settings,
} from "./course";
import { Paper } from "./Paper";
import { TimeReadout } from "./Timing";
import {
  clearMasks,
  type Mask,
  focusViews,
  type Nav,
  type Visit,
} from "./visit";

export type Panel =
  | "aide"
  | "raccourcis"
  | "sources"
  | "cadrages"
  | "plan"
  | "reglages"
  | "lecon"
  | "notes"
  | "mesures"
  | "bilan";
export type Desk = { v: Visit; n: Nav; open: (panel: Panel) => void };
const thumbs = import.meta.glob<string>(
  "../../docs/piano-v2/assets/D/photod-{keys,strings,lyre,hinge,fonte,pins,table,touches,open,closed}.png",
  { eager: true, import: "default", query: "?piano-thumbnail" },
);
export const picture = (key: string) => ({
  backgroundImage: `url(${thumbs[`../../docs/piano-v2/assets/D/photod-${key}.png`]})`,
});
function useMoment(v: Visit) {
  const c = v.clock;
  useSyncExternalStore(c.subscribe, () =>
    [v.spot.title, c.state, c.manual, c.muted, c.rate, c.failed].join(","),
  );
  return v.spot;
}
const choices = [
  ["A", "Témoin", "V2.8.3 · Feutres d’origine"],
  [
    "B",
    "Matières",
    "Laine pressée du marteau et feutres souples de l’étouffoir",
  ],
  ["C", "Duvet", "Matières, profil des têtes et duvet en gros plan"],
] as const;
export function Rendering({ v, n }: Pick<Desk, "n" | "v">) {
  const look = useStore(v.rendering);
  if (
    !v.compareFelts ||
    n.fallback ||
    (n.mode === "comprendre" &&
      (n.pedalView !== "forte" ||
        n.registers ||
        n.comparative ||
        (!n.repeating && n.reading === "coupe")))
  )
    return null;
  const choices3d = (
    <fieldset className="rendering" aria-label="Comparer les rendus">
      {choices.map(([id, label, description]) => (
        <button
          key={id}
          type="button"
          aria-label={`${id} · ${label}`}
          title={description}
          aria-pressed={look === id}
          onClick={() => v.rendering.setState(id, true)}
          onKeyDown={(event) => {
            // The masthead is outside the workspace shortcut scope. Keep
            // Escape available for a held Do4 after comparing the felts.
            if (
              event.key === "Escape" &&
              !event.nativeEvent.isComposing &&
              !n.full &&
              n.mode === "comprendre" &&
              !n.repeating
            ) {
              // Allow the native popover to close and restore focus.
              v.clock.reset();
            }
          }}
        >
          {id}
          <span>{label}</span>
        </button>
      ))}
    </fieldset>
  );
  if (n.mode !== "comprendre" || n.full) return choices3d;
  return (
    <>
      <button
        type="button"
        className="finish-toggle"
        popoverTarget="felt-choices"
        title="Comparer les rendus des feutres"
        aria-label="Rendu 3D des feutres"
      >
        <Layers aria-hidden="true" />
        <span>Rendu</span>
      </button>
      <div className="finish-menu" popover="auto" id="felt-choices">
        <strong>Rendu 3D des feutres</strong>
        {choices3d}
      </div>
    </>
  );
}

export function Header({
  v,
  n,
  open,
  enter,
  landing,
  playTools,
}: Desk & { enter: () => void; landing: boolean; playTools: ReactNode }) {
  useMoment(v);
  const strings = n.registers && n.mode === "comprendre";
  return (
    <header className="mast">
      <button
        type="button"
        className="brand"
        onClick={() => {
          v.toggle("observer");
          v.angle("ensemble");
        }}
        aria-label="Inside the Piano · vue d’ensemble"
      >
        <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">
          <path
            fill="currentColor"
            d="M3 10a8 8 0 0 1 8-8h4c8 0 10 5 10 10 0 6 3 8 7 9 4 1 5 4 5 7v9H3z"
          />
          <path
            stroke="var(--base)"
            strokeWidth="1.5"
            d="M7 29V11m4 18V7m4 22V6m4 23V9m4 20V19m4 10v-6m4 6v-3M6 33h28"
          />
        </svg>
        <span>Inside the Piano</span>
      </button>
      <nav aria-label="Modes">
        <button
          type="button"
          onClick={() => v.toggle("observer")}
          aria-pressed={n.mode === "observer"}
          aria-current={n.mode === "observer" ? "page" : undefined}
        >
          Observer
        </button>
        <button
          type="button"
          onClick={() => v.toggle("anatomie")}
          aria-pressed={n.mode === "anatomie"}
          aria-current={n.mode === "anatomie" ? "page" : undefined}
        >
          Anatomie
        </button>
        <button
          type="button"
          onClick={enter}
          aria-pressed={n.mode === "comprendre"}
          aria-current={n.mode === "comprendre" ? "page" : undefined}
        >
          Comprendre
        </button>
        <button
          type="button"
          onClick={() => v.toggle("jouer")}
          aria-pressed={n.mode === "jouer"}
          aria-current={n.mode === "jouer" ? "page" : undefined}
        >
          Jouer
        </button>
      </nav>
      <div className="tools">
        {n.mode === "jouer" ? (
          playTools
        ) : (
          <>
            {!landing && !n.full && <Rendering v={v} n={n} />}
            {(strings && n.strings.view > 1) ||
            ((n.repeating || n.pedalView !== "forte") &&
              n.mode === "comprendre") ||
            measuring(n) ? (
              <span
                className="silent"
                role="img"
                aria-label="Vue sans son"
                title="Vue sans son"
              >
                <VolumeX /> <span>Sans son</span>
              </span>
            ) : (
              <>
                <button
                  type="button"
                  className={v.clock.muted ? "sound-muted" : undefined}
                  aria-label={
                    v.clock.muted ? "Activer le son" : "Couper le son"
                  }
                  title={v.clock.muted ? "Activer le son" : "Couper le son"}
                  onClick={() => v.clock.toggleSound(!strings)}
                >
                  {v.clock.muted ? <VolumeX /> : <Volume2 />}
                </button>
                {!strings && (
                  <button
                    type="button"
                    className="fullscreen"
                    aria-pressed={n.full}
                    aria-label={
                      n.full ? "Quitter la grande vue" : "Agrandir la scène"
                    }
                    title={n.shortcuts ? "Grande vue · F" : "Grande vue"}
                    onClick={() => v.patch({ full: !n.full })}
                  >
                    {n.full ? <Minimize /> : <Maximize />}
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => open("aide")}
              aria-label="Menu et aide"
              title="Menu, aide et raccourcis"
              aria-haspopup="dialog"
            >
              <Menu />
            </button>
          </>
        )}
      </div>
    </header>
  );
}
const pedals = [
  ["soft", "Douce", "à gauche"],
  ["sostenuto", "Sostenuto", "au centre"],
  ["forte", "Forte", "à droite"],
] as const;
export function Title(desk: Desk) {
  return (
    <section className="heading">
      <Picker {...desk} />
      <h1>{questionFor(desk.v)}</h1>
      {desk.n.repeating && (
        <fieldset aria-label="Vue de la répétition" className="repeat-views">
          <button
            type="button"
            aria-label="Mécanique 3D"
            disabled={typeof WebGL2RenderingContext === "undefined"}
            title={
              typeof WebGL2RenderingContext === "undefined"
                ? "WebGL 2 indisponible"
                : undefined
            }
            aria-pressed={!desk.n.comparative && !desk.n.fallback}
            onClick={() =>
              desk.v.patch({ comparative: false, fallback: false })
            }
          >
            <span>Mécanique</span> 3D
          </button>
          <button
            type="button"
            aria-label="Schéma comparatif"
            aria-pressed={desk.n.comparative || desk.n.fallback}
            onClick={() => desk.v.patch({ comparative: true })}
          >
            Schéma <span>comparatif</span>
          </button>
        </fieldset>
      )}
      {desk.n.sustain && (
        <fieldset className="pedal-choice" aria-label="Choisir la pédale">
          {pedals.map(([view, label, side]) => (
            <button
              type="button"
              key={view}
              data-pedal={view}
              aria-pressed={desk.n.pedalView === view}
              aria-label={`Pédale ${label.toLowerCase()}, ${side}`}
              onClick={() => openPedal(desk.v, view)}
            >
              {label}
            </button>
          ))}
        </fieldset>
      )}
    </section>
  );
}
export function Notice({ v, n, open }: Desk) {
  const entry = useMoment(v);
  const piece = atlas[n.piece];
  const hidden = !n.isolated && n.masks[piece.layer] === 2;
  const macro = n.isolated || n.macro;
  const drawing = n.fallback || n.reading === "coupe";
  const final = v.clock.p === 1;
  if (n.mode === "comprendre" && n.sustain)
    return <PedalPanel v={v} n={n} open={open} />;
  if (n.mode === "comprendre" && n.after)
    return <SoundNotice v={v} stop={n.after} />;
  return (
    <aside
      className="notice"
      aria-label={n.mode !== "comprendre" ? "Anatomie" : "Étape du parcours"}
    >
      {n.mode !== "comprendre" ? (
        <>
          {(n.registers || n.piece === "strings") && (
            <button
              type="button"
              className={
                n.registers ? "register-link return-registers" : "register-link"
              }
              onClick={() => {
                v.chooseRegisters();
                window.scrollTo(0, 0);
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLButtonElement>(".heading .opener")
                    ?.focus({ preventScroll: true }),
                );
              }}
            >
              {n.registers ? (
                <>
                  <ArrowLeft /> Retour · Du grave à l’aigu
                </>
              ) : (
                <>
                  Explorer Du grave à l’aigu
                  <ArrowRight />
                </>
              )}
            </button>
          )}
          <div className="inventory">
            <div className="inventory-title">
              <h1>Pièces du piano</h1>
              {!n.fallback && (
                <button
                  className="link"
                  type="button"
                  disabled={!n.isolated && !n.masks.some(Boolean)}
                  onClick={() =>
                    v.patch({ isolated: false, masks: clearMasks() })
                  }
                >
                  Tout afficher
                </button>
              )}
            </div>
            <div className="catalog">
              {items.map((id, i) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === n.piece}
                  onClick={() => v.part(id)}
                >
                  <b>{number(i)}</b>
                  {atlas[id].label}
                  {n.masks[atlas[id].layer] !== 0 && (
                    <small>{layerState[n.masks[atlas[id].layer]]}</small>
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="chapter">
            <button
              type="button"
              className="photo"
              disabled={n.fallback || hidden}
              aria-label={
                n.fallback
                  ? "Anatomie"
                  : macro
                    ? "Revenir à la vue entière"
                    : `Voir de près · ${piece.label}`
              }
              onClick={() =>
                n.fallback
                  ? undefined
                  : v.patch({ isolated: false, macro: !macro, loupe: false })
              }
            >
              <span
                aria-hidden="true"
                className="thumb"
                style={picture(piece.image)}
              />
            </button>
            <div className="prose" aria-live="polite">
              <h2>
                <span className="ordinal">
                  {number(items.indexOf(n.piece))}
                </span>
                {piece.label}
              </h2>
              <p>
                {n.registers && n.piece === "strings"
                  ? "Modèle D · Ces cordes montrent la répartition des registres. Les dimensions du parcours viennent de l’Estonia-Minion."
                  : n.piece === "strings" && macro && !n.fallback
                    ? "Modèle D · La0 a une corde filée de cuivre, Do3 deux cordes d’acier nu et La5 trois. Le chevalet transmet leur vibration à la table."
                    : piece.text}
              </p>
            </div>
          </div>
          {n.piece === "action" && n.setting === "eclate" && !macro && (
            <small>La mécanique du Do4 est remontée à l’isolation.</small>
          )}
          {!n.fallback && (
            <>
              <fieldset className="states" aria-label="Visibilité de la pièce">
                {layerState.map((state, i) => (
                  <button
                    type="button"
                    key={state}
                    disabled={n.isolated}
                    aria-pressed={(n.isolated ? 0 : n.masks[piece.layer]) === i}
                    onClick={() => v.layer(piece.layer, i as Mask)}
                  >
                    {state}
                  </button>
                ))}
              </fieldset>
              <div className="twins">
                {hidden ? (
                  <button type="button" onClick={() => v.layer(piece.layer, 0)}>
                    <Layers />
                    Afficher
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      v.patch({
                        macro: !n.macro,
                        isolated: false,
                        loupe: false,
                      })
                    }
                    aria-pressed={n.macro}
                  >
                    {n.macro ? <ArrowLeft /> : <Target />}
                    {n.macro ? "Vue entière" : "Centrer"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => v.isolate()}
                  aria-pressed={n.isolated}
                >
                  <Scan />
                  {n.isolated ? "Restaurer" : "Isoler"}
                </button>
              </div>
            </>
          )}
          {n.piece === "lyre" ? (
            <div className="pedal-links">
              {pedals.map(([view, label]) => (
                <button
                  type="button"
                  className="cta"
                  key={view}
                  aria-label={`Pédale ${label.toLowerCase()}`}
                  onClick={() => openPedal(v, view)}
                >
                  {label} <ArrowRight />
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              className="cta"
              onClick={() => v.openLesson()}
            >
              {v.lessonLink.label}
              <ArrowRight />
            </button>
          )}
        </>
      ) : (
        <>
          <div className="chapter">
            {!n.fallback && (
              <button
                type="button"
                className="inset"
                onClick={() => v.read(drawing ? "action" : "coupe")}
                aria-label={
                  drawing
                    ? "Voir la mécanique 3D"
                    : "Agrandir la coupe synchronisée"
                }
              >
                {drawing ? (
                  <canvas
                    className="return-view"
                    ref={(node) => {
                      v.api.preview = node;
                    }}
                  />
                ) : (
                  <Paper v={v} small />
                )}
                <span className="zoom-label">
                  {drawing ? "Mécanique 3D" : "Coupe"}
                  <Maximize />
                </span>
              </button>
            )}
            <div className="prose" aria-live={v.clock.live ? "off" : "polite"}>
              <h2>{entry.title}</h2>
              <p>{entry.text}</p>
              {(entry.id === "tenue" || entry.id === "retour") && (
                <button
                  type="button"
                  className="link to-repeat"
                  onClick={() => v.chooseRepetition(true)}
                >
                  Essayer la répétition <ArrowRight />
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            className="cta"
            onClick={() => (final ? open("bilan") : void v.step(1))}
          >
            {entry.next}
            <ArrowRight />
          </button>
        </>
      )}
    </aside>
  );
}
const readingKeys = Object.keys(readings) as Reading[];
export function CameraBar({ v, n, open }: Desk) {
  const observe = n.mode !== "comprendre";
  if (!observe && n.sustain) return <PedalViews v={v} n={n} open={open} />;
  const plan = n.reading;
  const back = n.macro || n.isolated;
  const no3D = n.fallback || (!observe && plan === "coupe");
  return (
    <div className="cam-bar" data-fallback={n.fallback}>
      {observe && !n.fallback && (
        <div className="choices">
          {back ? (
            <button
              type="button"
              onClick={() =>
                v.patch({ isolated: false, macro: false, loupe: false })
              }
            >
              <ArrowLeft />
              {n.registers ? "Piano entier" : "Retour"}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => v.angle("ensemble")}
                aria-pressed={n.angle === "ensemble"}
              >
                {angles.ensemble}
              </button>
              <button
                type="button"
                onClick={() => v.angle("profil")}
                aria-pressed={n.angle === "profil"}
              >
                Profil
              </button>
              <button
                type="button"
                onClick={() => v.angle("dessus")}
                aria-pressed={n.angle === "dessus"}
              >
                Dessus
              </button>
            </>
          )}
        </div>
      )}
      {!observe && n.after && <TrailButtons v={v} stop={n.after} />}
      {!observe && !n.after && !n.fallback && (
        <div className="choices">
          {readingKeys.map((k) => (
            <button
              type="button"
              key={k}
              aria-pressed={k === plan}
              onClick={() =>
                k === "detail" && plan === k ? open("plan") : v.read(k)
              }
            >
              {k === "action" && <Box />}
              {k === "detail" && <ZoomIn />}
              {readings[k]}
              {k === "detail" && plan === k && <ChevronDown />}
            </button>
          ))}
        </div>
      )}
      {!no3D && (
        <>
          <div className="camera">
            <button
              type="button"
              aria-label="Réduire le zoom"
              title="Réduire · −"
              onClick={() => v.api.send?.("out")}
            >
              <Minus />
            </button>
            <button
              type="button"
              aria-label="Réinitialiser la caméra"
              title={n.shortcuts ? "Recentrer · R" : "Recentrer"}
              onClick={() => v.api.send?.("reset")}
            >
              <RotateCcw />
            </button>
            <button
              type="button"
              aria-label="Augmenter le zoom"
              title="Agrandir · +"
              onClick={() => v.api.send?.("in")}
            >
              <Plus />
            </button>
          </div>
          <div className="toggles">
            {observe && (
              <button
                type="button"
                aria-label="Loupe"
                title="Loupe"
                aria-pressed={n.loupe}
                onClick={() => v.patch({ loupe: !n.loupe })}
              >
                <ZoomIn />
                <span>Loupe</span>
              </button>
            )}
            {!back || !observe || n.piece === "keys" ? (
              <button
                type="button"
                aria-label="Repères"
                title={n.shortcuts ? "Repères · L" : "Repères"}
                aria-pressed={n.labels && !n.loupe}
                onClick={() =>
                  v.patch({ labels: n.loupe || !n.labels, loupe: false })
                }
              >
                <Crosshair />
                <span>Repères</span>
              </button>
            ) : null}
            <button
              type="button"
              className="more-views"
              aria-label="Tous les cadrages"
              title="Tous les cadrages"
              onClick={() => open("cadrages")}
            >
              <Focus />
            </button>
          </div>
        </>
      )}
      {no3D && (observe || !n.after) && (
        <button
          type="button"
          className="sheet-tip"
          onClick={() => open(n.fallback ? "reglages" : "lecon")}
        >
          <Info />
          {n.fallback ? "Mode sans WebGL" : "Lire la coupe"}
        </button>
      )}
    </div>
  );
}
function CordViews({ n, v }: Pick<Desk, "n" | "v">) {
  const [detail, announce] = useState("");
  const points = n.piece === "pins" ? tuningViews : stringViews;
  return (
    <div className="guide">
      <fieldset className="cord-views" aria-label="Gros plans du modèle D">
        {points.map(({ label, caption, frame }) => (
          <button
            type="button"
            className="link"
            key={label}
            title={caption}
            disabled={!v.api.orbit}
            aria-label={`Cadrer · ${label}`}
            onClick={() => {
              v.api.orbit?.(0, frame);
              v.api.shareFrame?.();
              announce(`${label}. ${caption}`);
            }}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <span className="sr-timing" aria-live="polite">
        {detail}
      </span>
    </div>
  );
}

export function Guide({ n, v, open }: Desk) {
  useMoment(v);
  const obs = n.mode !== "comprendre";
  if (!obs && n.sustain) return <PedalStatus v={v} n={n} open={open} />;
  if (measuring(n))
    return (
      <div className="guide path-guide">
        <button type="button" className="link" onClick={() => open("sources")}>
          <Info />
          Protocole et sources
        </button>
      </div>
    );
  if (v.clock.failed && (obs || !n.after))
    return (
      <button type="button" className="retry" onClick={() => v.play()}>
        Son indisponible · Réessayer
      </button>
    );
  if (
    obs &&
    n.macro &&
    !n.fallback &&
    !n.isolated &&
    !n.loupe &&
    !n.audition &&
    (n.piece === "strings" || n.piece === "pins") &&
    n.masks[atlas[n.piece].layer] !== 2
  )
    return <CordViews v={v} n={n} key={n.piece} />;
  if (!obs && n.after) {
    const support = n.after === "chevalet" || n.after === "table";
    const diagram = n.fallback || n.reading === "coupe";
    return (
      <div className="guide path-guide">
        <span>
          {v.clock.failed
            ? "Son indisponible · rejouez le Do4"
            : diagram
              ? inSection(n)
                ? "Hors échelle · au ralenti"
                : "Coupe schématique · hors échelle"
              : support
                ? n.after === "table"
                  ? "Cadre et cordes translucides"
                  : "Do4 · longueur vibrante"
                : "Do4 · mouvement illustré"}
        </span>
        {!n.fallback && (
          <button
            type="button"
            className="link"
            onClick={() => n.after && v.follow(n.after, !diagram)}
          >
            {diagram
              ? "Situer en 3D"
              : support
                ? "Coupe de l’appui"
                : "Voir la coupe"}{" "}
            <ChevronRight />
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="guide">
      {n.fallback ? (
        obs ? (
          "Vue fixe du piano · ouvrez Comprendre pour jouer la coupe."
        ) : (
          "Schéma de profil · Do4"
        )
      ) : obs ? (
        n.audition ? (
          v.clock.state === "loading" ? (
            "Remontage du clavier avant la frappe…"
          ) : (
            "Do4 · retour à l’éclaté après le relâchement."
          )
        ) : n.loupe ? (
          "Déplacez la loupe au doigt ou avec les flèches."
        ) : n.piece === "keys" && (n.macro || n.isolated) ? (
          "Touchez le Do4 ou maintenez la touche K."
        ) : n.isolated ? (
          "Pièce isolée · Restaurer pour retrouver le piano."
        ) : n.macro ? (
          "Glissez pour tourner autour de la pièce."
        ) : n.setting === "eclate" ? (
          "Écouter réunit les pièces, puis restitue votre vue éclatée."
        ) : v.clock.p > 0 && v.clock.p < 1 ? (
          <button
            type="button"
            className="link"
            onClick={() => v.toggle("comprendre")}
          >
            Do4 · {v.spot.title} <ArrowRight />
          </button>
        ) : (
          "Glissez pour tourner le piano."
        )
      ) : n.reading === "coupe" ? (
        "Do4 · glissez sur la coupe pour suivre le geste."
      ) : n.reading === "detail" ? (
        <button type="button" className="link" onClick={() => open("plan")}>
          {n.detail && Object.hasOwn(focusViews, n.detail)
            ? views[n.detail].name
            : "Gros plans"}{" "}
          · Changer de détail
          <ChevronDown />
        </button>
      ) : n.reading === "ghost" ? (
        "Do4 · la caisse en transparence situe la mécanique."
      ) : (
        "Modèle Do4 · glissez pour tourner."
      )}
    </div>
  );
}

export function Player({ n, v, open }: Desk) {
  useMoment(v);
  const c = v.clock,
    obs = n.mode !== "comprendre";
  const after = !obs && !!n.after;
  const hold = useRef(false);
  const label =
    c.state === "loading"
      ? n.audition
        ? "Remontage"
        : "Chargement"
      : c.live
        ? "Pause"
        : c.p === 1 || (after && c.state === "step")
          ? "Rejouer"
          : c.p > 0
            ? "Reprendre"
            : "Lire le geste";
  const press = () => {
    if (hold.current || c.manual) return;
    hold.current = true;
    v.play(true);
  };
  const release = () => {
    if (hold.current) c.release();
    hold.current = false;
  };
  useEffect(
    () => () => {
      if (hold.current) c.release();
      hold.current = false;
    },
    [c],
  );
  return n.sustain && !obs ? null : (
    <div className="player">
      <button
        type="button"
        className="play"
        onClick={() => (obs && !c.live ? v.play() : v.run())}
        aria-label={obs && !c.live ? "Écouter Do4" : label}
      >
        {c.live ? <Pause /> : obs ? <Volume2 /> : <Play />}
        {obs && !c.live ? "Écouter Do4" : label}
      </button>
      {!obs && (
        <div className="steps">
          <button
            type="button"
            aria-label="Phase précédente"
            title="Phase précédente"
            disabled={c.p <= 0}
            onClick={() => v.step(-1)}
          >
            <StepBack />
          </button>
          <button
            type="button"
            aria-label="Phase suivante"
            title="Phase suivante"
            disabled={c.p >= 1}
            onClick={() => v.step(1)}
          >
            <StepForward />
          </button>
          <button
            type="button"
            aria-label="Revenir au repos"
            title="Retour au repos"
            onClick={() => v.reset()}
          >
            <RotateCcw />
          </button>
        </div>
      )}
      {obs ? (
        <button type="button" className="sub" onClick={() => open("notes")}>
          <Piano />
          Notes et pédales
        </button>
      ) : (
        <fieldset className="rates" aria-label="Maintien et vitesse de lecture">
          {after ? (
            <button
              type="button"
              className="hold"
              aria-pressed={c.manual}
              onClick={() => (c.manual ? c.release() : v.play(true))}
            >
              <Piano />
              {c.manual ? "Relâcher Do4" : "Tenir Do4"}
            </button>
          ) : (
            <button
              type="button"
              className="hold"
              aria-pressed={c.manual}
              title={
                n.shortcuts
                  ? "Maintenir la touche enfoncée · K"
                  : "Maintenir la touche enfoncée"
              }
              aria-keyshortcuts={n.shortcuts ? "K" : undefined}
              onPointerDown={(e) => {
                if (e.isPrimary && e.button === 0) {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  press();
                }
              }}
              onPointerUp={release}
              onPointerCancel={release}
              onLostPointerCapture={release}
              onBlur={release}
              onClick={(e) => {
                // Assistive activation can come without a down/up pair.
                if (e.detail === 0) {
                  if (hold.current) release();
                  else press();
                }
              }}
              onKeyDown={(e) => {
                if ([" ", "Enter"].includes(e.key)) {
                  e.preventDefault();
                  if (!e.repeat) press();
                }
              }}
              onKeyUp={(e) => {
                if ([" ", "Enter"].includes(e.key)) {
                  e.preventDefault();
                  release();
                }
              }}
            >
              <Piano />
              Maintenir Do4
            </button>
          )}
          {!after && <Rates v={v} />}
        </fieldset>
      )}
    </div>
  );
}
function Scale({ v, n }: { v: Visit; n: Nav }) {
  const c = v.clock;
  useSyncExternalStore(c.subscribe, c.snapshot);
  const course = n.mode === "comprendre";
  const current = course ? position(c.p) : configurations.indexOf(n.setting);
  const total = course ? 8 : 4;
  const progress = current / (total - 1);
  const input = useRef<HTMLInputElement>(null);
  const to = (x: number) => {
    if (course) void v.go(fromPosition(x));
    else v.configure(configurations[Math.round(x)]);
  };
  const moving = (e: Pointer<HTMLInputElement>) => {
    if (!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const p = (e.clientX - rect.x) / rect.width;
    to(clamp(p * total - 0.5, 0, total - 1));
  };
  const down = (e: Pointer<HTMLInputElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    input.current?.focus({ preventScroll: true });
    e.preventDefault();
    moving(e);
  };
  const keyboard = (e: Key<HTMLInputElement>) => {
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      to(e.key === "Home" ? 0 : total - 1);
    } else if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      const dir = ["ArrowLeft", "ArrowDown"].includes(e.key) ? -1 : 1;
      if (course) void v.step(dir);
      else to(clamp(current + dir, 0, 3));
    }
  };
  const value = course
    ? `Phase ${number(v.index)} sur 08 · ${v.spot.title}`
    : settings[n.setting];
  return (
    <div className="scale">
      <div className="rule" style={{ marginInline: `${50 / total}%` }}>
        <div style={{ width: `${progress * 100}%` }} />
        {Array.from({ length: total }, (_, i) => i).map((i) => (
          <i
            key={i}
            style={{ left: `${(i / (total - 1)) * 100}%` }}
            data-past={i <= current}
          />
        ))}
        <b style={{ left: `${progress * 100}%` }} />
      </div>
      <input
        type="range"
        min={0}
        step={course ? 0.001 : 1}
        max={total - 1}
        ref={input}
        id="rail"
        aria-valuetext={value}
        aria-describedby={course ? "lesson-axis" : undefined}
        title={value}
        value={current}
        onKeyDown={keyboard}
        onChange={(e) => to(Number(e.currentTarget.value))}
        onPointerDown={down}
        onPointerMove={moving}
      />
    </div>
  );
}
function Rates({ v }: { v: Visit }) {
  useMoment(v);
  const c = v.clock;
  return (
    <>
      <button
        type="button"
        title="Vitesse du scénario simulé"
        aria-label="×1 · Vitesse du scénario simulé"
        aria-pressed={c.rate === "real"}
        onClick={() => c.setRate("real")}
      >
        ×1
      </button>
      <button
        type="button"
        title="Lecture au ralenti"
        aria-pressed={c.rate === "slow"}
        onClick={() => c.setRate("slow")}
      >
        Ralenti
      </button>
    </>
  );
}
export function Rail(desk: Desk) {
  if (desk.n.mode === "comprendre" && desk.n.sustain)
    return <Compare {...desk} />;
  if (desk.n.mode === "comprendre" && desk.n.after)
    return (
      <details className="phase-drawer">
        <summary>8 phases du geste</summary>
        <fieldset className="rates" aria-label="Vitesse du geste">
          <Rates v={desk.v} />
        </fieldset>
        <Timeline {...desk} />
      </details>
    );
  return <Timeline {...desk} />;
}
function Timeline({ v, n, open }: Desk) {
  useMoment(v);
  const course = n.mode === "comprendre";
  if (n.mode === "anatomie" && n.fallback) return null;
  if (!course && n.fallback)
    return (
      <section className="line-bar">
        <button
          type="button"
          className="link"
          onClick={() => v.toggle("anatomie")}
        >
          Parcourir les pièces du piano <ChevronRight />
        </button>
      </section>
    );
  return (
    <section
      className="line-bar"
      aria-label={course ? "Parcours du Do4" : "Configuration"}
    >
      <div className="line-title">
        <label htmlFor="rail">
          {course ? (
            <>
              <b>
                Phases<span className="extent"> du geste</span>
              </b>
              <small> {number(v.index)} / 08</small>
            </>
          ) : (
            "Configuration du piano"
          )}
        </label>
        {course ? (
          <button
            type="button"
            className="link"
            aria-label={`Mesurer · ${v.spot.title}`}
            title="Valeurs du modèle et chronologie"
            onClick={() => open("mesures")}
          >
            <TimeReadout clock={v.clock} />
            <ChevronRight />
          </button>
        ) : null}
      </div>
      {course && (
        <span className="sr-timing" id="lesson-axis">
          Les huit phases occupent le même espace. Le bouton de chronologie
          indique séparément la durée du geste simulé en millisecondes.
        </span>
      )}
      <Scale v={v} n={n} />
      <div className="stops">
        {course
          ? lesson.map((s, i) => (
              <button
                type="button"
                key={s.id}
                data-at={s.id}
                aria-pressed={v.index === i}
                onClick={() => v.go(s.at, true)}
              >
                <span>{number(i)}</span>
                {s.name}
              </button>
            ))
          : configurations.map((k) => (
              <button
                type="button"
                key={k}
                aria-pressed={n.setting === k}
                onClick={() => v.configure(k)}
              >
                {settings[k]}
              </button>
            ))}
      </div>
    </section>
  );
}
