import { useId } from "react";
import { Info, RotateCcw } from "lucide-react";
import { noteName, noteHasDamper } from "../../src/types/piano";
import type { Desk } from "./Controls";
import { Lyre } from "./Lyre";
import {
  damperAt,
  sampleKeys,
  type SampleKey,
  type SostenutoPose,
} from "./sostenuto-state";
import "./sostenuto.css";

type Status = ReturnType<typeof damperAt>;
const captions = {
  rest: "Posé",
  finger: "Au doigt",
  caught: "Retenu",
  absent: "Sans étouffoir",
  collective: "Levé",
};
const fitted = Array.from({ length: 88 }, (_, i) => i + 21).filter(
  noteHasDamper,
).length;
const names = (keys: readonly number[]) =>
  keys.map((k) => noteName(k)).join(", ");

const inSentence = (keys: readonly SampleKey[]) =>
  keys.map((k) => noteName(k)).join(" et ");
const liftedCount = (n: number) =>
  `${n} / ${fitted} ${n === 1 ? "levé" : "levés"}`;

// End-on section through a three-string unison. The V profile follows
// the principle in grand-d/strings.ts. Dimensions here are drawing units.
const centers = [-40, 0, 40];
const apex = 171 - 10 * Math.SQRT2;
const wool = `M-59 125H59V${apex + 16}H56l-16 -16 -16 16H16l-16 -16 -16 16H-24l-16 -16 -16 16H-59Z`;
function Head({ state }: { state: Status }) {
  const id = useId();
  const paint = (key: string) => `url(#${id}-${key})`;
  const up = state === "caught" || state === "finger";
  return (
    <svg viewBox="-88 0 176 199" aria-hidden="true" className="sos-head">
      <defs>
        <linearGradient id={`${id}-wood`} x2=".03" y2="1">
          <stop stopColor="#956d53" />
          <stop offset=".13" stopColor="#4f3224" />
          <stop offset=".36" stopColor="#2c1c18" />
          <stop offset=".82" stopColor="#483024" />
          <stop offset="1" stopColor="#281e19" />
        </linearGradient>
        <linearGradient id={`${id}-wool`} x2=".92" y2=".31">
          <stop stopColor="#d0b998" />
          <stop offset=".19" stopColor="#f4e3c9" />
          <stop offset=".68" stopColor="#fff7e6" />
          <stop offset="1" stopColor="#e0cba9" />
        </linearGradient>
        <radialGradient id={`${id}-steel`} cx=".33" cy=".28" r=".73">
          <stop stopColor="#fff" />
          <stop offset=".38" stopColor="#ced4cf" />
          <stop offset=".86" stopColor="#707573" />
          <stop offset="1" stopColor="#a1a5a3" />
        </radialGradient>
        <pattern
          id={`${id}-fiber`}
          width="13"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M1 1l2 5m1 -4l3 5m4 -6 -3 8M1 9l2 -1"
            stroke="#795431"
            opacity=".29"
            strokeWidth=".8"
          />
        </pattern>
      </defs>
      {state === "absent" ? (
        <g
          fill="#735a3b"
          fontFamily="var(--display)"
          fontSize="21"
          fontStyle="italic"
          textAnchor="middle"
        >
          <text y="90">Aigu</text>
          <path d="M-26 102H26" stroke="#b89971" />
        </g>
      ) : (
        <g
          className="sos-block"
          style={{ transform: up ? "translateY(-56px)" : "translateY(0)" }}
        >
          <path d="M59 125l11 -7v45l-11 10" fill="#b89971" stroke="#7e6244" />
          <path
            d={wool}
            fill={paint("wool")}
            stroke="#795e41"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d={wool} fill={paint("fiber")} />
          <path
            d="M-60 120H60l11 -7v9l-11 8H-60Z"
            fill="#972f2e"
            stroke="#6b2e26"
          />
          <path d="M-64 92l12 -8H74L63 92Z" fill="#856348" stroke="#39261f" />
          <path d="M63 92l11 -8v31l-11 8Z" fill="#312621" stroke="#241c15" />
          <rect
            x="-65"
            y="92"
            width="129"
            height="31"
            rx="3"
            stroke="#33241c"
            strokeWidth="1.6"
            fill={paint("wood")}
          />
          <path
            d="M-60 96H59M-60 120H59"
            stroke="#dbc8a7"
            strokeWidth="1"
            opacity=".62"
          />
          {state === "caught" && (
            <g stroke="#ffe8b7" fill="#b68134">
              <path d="M0 98l10 9 -10 10 -10 -10Z" />
              <circle cy="107" r="2" fill="#fff9dc" />
            </g>
          )}
        </g>
      )}
      {up && (
        <path
          d="M-55 145H55"
          stroke={state === "caught" ? "#18645e" : "#95332e"}
          strokeDasharray="3 5"
          strokeWidth="2"
        />
      )}
      {centers.map((x) => (
        <g key={x} transform={`translate(${x} 171)`}>
          <ellipse rx="12" ry="3" cy="12" fill="#997c51" opacity=".24" />
          <circle
            className="sos-wire"
            r="10"
            fill={paint("steel")}
            stroke="#414641"
            strokeWidth="1.7"
          />
          <path
            d="M-6 2Q-8 -5 1 -7"
            fill="none"
            stroke="#fff"
            strokeWidth="1.5"
          />
        </g>
      ))}
    </svg>
  );
}

