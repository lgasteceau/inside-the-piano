import { ArrowLeft, ArrowRight } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import type { Desk } from "./Controls";
import { eventAt, stops, trail, type Stop } from "./trail";
import type { Visit } from "./visit";
import { phases } from "./regulation";

export function Courses({ v, n }: Desk) {
  return (
    <label className="courses">
      Parcours
      <select
        aria-label="Parcours du Do4"
        value={n.sustain ? "pedale" : n.after ? "apres" : "geste"}
        onChange={(e) =>
          e.target.value === "pedale"
            ? v.choosePedal()
            : v.chooseCourse(e.target.value === "apres")
        }
      >
        <option value="geste">Le geste</option>
        <option value="apres">Après la frappe</option>
        <option value="pedale">Pédale forte</option>
      </select>
    </label>
  );
}
export function TrailButtons({ v, stop }: { v: Visit; stop: Stop }) {
  return (
    <div className="choices itinerary">
      {stops.map((k) => (
        <button
          type="button"
          key={k}
          data-stop={k}
          aria-pressed={stop === k}
          onClick={() => v.follow(k)}
        >
          {trail[k].name}
        </button>
      ))}
    </div>
  );
}

export function SoundNotice({ v, stop }: { v: Visit; stop: Stop }) {
  const i = stops.indexOf(stop);
  const item = trail[stop];
  const c = v.clock;
  const status = useSyncExternalStore(c.subscribe, () => eventAt(c.p));
  const next = stops[i + 1];
  const idle = useSyncExternalStore(c.subscribe, () => !c.live);
  const showRebound =
    idle && stop === "marteau" && (c.p <= phases.strike || c.p === 1);
  const showRelease =
    idle && stop === "etouffoir" && c.p > phases.strike && c.p < phases.damped;
  return (
    <aside className="notice sound-note" aria-label="Trajet du Do4">
      <div className="chapter">
        {stop === "cordes" ? <Unison v={v} /> : <Locator stop={stop} />}
        <div className="prose" aria-live="polite">
          <h2>{item.title}</h2>
          <p>{item.text}</p>
          {stop === "etouffoir" && (
            <button
              type="button"
              className="question"
              onClick={() => v.choosePedal()}
            >
              Et si la pédale forte restait enfoncée au relâchement ? →
            </button>
          )}
        </div>
      </div>
      <div className="route-state" role="status">
        <span aria-hidden="true" /> {status}
      </div>
      <div className="walk">
        <button
          type="button"
          disabled={!i}
          aria-label="Point précédent"
          onClick={() => v.follow(stops[i - 1])}
        >
          <ArrowLeft />
        </button>
        <button
          className="cta"
          type="button"
          onClick={() => {
            if (showRebound) void v.go(phases.rebound);
            else if (showRelease) v.play(false, true);
            else v.follow(next ?? "marteau");
          }}
        >
          {showRebound
            ? "Voir le rebond"
            : showRelease
              ? "Suivre le relâchement"
              : next
                ? [
                    "Suivre les cordes",
                    "Trouver l’appui",
                    "De la table à l’air",
                    "Revenir à l’étouffoir",
                  ][i]
                : "Retour au marteau"}{" "}
          <ArrowRight />
        </button>
      </div>
    </aside>
  );
}

// Side elevation for orientation only. The five sites are spatial, not temporal.
function Locator({ stop }: { stop: Stop }) {
  const x = {
    marteau: 100,
    cordes: 191,
    chevalet: 282,
    table: 243,
    etouffoir: 131,
  }[stop];
  return (
    <svg className="locator" viewBox="0 0 360 112" aria-hidden="true">
      <g
        stroke="#85603e"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="#ead1a5"
      >
        <path d="M12 91H155L186 82V92L156 100H12Z" />
        <path d="M58 107L66 100L74 107Z M146 90V73H152V90Z" />
        <path d="M119 73L168 60L173 65L128 80Z M121 76L125 51L132 51L130 74Z" />
        <path d="M170 58L99 45L98 50L170 63Z" />
        <path d="M95 50Q82 22 101 26Q113 28 106 51Z" fill="#fffdf7" />
        <path d="M120 11h24l-4 9h-16Z" fill="#9e7d63" />
        <path d="M159 31H348V37H159Z M272 31V19H293V31Z" />
        <path d="M67 22L272 19H293L346 28" fill="none" stroke="#424444" />
        <path d="M270 47Q248 62 226 47M281 56Q248 80 215 56" fill="none" />
      </g>
      <rect
        x={x - 24}
        y={stop === "table" ? 22 : 2}
        width="48"
        height={stop === "table" ? 52 : 55}
        fill="#b5392410"
        stroke="#9e3026"
        strokeWidth="1.6"
      />
      <path d={`M${x} ${stop === "table" ? 74 : 57}v9`} stroke="#9e3026" />
    </svg>
  );
}

