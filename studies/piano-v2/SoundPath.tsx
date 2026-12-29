import { openPedal } from "./Catalogue";
import { inSection, measuring } from "./radiation-state";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  type PointerEvent,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { eventAt, stops, trail, type Stop } from "./trail";
import type { Visit } from "./visit";
import { clamp, phases } from "./regulation";
import { fromPosition, position } from "./course";

// Keep the gesture scrub available on the drawing. The four markers
// and the cycle slider have their own semantics, including on touch.
export function useScrub(v: Visit) {
  const drag = useRef<{ pointer: number; start: number; step: number } | null>(
    null,
  );
  return {
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      if (
        v.nav.sustain ||
        !e.isPrimary ||
        e.button !== 0 ||
        (e.target instanceof Element && e.target.closest("button, input"))
      )
        return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = {
        pointer: e.pointerId,
        start: e.clientX,
        step: position(v.clock.p),
      };
      if (v.clock.live) v.clock.pause();
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      const s = drag.current;
      if (!s || s.pointer !== e.pointerId) return;
      const delta = (7 * (e.clientX - s.start)) / e.currentTarget.clientWidth;
      void v.go(fromPosition(clamp(s.step + delta, 0, 7)));
    },
    onLostPointerCapture() {
      drag.current = null;
    },
  };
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

const detail = {
  cordes: {
    title: "Les trois cordes",
    text: "Après le rebond du marteau, les trois cordes du Do4 oscillent. Elles exercent une force variable sur le chevalet, au point d’appui A.",
  },
  chevalet: {
    title: "Le chevalet de table",
    text: "Les cordes restent en appui sur le bois. Le chevalet transmet leur effort à la table sur laquelle il est collé.",
  },
  table: {
    title: "La table d’harmonie",
    text: "La table fléchit autour du chevalet. Sa grande surface met bien plus d’air en mouvement que les cordes seules.",
  },
  air: {
    title: "Du bois à l’air",
    text: "La table fait vibrer l’air voisin. Le point cerclé oscille sur place. Les rangées se resserrent tour à tour, la variation de pression se propage.",
  },
  micros: {
    title: "Deux micros, un même Do4",
    text: "Pour un même Do4, deux micros voisins peuvent capter des mélanges de fréquences différents. Ici, les micros sont tout près du piano.",
  },
  frappes: {
    title: "Deux forces de frappe",
    text: "La couleur du Do4 change avec la frappe. Pour comparer les fréquences qui ressortent, les chercheurs ramènent chaque nuance à son propre maximum.",
  },
};

export function SoundNotice({ v, stop }: { v: Visit; stop: Stop }) {
  const i = stops.indexOf(stop);
  const study = measuring(v.nav);
  const item = inSection(v.nav)
    ? detail[v.nav.survey ?? v.nav.radiation]
    : trail[stop];
  const c = v.clock;
  const status = useSyncExternalStore(c.subscribe, () =>
    c.state === "step" && c.p > 0 ? `Vue fixe · ${eventAt(c.p)}` : eventAt(c.p),
  );
  const next = stops[i + 1];
  const idle = useSyncExternalStore(c.subscribe, () => !c.live);
  const showRebound =
    idle && stop === "marteau" && (c.p <= phases.strike || c.p === 1);
  const showRelease =
    idle && stop === "etouffoir" && c.p > phases.strike && c.p < phases.damped;
  return (
    <aside className="notice sound-note" aria-label="Trajet du Do4">
      <div className="chapter">
        {study ? (
          <div className="rad-method">
            <b>Do4 · Yamaha C7 Disklavier</b>
            <span>Couvercle retiré · 32 micros</span>
            <span>Vélocités MIDI · 15, 60 et 127</span>
          </div>
        ) : stop === "cordes" ? (
          <Unison v={v} />
        ) : (
          <Locator stop={stop} />
        )}
        <div
          className="prose"
          aria-live={study ? "off" : "polite"}
          aria-atomic="true"
        >
          <h2>{item.title}</h2>
          <p>{item.text}</p>
          {stop === "etouffoir" && (
            <button
              type="button"
              className="question"
              onClick={() => openPedal(v, "forte")}
            >
              Essayer la pédale forte <ArrowRight aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <div className="route-state" role="status">
        <span aria-hidden="true" />{" "}
        {study ? "Mesure en studio · sans écoute" : status}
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

export function Support() {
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
          stroke={red}
          strokeWidth="4"
          fill="none"
        />
        <path
          d="M237 223H329L391 181"
          stroke={ink}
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
        <text x="14" y="332" fill={red}>
          Chevalet de table
        </text>
        <text x="430" y="323" fill={ink}>
          Table d’harmonie
        </text>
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
