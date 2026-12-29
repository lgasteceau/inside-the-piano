import type { Nav, Visit } from "./visit";
import { useState, useEffect, useSyncExternalStore } from "react";
import { Pause, Play, StepForward } from "lucide-react";
import { useScrub } from "./SoundPath";
import { phases } from "./regulation";
import { sites, type Survey, type Site } from "./radiation-state";
import { sectionAt, survey } from "./radiation-model";
import "./radiation.css";

type Scene = { v: Visit; n: Nav };
const markers = {
  cordes: ["Cordes", 117, 41],
  chevalet: ["Chevalet", 499, 41],
  table: ["Table", 604, 326],
  air: ["Air", 87, 326],
} as const;

function Section({ site, turn }: { site: Site; turn: number | null }) {
  const { lift, face, top, wire, midWire, air } = sectionAt(turn);
  const gold = "#90572d",
    wine = "#982f27",
    teal = "#176967";
  const leaders = {
    cordes: [156, midWire, "M117 41V82"],
    chevalet: [355, 113 + lift, "M499 41V70H414"],
    table: [521, 228 + lift * 0.42, "M604 326V284"],
    air: [192, air[5].y, "M87 326V282H139"],
  } as const;
  return (
    <svg
      viewBox="0 0 720 380"
      role="img"
      aria-label="Coupe du Do4. Trois cordes sur le chevalet A, collé à la table d’harmonie. Les points figurent l’air sous la table. Le point cerclé oscille autour d’une position fixe."
    >
      <defs>
        <linearGradient id="rad-wood" x2="0.28" y2="1">
          <stop stopColor="#e0b778" />
          <stop offset="0.3" stopColor="#f9dda4" />
          <stop offset="1" stopColor="#f3ce8d" />
        </linearGradient>
        <linearGradient id="rad-bridge">
          <stop stopColor="#9b5b2f" />
          <stop offset="0.12" stopColor="#d49554" />
          <stop offset="0.64" stopColor="#f1c48b" />
          <stop offset="1" stopColor="#d6924c" />
        </linearGradient>
        <linearGradient id="rad-pin">
          <stop stopColor="#594130" />
          <stop offset=".37" stopColor="#fdedb4" />
          <stop offset="1" stopColor="#8c613d" />
        </linearGradient>
        <pattern
          id="rad-grain"
          width="166"
          height="13"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-4)"
        >
          <path
            d="M0 2C70 -1 60 5 166 2M0 6C70 4 120 8 166 6M0 9H166M0 12Q65 10 166 12"
            stroke="#92592f"
            strokeWidth=".8"
            fill="none"
            opacity=".46"
          />
        </pattern>
        <pattern
          id="rad-edge"
          width="6"
          height="12"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(32)"
        >
          <path d="M0 0V12" stroke="#88542d" strokeWidth="1.25" />
        </pattern>
      </defs>

      <g
        fill="none"
        stroke={teal}
        strokeLinecap="round"
        opacity={site === "air" ? 1 : 0.64}
      >
        {air.map(({ rest, y }, i) => (
          <path
            key={rest}
            d={`M164 ${y}h329`}
            opacity={0.88 - i * 0.047}
            strokeDasharray=".12 13.88"
            strokeWidth="4.3"
          />
        ))}
        <path d="M192 289v32" strokeDasharray="2 4" strokeWidth="1.6" />
        {turn !== null && (
          <path d="M516 264v76m-6 -7 6 8 6 -8" strokeWidth="2.4" />
        )}
      </g>

      <g stroke="#684329" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M616 218l76 -49v20l-76 49Z" fill="#b9783f" />
        <path d={top} fill="url(#rad-wood)" />
        <path d={top} fill="url(#rad-grain)" stroke="none" />
        <path d={face} fill="#d39a56" />
        <path
          d={face}
          fill="url(#rad-edge)"
          stroke={site === "table" ? wine : "#714721"}
          strokeWidth={site === "table" ? 3.4 : 1.6}
        />
        {turn !== null && (
          <path
            d="M103 238H562"
            fill="none"
            strokeDasharray="6 6"
            strokeWidth="1.7"
            stroke="#683e28"
          />
        )}
        <g transform={`translate(0 ${lift})`} data-bearing="">
          <path
            d="M248 214H418L475 177H310Z"
            stroke="none"
            fill="#9a602b"
            opacity=".31"
          />
          <path d="M268 208L284 126H368L385 208Z" fill="url(#rad-bridge)" />
          <path d="M268 208L284 126H368L385 208Z" fill="url(#rad-grain)" />
          <path d="M368 126L428 87L445 169L385 208Z" fill="#a56336" />
          <path d="M284 126L344 87H428L368 126Z" fill="#edc184" />
          <path
            d="M268 208H385L445 169"
            fill="none"
            strokeWidth={site === "table" ? 5 : 3}
            stroke={site === "table" ? wine : gold}
          />
          <path
            d="M284 126H368L428 87"
            strokeWidth="4"
            stroke={site === "chevalet" ? wine : gold}
            fill="none"
          />
        </g>
      </g>
      {[2, 1, 0].map((i) => (
        <g key={i} transform={`translate(${i * 20},${-i * 13})`}>
          {turn !== null && (
            <path
              d="M28 142L284 126"
              fill="none"
              stroke="#70604e"
              strokeWidth="1.6"
              strokeDasharray="6 5"
            />
          )}
          <path
            d={wire}
            fill="none"
            stroke={site === "cordes" ? wine : "#453c33"}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path
            d={wire}
            transform="translate(0 -0.75)"
            fill="none"
            stroke={site === "cordes" ? "#ffc3a0" : "#eee5d3"}
            strokeWidth="1.45"
          />
          <g
            transform={`translate(0 ${lift})`}
            stroke="#5b4130"
            strokeWidth="1.2"
            fill="url(#rad-pin)"
          >
            <path d="M296 128l-6 -22q3 -3 7 -2l6 22q-2 3 -7 2Z" />
            <path d="M352 126l6 -22q4 -2 7 2l-6 22q-6 0 -7 -2Z" />
          </g>
        </g>
      ))}
      {sites.map((s) => {
        const [x, y, line] = leaders[s];
        const color = s === site ? wine : "#594939";
        return (
          <g
            key={s}
            stroke={color}
            fill="none"
            strokeWidth={s === site ? 2.3 : 1.5}
          >
            <path data-lead="" d={`${line}L${x} ${y}`} />
            {s === "air" && (
              <circle
                cx={x}
                cy={y}
                r="9"
                stroke={teal}
                strokeWidth="2"
                fill="#fffbf3"
              />
            )}
            <circle
              cx={x}
              cy={y}
              r={s === site ? 6 : 4.5}
              fill={color}
              stroke="#fffaf0"
              strokeWidth="2"
            />
          </g>
        );
      })}
      <text
        x="326"
        y={183 + lift}
        fill="#66331c"
        textAnchor="middle"
        fontFamily="var(--display)"
        fontSize="33"
        fontWeight="600"
      >
        A
      </text>
    </svg>
  );
}