export function Support({ v, stop }: { v: Visit; stop: Stop }) {
  const c = v.clock;
  const free = useSyncExternalStore(
    c.subscribe,
    () => c.p > phases.strike && c.p < phases.damped,
  );
  const air = stop === "table";
  const red = "#982e25",
    ink = "#483328";
  return (
    <svg
      role="img"
      aria-label="Coupe schématique du Do4. Les trois cordes appuient sur le chevalet de table, collé à la table d’harmonie. La table vibrante met l’air en mouvement."
      className="support"
      viewBox="0 0 640 370"
    >
      <defs>
        <linearGradient id="spruce" x2="0.22" y2="1">
          <stop stopColor="#edd39f" />
          <stop offset="1" stopColor="#fcefd0" />
        </linearGradient>
        <linearGradient id="maple" x2="1" y2="0">
          <stop stopColor="#bb7f4e" />
          <stop offset=".48" stopColor="#e9b579" />
          <stop offset="1" stopColor="#c88a56" />
        </linearGradient>
        <pattern
          id="grain"
          width="119"
          height="14"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-6)"
        >
          <path
            d="M0 2Q35 1 66 3T119 2M0 7Q56 5 119 7M0 11H119"
            stroke="#815227"
            opacity=".34"
            fill="none"
            strokeWidth=".8"
          />
        </pattern>
        <pattern
          id="edge"
          width="7"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(32)"
        >
          <path d="M0 0V9" stroke="#7f522a" strokeWidth="1.3" />
        </pattern>
      </defs>
      <g stroke="#664630" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M32 237L107 186H605L532 237Z" fill="url(#spruce)" />
        <path
          d="M32 237L107 186H605L532 237Z"
          fill="url(#grain)"
          stroke="none"
        />
        <path d="M32 237H532V264H32Z" fill="#e1ae6d" />
        <path d="M32 237H532V264H32Z" fill="url(#edge)" />
        <path d="M532 237L605 186V213L532 264Z" fill="#bd804e" />
        <path
          d="M236 229H344L416 182H308Z"
          fill="#693a1c"
          opacity=".2"
          stroke="none"
        />
        <path d="M237 223L251 155L313 155L329 223Z" fill="url(#maple)" />
        <path d="M237 223L251 155L313 155L329 223Z" fill="url(#grain)" />
        <path d="M313 155L375 113L391 181L329 223Z" fill="#a96c3e" />
        <path d="M251 155L313 155L375 113H313Z" fill="#f3cc94" />
        <path
          d="M251 155H313L375 113"
          stroke={air ? ink : red}
          strokeWidth="4"
          fill="none"
        />
        <path
          d="M237 223H329L391 181"
          stroke={air ? red : ink}
          strokeWidth="4"
          fill="none"
        />
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${i * 22},${-i * 15})`}>
          <path
            d="M38 138L260 148H324L542 175"
            fill="none"
            stroke="#483c33"
            strokeWidth="4"
          />
          <path
            d="M38 137L260 147H324L542 174"
            fill="none"
            stroke="#eee5cd"
            strokeWidth="1.4"
          />
          <path
            d="M271 148l-5 -19m47 19 5 -19"
            stroke="#5b4b3b"
            strokeWidth="6"
          />
          <path
            d="M270 146l-5 -17m47 17 5 -17"
            stroke="#cca966"
            strokeWidth="2"
          />
        </g>
      ))}
      {air && free && (
        <g stroke={red} strokeWidth="2.4" fill="none">
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M${219 - i * 30} ${276 + i * 13}q${66 + i * 30} ${32 + i * 13} ${132 + i * 60} 0`}
              opacity={1 - i * 0.22}
            />
          ))}
        </g>
      )}
      <g stroke={ink} strokeWidth="1.4" fill="none">
        <path d="M104 78V101L146 128M339 54V83L307 133M457 298L415 251M144 309L249 192" />
      </g>
      {[
        [146, 128],
        [307, 133],
        [415, 251],
        [249, 192],
      ].map(([x, y]) => (
        <circle
          key={x}
          cx={x}
          cy={y}
          r={5}
          fill={red}
          stroke="#fff9ee"
          strokeWidth="2"
        />
      ))}
      <g fontSize="21" fontWeight="590" fill={ink}>
        <text x="34" y="68">
          Do4 · 3 cordes
        </text>
        <text x="339" y="43" textAnchor="middle" fill={red}>
          A · Point d’appui
        </text>
        <text x="14" y="332" fill={air ? ink : red}>
          Chevalet de table
        </text>
        <text x="430" y="323" fill={air ? red : ink}>
          Table d’harmonie
        </text>
        {air && (
          <text x="286" y="355" textAnchor="middle" fill={red}>
            Air
          </text>
        )}
      </g>
    </svg>
  );
}

// A magnified reading aid. The dashed equilibrium stays fixed when replaying
// the illustration. Neither the audio clock nor the physical rig is looped.
function Unison({ v }: { v: Visit }) {
  const c = v.clock;
  const free = useSyncExternalStore(
    c.subscribe,
    () => c.p > phases.strike && c.p < phases.damped,
  );
  const live = useSyncExternalStore(c.subscribe, () => c.live);
  const [take, replay] = useState(0);
  return (
    <div className="unison">
      <svg
        viewBox="0 0 310 96"
        role="img"
        aria-label={
          free
            ? "Trois cordes en vibration, position de repos en pointillés"
            : "Trois cordes au repos"
        }
      >
        <g fill="none" strokeWidth="2" key={take}>
          {[16, 48, 80].map((y) => (
            <g key={y} transform={`translate(0 ${y})`}>
              <path
                d="M6 0H304"
                stroke="#675646"
                strokeDasharray={free ? "4 4" : undefined}
              />
              {free && (
                <path
                  className={
                    c.reduced || v.nav.setup === "still" ? "" : "oscillate"
                  }
                  d="M6 0 Q155 -24 304 0"
                  stroke="#992d22"
                  strokeWidth="2.8"
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </g>
          ))}
        </g>
      </svg>
      <div>
        <span>{free ? "┄ Repos" : "Au repos"}</span>
        <button
          type="button"
          className="link"
          disabled={(!free && live) || (free && c.reduced)}
          onClick={() => {
            if (!free) void v.go(phases.held);
            replay((x) => x + 1);
          }}
        >
          {free
            ? c.reduced
              ? "Vibration figée"
              : "Revoir la vibration"
            : "Voir la vibration"}
        </button>
      </div>
    </div>
  );
}
