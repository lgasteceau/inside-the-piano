import { Info } from "lucide-react";
import { useId } from "react";
import { keyLayout, pitch } from "../grand-d/layout";
import type { Desk } from "./Controls";
import { examples, instants, type SoftPose } from "./soft-state";
import { contactMap, halfStrip, travel } from "./una-corda";
import "./soft-pedal.css";

type Contact = ReturnType<typeof contactMap>;

// The piano case and the index over the unshifted hammer stay put. Show one
// continuous section of the keyboard. Each miniature head travels with its
// key. Vertical stroke and lateral travel are exaggerated independently.
const keys = keyLayout();
function Action({
  map,
  instant,
}: {
  map: Contact;
  instant: SoftPose["instant"];
}) {
  const id = useId();
  const white = keys.filter((k) => !k.sharp);
  const first = Math.max(
    0,
    white.findIndex((k) => k.midi === map.note.midi) - 5,
  );
  const start = white[first];
  const row = keys.filter(
    (k) => k.midi >= start.midi && k.midi <= white[first + 10].midi,
  );
  const keyX = (x: number) => 35 + ((x - start.x) * 30) / pitch;
  const headX = (i: number) => 26 + (318 * i) / (row.length - 1);
  const index = headX(row.findIndex((k) => k.midi === map.note.midi));
  const shift = map.offset * 6;
  return (
    <svg className="soft-action" viewBox="0 -6 380 114" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#c5b7a3" />
          <stop offset=".18" stopColor="#f4ecdf" />
          <stop offset=".75" stopColor="#fffef9" />
          <stop offset=".78" stopColor="#d7c6b5" />
          <stop offset="1" stopColor="#f7f0e2" />
        </linearGradient>
      </defs>
      <rect x="3" y="46" width="374" height="59" rx="4" fill="#362b25" />
      <path d="M4 51h372M4 99h372" stroke="#b48b55" strokeWidth="1.5" />
      <path d={`M${index} -2v96`} stroke="#8a6647" strokeDasharray="3 3" />
      <path d={`M${index - 5} -4h10l-5 7z`} fill="#95332e" />
      <g className="soft-carriage" transform={`translate(${shift} 0)`}>
        {row.map(({ midi }, i) => {
          const x = headX(i);
          const active = midi === map.note.midi;
          const y =
            active && instant !== "repos"
              ? instant === "frappe"
                ? 9
                : 15
              : 20;
          return (
            <g key={midi}>
              <path d={`M${x} ${y}V44`} stroke="#ad7443" strokeWidth="5" />
              <rect
                x={x - 5.7}
                y={y}
                width="11.4"
                height="17"
                rx="3"
                stroke="#8c7354"
                fill={active ? "var(--accent)" : "#ebdcc2"}
              />
            </g>
          );
        })}
        <path d="M20 43h330" stroke="#83512d" strokeWidth="5" />
        <path d="M20 49h330" stroke="#9e3b2e" strokeWidth="4" />
        {row
          .filter((k) => !k.sharp)
          .map(({ midi, x }) => {
            const active = midi === map.note.midi;
            const y = active && instant !== "repos" ? 57 : 51;
            return (
              <g key={midi}>
                <rect
                  x={keyX(x) - 14.5}
                  y={y}
                  width={29}
                  height={95 - y}
                  fill={`url(#${id})`}
                  rx={1.5}
                />
                {active && (
                  <circle cx={keyX(x)} cy={81} r={4.5} fill="var(--accent)" />
                )}
              </g>
            );
          })}
        {row
          .filter((k) => k.sharp)
          .map(({ midi, x }) => (
            <g key={midi}>
              <rect
                x={keyX(x) - 7}
                y="50"
                width="14"
                height="24"
                rx="2"
                fill="#251f1b"
              />
              <path
                d={`M${keyX(x) - 4} 51v17h9`}
                fill="none"
                stroke="#655d56"
                strokeWidth="1.6"
              />
            </g>
          ))}
      </g>
    </svg>
  );
}