function Artwork({
  v,
  n,
  turn,
  freeze,
}: Scene & { turn: number | null; freeze: () => void }) {
  const scrub = useScrub(v);
  return (
    <div
      className="rad-window"
      {...scrub}
      onPointerDownCapture={(e) => {
        if (e.target instanceof SVGElement) freeze();
      }}
    >
      <div className="rad-plate support">
        <Section turn={turn} site={n.radiation} />
        <fieldset aria-label="Suivre la vibration">
          {sites.map((site, index) => {
            const [name, x, y] = markers[site];
            return (
              <button
                type="button"
                key={site}
                data-site={site}
                aria-pressed={site === n.radiation}
                onClick={() => v.patch({ radiation: site })}
                style={{
                  left: `${(x / 720) * 100}%`,
                  top: `${(y / 380) * 100}%`,
                }}
              >
                <span aria-hidden="true">{index + 1}</span> {name}
              </button>
            );
          })}
        </fieldset>
      </div>
    </div>
  );
}

function cycleLabel(turn: number) {
  const value = Math.round(turn * 100);
  if (value === 0 || value === 100) return "Table au plus bas";
  if (value === 50) return "Table au plus haut";
  return (
    value +
    " % du cycle illustré, la table " +
    (value < 50 ? "monte" : "descend")
  );
}