function Comparison({ pose, raised }: { pose: SostenutoPose; raised: number }) {
  return (
    <section
      className="sos-comparison"
      aria-label="Même geste avec la pédale forte à la place"
    >
      <div className="sos-scale">
        <h2>Avec la forte à la place</h2>
        <span>{liftedCount(pose.caught === null ? raised : fitted)}</span>
      </div>
      <div className="sos-aligned">
        {sampleKeys.map((key) => {
          const state = damperAt(pose, key, true);
          const lift = state === "collective" || state === "finger";
          return (
            <div key={key} data-forte={state}>
              <svg className="sos-mini" viewBox="0 0 96 53" aria-hidden="true">
                {state !== "absent" && (
                  <g transform={lift ? "translate(0 -20)" : undefined}>
                    <rect
                      x="17"
                      y="23"
                      width="62"
                      height="9"
                      rx="2"
                      fill="#4a3326"
                    />
                    <path
                      d="M21 32H75V41H21Z"
                      stroke="#835d34"
                      fill="#e4d1aa"
                    />
                  </g>
                )}
                {[30, 48, 66].map((x) => (
                  <circle
                    key={x}
                    cx={x}
                    cy="46"
                    r="5"
                    stroke="#434746"
                    fill="#a2aaa9"
                  />
                ))}
              </svg>
              <span className="visually-hidden">{noteName(key)} · </span>
              {captions[state]}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function promptFor({ caught, fingers, returned }: SostenutoPose) {
  const lifted = fingers.filter(noteHasDamper);
  if (fingers.some((k) => !noteHasDamper(k)))
    return [
      "Do7 reste libre",
      "Aucun feutre ne se pose sur ces cordes aiguës. Relâchez Do7 et comparez avec Do4.",
    ];
  if (caught === null)
    return lifted.length
      ? [
          "Enfoncez la pédale centrale",
          "La barre de sostenuto retiendra les étouffoirs déjà levés. Vous pourrez alors lever les doigts.",
        ]
      : [
          "Commencez par Do4",
          "Appuyez sur Do4, seul ou avec Mi4, puis sur la pédale centrale. Un second appui libère chaque touche.",
        ];
  const later = lifted.filter((k) => !caught.includes(k));
  if (later.length)
    return [
      "Après la pédale",
      later.length === 1
        ? `Relâchez ${names(later)}. Son étouffoir retombera sur les cordes. Avec la forte, il resterait levé.`
        : `Relâchez les touches jouées ensuite (${names(later)}). Leurs étouffoirs retomberont malgré la pédale.`,
    ];
  if (returned.length)
    return caught.length
      ? [
          `${inSentence(returned)} ${returned.length === 1 ? "s’amortit" : "s’amortissent"}`,
          `Les cordes de ${inSentence(caught)} restent libres. La forte laisserait aussi vibrer ${inSentence(returned)}.`,
        ]
      : [
          "Le pied est arrivé avant",
          "Aucun étouffoir n’était levé à l’appui. Relevez la pédale, tenez Do4 puis enfoncez la pédale à nouveau.",
        ];
  if (!caught.length)
    return [
      "Aucun étouffoir retenu",
      "Le pied est descendu sans étouffoir levé. Jouez puis relâchez Do4. Recommencez en inversant l’ordre.",
    ];
  if (lifted.length)
    return [
      "Relâchez les touches",
      "La barre retient les étouffoirs marqués d’un losange. Même quand les doigts se lèvent, les cordes restent libres.",
    ];
  const next = sampleKeys.find((k) => noteHasDamper(k) && !caught.includes(k));
  return [
    "Le pied prend le relais",
    next
      ? `Jouez puis relâchez ${noteName(next)}. Observez son étouffoir et comparez avec la rangée de la pédale forte.`
      : "Relevez le pied. Les trois étouffoirs retenus reviendront sur leurs cordes.",
  ];
}

export default function Sostenuto({ v, n, open }: Desk) {
  const pose = n.sostenuto,
    { fingers, caught } = pose;
  const down = caught !== null;
  const raised = sampleKeys.filter((k) =>
    ["caught", "finger"].includes(damperAt(pose, k)),
  ).length;
  const [title, caption] = promptFor(pose);
  return (
    <>
      <section
        className="sos-board"
        aria-label="Quatre touches non voisines du modèle D"
      >
        <div className="sos-scale">
          <h2>Étouffoirs · sostenuto</h2>
          <span>{liftedCount(raised)}</span>
        </div>
        <fieldset
          className="sos-aligned"
          aria-label="Enfoncer ou relâcher les touches"
        >
          {sampleKeys.map((key, i) => {
            const state = damperAt(pose, key);
            const held = fingers.includes(key);
            const label = pose.returned.includes(key)
              ? "Reposé"
              : captions[state];
            return (
              <button
                key={key}
                className="sos-note"
                type="button"
                data-midi={key}
                data-damper={state}
                aria-label={`${noteName(key)}, ${state === "absent" ? "sans étouffoir" : `étouffoir ${label.toLowerCase()}`}`}
                aria-keyshortcuts={n.shortcuts ? String(i + 1) : undefined}
                aria-pressed={held}
                onClick={() => v.moveSostenuto(key)}
              >
                <Head state={state} />
                <span className="sos-state">{label}</span>
                <span className="sos-key">
                  <b>{noteName(key)}</b>
                  {n.shortcuts && <kbd>{i + 1}</kbd>}
                </span>
              </button>
            );
          })}
        </fieldset>
      </section>
      <div className="sos-actions">
        <button
          type="button"
          className="sos-foot"
          aria-pressed={down}
          aria-label="Pédale centrale, sostenuto"
          aria-keyshortcuts={n.shortcuts ? "P" : undefined}
          onClick={() => v.moveSostenuto("pedal")}
        >
          <Lyre down={down} pedal="middle" />
          <span>
            Pédale centrale<b>{down ? "Enfoncée" : "Relevée"}</b>
          </span>
          {n.shortcuts && <kbd>P</kbd>}
        </button>
        <div>
          <button
            type="button"
            className="sos-release"
            aria-disabled={!fingers.length}
            onClick={() => {
              if (fingers.length) v.moveSostenuto("release");
            }}
          >
            Relâcher les touches
          </button>
          <button
            type="button"
            className="sos-reset"
            onClick={() => v.moveSostenuto("reset")}
            aria-keyshortcuts="Escape"
          >
            <RotateCcw aria-hidden="true" />
            Repos
          </button>
        </div>
      </div>
      <section className="sos-feedback" role="status" aria-atomic="true">
        <span className="visually-hidden">
          Pédale {down ? "enfoncée" : "relevée"}. Touches enfoncées ·{" "}
          {names(fingers) || "aucune"}.{" "}
        </span>
        <p className="sos-caught">
          Étouffoirs retenus{" "}
          <strong>{caught?.length ? names(caught) : "Aucun"}</strong>
        </p>
        <span className="visually-hidden">
          Avec la forte, {down ? fitted : raised}{" "}
          {!down && raised === 1 ? "étouffoir levé" : "étouffoirs levés"}.
        </span>
        <h2>{title}</h2>
        <p>{caption}</p>
      </section>
      <Comparison pose={pose} raised={raised} />
      <aside className="sos-context">
        <div>
          <h2>Sur le modèle D</h2>
          <p>
            La forte lève tous les étouffoirs. La sostenuto retient ceux déjà
            levés à l’appui. Sur d’autres pianos, la pédale centrale sert de
            sourdine.
          </p>
        </div>
        <div>
          <h2>Les cordes en coupe</h2>
          <p>
            Chaque disque représente une corde. De Fa6 à Do8 dans ce modèle, le
            son décroît naturellement, sans étouffoir.
          </p>
        </div>
        <button
          type="button"
          className="measure-link"
          aria-haspopup="dialog"
          onClick={() => open("sources")}
        >
          <Info aria-hidden="true" />
          Schéma et sources
        </button>
      </aside>
    </>
  );
}

export function Sources() {
  return (
    <>
      <h3>Sostenuto · pédale tonale</h3>
      <p>
        Le piano à queue{" "}
        <a
          href="https://www.steinway.com/pianos/steinway/grand/model-d/"
          target="_blank"
          rel="noreferrer"
        >
          Steinway &amp; Sons modèle D
        </a>{" "}
        possède une sostenuto complète. D’autres pédales centrales commandent
        une sourdine ou ne prolongent que les basses.{" "}
        <a
          href="https://hub.yamaha.com/keyboards/k-how-to/how-to-use-keyboard-pedals/"
          target="_blank"
          rel="noreferrer"
        >
          Yamaha présente ces variantes
        </a>
        .
      </p>
      <p>
        La touche soulève son étouffoir. Au moment où l’on enfonce la pédale
        centrale, une barre maintient les leviers des étouffoirs déjà levés. Une
        touche enfoncée ensuite lève son propre étouffoir. Au relâchement, il
        peut retomber. Le{" "}
        <a
          href="https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=26"
          target="_blank"
          rel="noreferrer"
        >
          manuel Kawai, § 23, page 26
        </a>{" "}
        montre la barre et les languettes. Le contrôle porte aussi sur les notes
        frappées fort après l’appui. Ce manuel décrit un principe mécanique,
        sans donner les cotes du Steinway.
      </p>
      <p>
        Pour comparer, la rangée du bas applique les mêmes gestes à la{" "}
        <a
          href="https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/"
          target="_blank"
          rel="noreferrer"
        >
          pédale forte
        </a>
        . Elle soulève tous les étouffoirs, y compris ceux des touches qui ne
        sont pas jouées. Une corde libre peut vibrer. Relever son étouffoir ne
        produit aucune frappe.
      </p>
      <h3>Ce que montre la coupe</h3>
      <p>
        Quatre notes non contiguës, vues dans l’axe des cordes. Les trois
        disques par touche figurent les trois fils du modèle. La distance entre
        corde et feutre est amplifiée. Le losange désigne la retenue par la
        barre, hors champ. Les touches se commandent par bascule. Les deux
        lignes comparent deux essais distincts, sans combinaison des pédales.
      </p>
      <p>
        La visite équipe 68 notes sur 88, de La0 à Mi6. La limite varie selon
        les pianos. Le dessin ne simule ni la course des leviers, ni les
        demi-pédales, ni la résonance. Sans prises comparables pour ces quatre
        notes, cette expérience reste silencieuse.
      </p>
    </>
  );
}