function Lyre({ down }: { down: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 112 58" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="1" y2="0">
          <stop stopColor="#9b6929" />
          <stop offset=".25" stopColor="#fbe8ab" />
          <stop offset=".65" stopColor="#c89b51" />
          <stop offset=".96" stopColor="#86602d" />
        </linearGradient>
      </defs>
      <path d="M7 3H105L108 5V26H4V5Z" fill="#31251f" />
      <path d="M6 7H106" stroke="#7b7066" />
      {[25, 56, 87].map((x) => (
        <g
          key={x}
          transform={`translate(${x} ${x === 25 && down ? 6 : 0})`}
          opacity={x === 25 ? 1 : 0.62}
        >
          <rect x="-11" y="12" width="22" height="9" rx="3" fill="#130f0a" />
          <path
            d="M-5 16H5L10 37Q10 46 0 46Q-10 46-10 37Z"
            stroke="#70471d"
            fill={`url(#${id})`}
          />
          <path d="M-7 39Q0 44 7 39" stroke="#f4d184" fill="none" />
          {x === 25 && (
            <circle
              r="4"
              cy="33"
              fill="#962720"
              stroke="#fff9e2"
              strokeWidth="1.3"
            />
          )}
        </g>
      ))}
    </svg>
  );
}

// A fixed projection. The wire tangent is y=0 and the unshifted
// hammer centre is x=0. Only x uses the model's dimensions throughout.
// The three stops are separate snapshots, never a lateral scrape at impact.
function Section({
  map,
  instant,
}: {
  map: Contact;
  instant: SoftPose["instant"];
}) {
  const id = useId();
  const fill = (name: string) => `url(#${id}-${name})`;
  const unit = 31,
    strip = halfStrip * unit;
  const offset = map.offset * unit;
  const gap = { repos: 64, frappe: 0, rebond: 32 }[instant];
  const radius = map.ry * unit,
    width = map.rx * unit;
  const left = map.wires[0].x * unit;
  const mark = left + offset;
  const trace = `M${-strip} 0 H${strip} Q153 0 153 38 L143 107 Q141 119 130 119 H-130 Q-141 119-143 107 L-153 38 Q-153 0 ${-strip} 0Z`;
  return (
    <svg
      className="soft-section"
      viewBox="-315 -124 660 330"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-felt`} x2="0.04" y2="1">
          <stop stopColor="#bfa88b" />
          <stop offset=".04" stopColor="#f8efdb" />
          <stop offset=".22" stopColor="#fffae9" />
          <stop offset=".64" stopColor="#eddfc7" />
          <stop offset="1" stopColor="#ad8c68" />
        </linearGradient>
        <linearGradient id={`${id}-wood`}>
          <stop stopColor="#936138" />
          <stop offset=".19" stopColor="#dfac72" />
          <stop offset=".74" stopColor="#ecbd89" />
          <stop offset="1" stopColor="#b67b45" />
        </linearGradient>
        <linearGradient id={`${id}-mark`} x2="0" y2="1">
          <stop stopColor="#755439" />
          <stop offset=".3" stopColor="#916440" />
          <stop offset="1" stopColor="#9b6433" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-steel`} x1="0" x2=".8" y1=".1" y2=".9">
          <stop stopColor="#303a3e" />
          <stop offset=".17" stopColor="#879192" />
          <stop offset=".34" stopColor="#fafdf7" />
          <stop offset=".49" stopColor="#b1b8b8" />
          <stop offset=".82" stopColor="#465258" />
          <stop offset="1" stopColor="#d9e3df" />
        </linearGradient>
        <linearGradient id={`${id}-copper`} x1="0" x2=".8" y1=".1" y2=".9">
          <stop stopColor="#713719" />
          <stop offset=".18" stopColor="#c98046" />
          <stop offset=".34" stopColor="#ffe2af" />
          <stop offset=".55" stopColor="#c8733e" />
          <stop offset=".86" stopColor="#753819" />
          <stop offset="1" stopColor="#f1af72" />
        </linearGradient>
        <pattern
          id={`${id}-fibre`}
          width="27"
          height="21"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 4l10-3m-7 7 8-2m-5 5 7-2m11-6-10 4m5 7 5-2m-9 5-11 2m20-1-5 1M9 10l10 2m-17 1 4 2"
            stroke="#604128"
            opacity=".22"
            strokeWidth=".8"
          />
          <path
            d="M0 3l8-2m-3 7 7-2m-1 5 8-2m6-4-10 4m4 8 7-2m-11 1-10 2"
            stroke="#fff"
            opacity=".54"
            strokeWidth="1.4"
          />
        </pattern>
        <pattern
          id={`${id}-grain`}
          width="32"
          height="86"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M3 0q1 23 0 86m7 0Q6 10 11 0m3 0q-4 32 4 86m9 0q3-42-5-86"
            stroke="#7b4824"
            opacity=".2"
            fill="none"
            strokeWidth="1.3"
          />
        </pattern>
      </defs>
      <path
        d="M0 -111V202M-252 0H280"
        stroke="#b8a589"
        strokeDasharray="5 6"
        strokeWidth="1.45"
        fill="none"
      />
      <g className="fixed-wires">
        {map.wires.map((wire) => (
          <g key={wire.x} transform={`translate(${wire.x * unit} ${-radius})`}>
            <ellipse
              rx={width}
              ry={radius}
              fill={fill(map.wound ? "copper" : "steel")}
              stroke={map.wound ? "#814d2c" : "#373837"}
              strokeWidth={2}
            />
            {map.wound && (
              <ellipse
                rx={(width * map.core) / map.ry}
                ry={map.core * unit}
                fill={fill("steel")}
                stroke="#63391d"
                strokeWidth="2"
              />
            )}
          </g>
        ))}
      </g>
      <g className="soft-head" transform={`translate(${offset} ${gap})`}>
        <path
          d="M-100 117H100L92 220H-92Z"
          stroke="#8d5834"
          strokeWidth="1.5"
          fill={fill("wood")}
        />
        <path d="M-100 117H100L92 220H-92Z" fill={fill("grain")} />
        <path
          d="M-138 108H138L131 124Q130 130 123 130H-123Q-130 130-131 124Z"
          fill="#893633"
          stroke="#652a24"
          strokeWidth="1.6"
        />
        <path
          d={trace}
          fill={fill("felt")}
          stroke="#8f7756"
          strokeWidth="1.8"
        />
        <path d={trace} fill={fill("fibre")} />
        <path d={`M${-strip} 0 H${strip}`} stroke="#775334" strokeWidth={3} />
        {map.wires.map((wire) => (
          <g key={wire.x} transform={`translate(${wire.x * unit} 0)`}>
            <rect
              x="-8"
              width="16"
              height="84"
              fill={fill("mark")}
              opacity=".44"
            />
            <path
              d="M0 0V64"
              stroke="#714325"
              strokeOpacity=".64"
              strokeWidth="4"
              strokeDasharray="10 4"
            />
            <path d="M-8 1H8" stroke="#60412a" strokeWidth="4" />
          </g>
        ))}
      </g>
      {offset > 0 && (
        <g
          transform={`translate(0 ${gap + 94})`}
          stroke="#742422"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        >
          <path d={`M0 -8V8 M0 0 H${offset}l-9 -8 M${offset} 0l-9 8`} />
        </g>
      )}
      {map.wires.map(
        (wire) =>
          wire.touching && (
            <g key={wire.x} transform={`translate(${wire.x * unit} 0)`}>
              <circle
                r="12"
                fill="#fff9ed"
                stroke="var(--accent)"
                strokeWidth="2.4"
              />
              <circle className="soft-hit" r="7" fill="var(--accent)" />
            </g>
          ),
      )}
      <g fill="none" stroke="#805823" strokeWidth="1.7" strokeLinejoin="round">
        <path d={`M-292 -60H-185L${left - width - 4} ${-radius}`} />
        <path d={`M-292 ${gap + 109}H-190L${mark} ${gap + 41}`} />
        <circle cx={mark} cy={gap + 41} r="3.2" fill="#805823" />
        <path d={`M323 ${gap + 63}H243L${offset + 128} ${gap + 46}`} />
        <circle cx={offset + 128} cy={gap + 46} r="3.2" fill="#805823" />
      </g>
      <g className="soft-labels" fill="#49382a" fontSize="21" fontWeight="540">
        <text x="-292" y="-71">
          {map.wires.length === 1 ? "Corde" : "Cordes"}
        </text>
        <text x="-292" y={gap + 96}>
          Trace
        </text>
        <text x="323" y={gap + 51} textAnchor="end">
          Feutre
        </text>
      </g>
      {!map.wires[0].reachable && (
        <g
          className="soft-labels"
          fill="var(--accent)"
          fontSize="21"
          fontWeight="630"
        >
          <text x={left} y="-89" textAnchor="middle">
            Évitée
          </text>
          <path
            d={`M${left} -79V${-2 * radius - 8}`}
            stroke="var(--accent)"
            strokeDasharray="4 4"
            strokeWidth="2"
          />
        </g>
      )}
    </svg>
  );
}