function Oscillation({ v, n }: Scene) {
  const c = v.clock;
  const free = useSyncExternalStore(
    c.subscribe,
    () => c.p > phases.strike && c.p < phases.damped,
  );
  const busy = useSyncExternalStore(c.subscribe, () => c.live);
  const [turn, setTurn] = useState(0);
  const [reduced, setReduced] = useState(c.reduced);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () =>
      setReduced(n.setup === "still" || (n.setup === "auto" && media.matches));
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [n.setup]);
  const [origin, run] = useState<number | null>(null);
  const running = origin !== null;

  // The animation is a finite reading aid, independent of the audio rate.
  // Show a still on direct links and never re-strike when reading a cycle.
  useEffect(() => {
    const stop = () => run(null);
    window.addEventListener("piano:reduce", stop);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("piano:reduce", stop);
      window.removeEventListener("blur", stop);
    };
  }, []);
  useEffect(() => {
    if (!free) {
      run(null);
      setTurn(0);
    } else if (busy && !c.reduced) run(0);
    else if (c.state === "paused") run(null);
  }, [free, busy, c]);
  useEffect(() => {
    if (origin === null || !free) return;
    if (reduced) {
      run(null);
      return;
    }
    const start = performance.now();
    const initial = origin;
    const advance = (time: number) => {
      const t = Math.max(0, time - start) / 1550;
      if (t >= 2) {
        setTurn(initial);
        run(null);
        return;
      }
      setTurn((initial + t) % 1);
      id = requestAnimationFrame(advance);
    };
    let id = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(id);
  }, [origin, free, reduced]);
  const pose = (t: number) => {
    run(null);
    if (!free) void v.go(phases.held);
    setTurn(t);
  };
  return (
    <>
      <Artwork v={v} n={n} turn={free ? turn : null} freeze={() => run(null)} />
      <div className="rad-cycle">
        <button
          type="button"
          disabled={!free && busy}
          onClick={() => {
            if (running) {
              run(null);
            } else if (reduced) pose(free ? (turn + 0.25) % 1 : 0);
            else {
              if (!free) void v.go(phases.held);
              run(turn);
            }
          }}
        >
          {running ? <Pause /> : reduced ? <StepForward /> : <Play />}
          {running ? "Figer" : reduced ? "Pose suivante" : "Voir vibrer"}
        </button>
        <label>
          <span>Un cycle</span>
          <input
            aria-label="Un cycle de vibration illustré"
            type="range"
            min="0"
            max="100"
            step="1"
            value={free ? Math.round(turn * 100) : 0}
            aria-valuetext={free ? cycleLabel(turn) : "Au repos"}
            disabled={!free && busy}
            onChange={(e) => pose(Number(e.currentTarget.value) / 100)}
          />
        </label>
      </div>
    </>
  );
}

function Apparatus({ pair }: { pair: boolean }) {
  const capsules = pair ? [236, 312] : [274];
  return (
    <svg
      className="rad-rig"
      viewBox="35 0 480 176"
      role="img"
      aria-label={
        pair
          ? "Montage schématique. Deux micros espacés de 5,08 cm, à 5,08 cm au-dessus du haut du piano sans couvercle."
          : "Montage schématique. Un même micro à 5,08 cm au-dessus du haut du piano sans couvercle pour deux frappes, pianissimo et fortissimo."
      }
    >
      <defs>
        <linearGradient id="capsule">
          <stop stopColor="#303d3f" />
          <stop offset=".35" stopColor="#738383" />
          <stop offset=".7" stopColor="#435555" />
          <stop offset="1" stopColor="#233335" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="#246562" strokeWidth="1.6">
        <path d="M75 143H502M165 67H423" strokeDasharray="4 3" />
        <path d="M416 67v76m-5 -70 5 -6 5 6m-10 64 5 6 5 -6" />
        {pair && (
          <path d="M236 80v23m76 -23v23m-76 -7h76m-5 -5 5 5 -5 5m-66 -10 -5 5 5 5" />
        )}
      </g>
      <path
        d="M62 171v-28h18v19h403v-19h18v28"
        fill="#554139"
        stroke="#2b2321"
        strokeWidth="2"
      />
      <path d="M80 162h403" stroke="#c58f42" strokeWidth="5" />
      <path d="M80 157H483" stroke="#795439" strokeWidth="1.5" />
      {capsules.map((x) => (
        <g key={x} transform={`translate(${x} -20)`}>
          <path d="M0 20V29" stroke="#292f2f" strokeWidth="5" />
          <rect x="-7" y="23" width="14" height="10" rx="2" fill="#94642d" />
          <rect
            x="-11"
            y="30"
            width="22"
            height="54"
            rx="4"
            fill="url(#capsule)"
            stroke="#202e32"
          />
          <path
            d="M-11 60H11M-11 64H11M-11 68H11"
            stroke="#acb6b0"
            strokeWidth="2"
          />
          <ellipse cy="84" rx="10" ry="3" fill="#b79965" />
          <circle cy="87" r="4" fill="#176966" stroke="#fffbf3" />
        </g>
      ))}
      <g fontSize="22" fontWeight="600" fill="#155c59">
        {pair ? (
          <text x="274" y="124" textAnchor="middle">
            5,08 cm
          </text>
        ) : (
          <g fontFamily="var(--display)" fontSize="34" fontStyle="italic">
            <text x="190" y="62">
              pp
            </text>
            <text x="317" y="62">
              ff
            </text>
          </g>
        )}
        <text x="428" y="112">
          5,08 cm
        </text>
        <text x="64" y="128" fill="#534d43" fontSize="21">
          Haut du piano
        </text>
      </g>
    </svg>
  );
}

function Findings({ v, kind }: { v: Visit; kind: Survey }) {
  const pair = kind === "micros";
  const data = survey[kind];
  return (
    <section className="rad-study" aria-label="Mesure publiée">
      <fieldset aria-label="Comparaison dans l’étude">
        <button
          type="button"
          data-compare="micros"
          aria-pressed={pair}
          onClick={() => v.readSurvey("micros")}
        >
          Deux micros
        </button>
        <button
          type="button"
          data-compare="frappes"
          aria-pressed={!pair}
          onClick={() => v.readSurvey("frappes")}
        >
          Deux frappes
        </button>
      </fieldset>
      <div className="rad-observation" aria-live="polite" aria-atomic="true">
        <h2>{data.question}</h2>
        <p>{data.comparison}</p>
        <Apparatus pair={pair} />
        <p className="rad-caption">
          Do4 · Yamaha C7 sans couvercle <span>(schéma du montage)</span>
        </p>
        <dl>
          {["Fondamentale", "4ᵉ harmonique"].map((label, i) => (
            <div key={label}>
              <dt>
                {label}
                <span>{i === 0 ? "260,6 Hz" : "≈ 1 042 Hz"}</span>
              </dt>
              <dd>{data.rows[i]}</dd>
            </div>
          ))}
        </dl>
        <p className="rad-cite">
          Roginska et coll. (2013) · fig. {data.source}
        </p>
      </div>
    </section>
  );
}