function caption(map: Contact, { down, instant }: SoftPose) {
  if (instant === "repos")
    return "Le marteau est sous les cordes. Changez la position de la pédale puis choisissez « Frappe ».";
  if (instant === "rebond")
    return "La touche reste enfoncée, mais le feutre a déjà quitté les cordes.";
  if (!down)
    return map.wires.length === 1
      ? "Le marteau frappe la corde au centre du feutre. Enfoncez la pédale pour comparer."
      : "Chaque corde rencontre sa trace habituelle dans le feutre. Enfoncez la pédale pour comparer.";
  if (map.wires.length === 1)
    return "L’unique corde reste frappée. Elle rencontre le feutre à gauche de sa trace habituelle.";
  if (map.atStrike === 2 && map.wires.length === 2)
    return "Ici, les deux cordes changent de zone sur le feutre. Un autre réglage peut en laisser une de côté.";
  return "Le marteau évite la corde de gauche. Les deux autres touchent le feutre entre les traces habituelles.";
}

export function SoftPedal({ v, n, open }: Desk) {
  const pose = n.shift;
  const { instant, down } = pose;
  const map = contactMap(pose);
  const title =
    instant === "frappe"
      ? map.count === 1
        ? "Une corde frappée"
        : map.count === 2
          ? "Deux cordes frappées"
          : "Trois cordes frappées"
      : instant === "repos"
        ? "Marteau au repos"
        : "Le marteau rebondit";
  return (
    <>
      <fieldset className="soft-notes" aria-label="Choisir la note">
        {examples.map((note, i) => {
          const current = contactMap({ ...pose, key: note.id });
          const count = current.wires.length;
          return (
            <button
              type="button"
              key={note.id}
              data-note={note.id}
              aria-keyshortcuts={n.shortcuts ? String(i + 1) : undefined}
              aria-pressed={pose.key === note.id}
              onClick={() => v.editShift({ key: note.id })}
            >
              <b>{note.name}</b>
              <span>
                {count} {count === 1 ? "corde" : "cordes"}
              </span>
            </button>
          );
        })}
      </fieldset>
      <figure
        className="contact-plate"
        data-instant={instant}
        data-count={map.count}
        data-shift={down}
      >
        <div className="soft-meta">
          <span>Coupe de face · {map.note.name}</span>
          <span>
            {map.count} {map.count > 1 ? "contacts" : "contact"} sur{" "}
            {map.wires.length}
          </span>
        </div>
        <Section map={map} instant={instant} />
        <figcaption className="soft-legend">
          <span>Trace habituelle</span>
          <span>Point de contact</span>
        </figcaption>
      </figure>
      <div className="soft-play">
        <button
          type="button"
          className="soft-foot"
          aria-label="Pédale gauche"
          aria-keyshortcuts={n.shortcuts ? "P" : undefined}
          aria-pressed={down}
          onClick={() => v.editShift({ down: !down })}
        >
          <Lyre down={down} />
          <span>
            Pédale gauche <b>{down ? "Enfoncée" : "Relevée"}</b>
          </span>
          {n.shortcuts && <kbd>P</kbd>}
        </button>
        <fieldset
          aria-label="Instant du geste"
          className="soft-times"
          aria-keyshortcuts={n.shortcuts ? "K" : undefined}
        >
          {(Object.keys(instants) as SoftPose["instant"][]).map((at) => (
            <button
              type="button"
              data-instant={at}
              key={at}
              aria-pressed={at === instant}
              onClick={() => v.editShift({ instant: at })}
            >
              {instants[at]}
            </button>
          ))}
        </fieldset>
      </div>
      <div className="soft-outcome" role="status" aria-atomic="true">
        <span className="visually-hidden">
          {map.note.name}, pédale {down ? "enfoncée" : "relevée"}.{" "}
        </span>
        <h2>{title}</h2>
        <p>{caption(map, pose)}</p>
      </div>
      <div className="soft-context">
        <Action map={map} instant={instant} />
        <div>
          <h2>Un déplacement latéral</h2>
          <p>
            Sur ce piano à queue, la pédale gauche décale le clavier et la
            mécanique vers la droite. Les cordes restent en place.
          </p>
        </div>
        <div>
          <p>
            Le changement de zone du feutre peut modifier le timbre. Sans prises
            appariées, cette coupe reste silencieuse.
          </p>
          <button
            type="button"
            className="measure-link"
            aria-haspopup="dialog"
            onClick={() => open("sources")}
          >
            <Info aria-hidden="true" />
            Schéma et limites du modèle
          </button>
        </div>
      </div>
    </>
  );
}