export function Radiation({ v, n }: Scene) {
  return (
    <section
      className="radiation"
      data-survey={!!n.survey}
      aria-label="Comment la vibration atteint-elle l’air ?"
    >
      <fieldset className="rad-modes" aria-label="Lire le rayonnement">
        <button
          type="button"
          data-schematic=""
          aria-pressed={!n.survey}
          onClick={() => v.readSurvey(null)}
        >
          Schéma amplifié
        </button>
        <button
          type="button"
          data-published=""
          aria-pressed={!!n.survey}
          onClick={() => v.readSurvey(n.survey ?? "micros")}
        >
          Mesure publiée
        </button>
      </fieldset>
      {n.survey ? (
        <Findings v={v} kind={n.survey} />
      ) : (
        <Oscillation v={v} n={n} />
      )}
    </section>
  );
}

export function RadiationSources() {
  return (
    <>
      <h3>Do4 · Mesure publiée</h3>
      <p>
        <a
          href="https://doi.org/10.1121/1.4800047"
          target="_blank"
          rel="noreferrer"
        >
          Roginska, Mathew, Anderson et Case, 2013
        </a>{" "}
        ·{" "}
        <a
          href="https://www.researchgate.net/publication/236662736_High_resolution_radiation_pattern_measurements_of_a_grand_piano_-_The_effect_of_attack_velocity"
          target="_blank"
          rel="noreferrer"
        >
          texte déposé par un auteur
        </a>
        . Proceedings of Meetings on Acoustics, 19, 035006.
      </p>
      <p>
        <strong>Instrument et geste.</strong> Dans le studio James Dolan à New
        York, un Yamaha C7 Disklavier DC7M4Pro sans couvercle joue le Do4. Le
        marteau frappe les cordes sous commande MIDI. Les auteurs utilisent les
        vélocités 15, 60 et 127 pour les nuances très douce, moyenne et très
        forte. Ils étudient les deux premières secondes de chaque note tenue
        trois secondes (tableau 1).
      </p>
      <p>
        <strong>Où est le micro ?</strong> Les 32 capsules sont à 5,08 cm
        au-dessus du haut du piano. Deux capsules voisines sont espacées de 5,08
        cm. Les deux cotes valent deux pouces. La figure 3 situe les relevés.
        Les micros captent le son dans l’air tout près de l’instrument, loin des
        conditions d’un auditeur dans la salle.
      </p>
      <p>
        <strong>Que compare-t-on ?</strong> Les auteurs rapportent chaque nuance
        à son propre niveau efficace maximal. Ils étudient des bandes de 1/12
        d’octave, notamment autour de la fondamentale du Do4 relevée à 260,6 Hz
        et de sa quatrième harmonique, vers 1 042 Hz (fig. 4).
      </p>
      <p>
        À nuance constante, les figures 6a et 6d regroupent les écarts entre
        micros voisins. À position constante, les figures 5a et 5d comparent les
        deux nuances extrêmes. Les 16 dB représentent un écart local entre
        niveaux relatifs. Ce chiffre ne donne ni le volume absolu ni l’effet du
        couvercle.
      </p>
      <h3>Do4 · Schéma amplifié</h3>
      <p>
        <a
          href="https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism002.html"
          target="_blank"
          rel="noreferrer"
        >
          Yamaha · des cordes à la table
        </a>
        . Le chevalet de table transmet la vibration, celui de mécanique
        entraîne le marteau. Le dessin du modèle D amplifie les déplacements et
        ralentit un cycle. Le point A reste solidaire de la table. Le bois peut
        fléchir de bien d’autres façons.
      </p>
      <p>
        La coupe suit l’air sous la table. La face supérieure rayonne aussi. Les
        points illustrent des zones d’air. Leurs allers-retours resserrent et
        desserrent les rangées. La flèche indique le sens de propagation. Le
        dessin ne calcule aucun délai, mode propre ou niveau de pression.
      </p>
      <p>
        Le curseur parcourt une oscillation fictive, indépendamment des huit
        phases du geste. L’écoute à la demande utilise le Do4 du Yamaha C5. Ni
        le fichier audio ni l’illustration ne fournissent de carte acoustique du
        piano.
      </p>
    </>
  );
}