export function SoftSources() {
  return (
    <>
      <h3>
        Pédale douce · <i>una corda</i>
      </h3>
      <p>
        <strong>Mécanisme.</strong> Le pianiste voit le clavier et la mécanique
        glisser ensemble vers la droite sur le piano à queue décrit par{" "}
        <a
          href="https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/"
          target="_blank"
          rel="noreferrer"
        >
          Yamaha
        </a>
        . La frappe sollicite une autre zone du feutre, parfois moins tassée.
        Sur le piano droit décrit, la pédale rapproche les marteaux des cordes.
      </p>
      <p>
        <strong>Calcul dans la coupe.</strong> Le modèle D fournit la position
        et le diamètre des cordes à la ligne de frappe. Le marteau les atteint
        si leur axe se projette sur la bande de feutre, à l’instant de la frappe
        (t = 0). Au repos et au rebond, le marteau est séparé des cordes.
      </p>
      <p>
        <strong>Choix illustratifs.</strong> La bande plane mesure{" "}
        {(2 * halfStrip).toLocaleString("fr-FR")} mm dans le dessin. Le décalage
        de {travel.toLocaleString("fr-FR")} mm correspond à la moitié de l’écart
        entre les fils du Do4. La course verticale est comprimée. Les traces et
        le décalage de la rangée sont agrandis. On compare deux frappes arrêtées
        au même instant. Le marteau ne glisse pas sur les cordes.
      </p>
      <p>
        Pour les groupes de trois, le{" "}
        <a
          href="https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=27"
          target="_blank"
          rel="noreferrer"
        >
          manuel Kawai, §§ 6 et 24
        </a>{" "}
        décrit deux contacts entre les marques habituelles. La corde de gauche
        est évitée. Les dimensions de cette coupe sont des hypothèses du projet.
      </p>
      <p>
        Le Do3 conserve ses deux contacts ici.{" "}
        <a
          href="https://doi.org/10.1088/1742-6596/2909/1/012036"
          target="_blank"
          rel="noreferrer"
        >
          Miranda Valiente et coll. (2024), fig. 4–6
        </a>{" "}
        modélisent une corde frappée sur deux pour un Do2. Une corde évitée peut
        vibrer par couplage. Cette coupe ne calcule ni les forces, ni la
        vibration, ni le son.
      </p>
      <p>
        Le Do3 du modèle D est en acier nu. Celui de l’Estonia-Minion dans « Du
        grave à l’aigu » est filé. Les prises du Yamaha C5 ne documentent pas
        une paire de frappes avec et sans pédale douce. Aucune écoute dans cette
        vue.
      </p>
    </>
  );
}
