import { useEffect, useRef, useState } from "react";
import { fmt, type Note, notes, profile, ideal } from "./scale";
import piano from "../../docs/piano-v2/assets/D/photod-top.png?piano-thumbnail";

const routes = [
  [
    181,
    249,
    81,
    180,
    "Grave",
    "Une corde passe au-dessus des autres vers le chevalet des graves. La0 a une couche de cuivre sur ce modèle D, deux sur l’Estonia-Minion.",
  ],
  [
    271,
    200,
    105,
    261,
    "Médium",
    "Sur ce modèle D, Do3 est représenté en acier nu. Sur l’Estonia-Minion, les deux cordes sont filées.",
  ],
  [
    364,
    330,
    174,
    357,
    "Aigu",
    "Les trois cordes de La5 sont en acier nu sur les deux pianos. Le chevalet est proche du clavier.",
  ],
] as const;
export function MapView({
  active,
  select,
  compare,
}: {
  active: Note;
  select: (n: Note) => void;
  compare: () => void;
}) {
  const index = notes.indexOf(active);
  return (
    <section className="map">
      <svg
        viewBox="117 12 386 364"
        role="img"
        aria-label="Modèle D vu du dessus. Clavier en bas, grave à gauche croisant le médium, aigu à droite."
      >
        <image href={piano} width="620" height="387.5" />
        {[1, 2, 0].map((i) => {
          const [x, b, y, k] = routes[i];
          const color = i === index ? "#952a1b" : "#383027";
          return (
            <g key={notes[i].id}>
              <path
                d={`M${k} 333L${x} 260`}
                stroke="white"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
              {[7, 3].map((w) => (
                <path
                  key={w}
                  d={`M${x} 260L${b} ${y}`}
                  stroke={w === 7 ? "#fff7e2" : color}
                  strokeLinecap="round"
                  strokeWidth={w}
                />
              ))}
              <circle cx={k} cy="340" r="5" stroke="white" fill={color} />
              <rect
                x={b - 22}
                y={y - 22}
                width="44"
                height="23"
                rx="6"
                fill={color}
              />
              <text
                x={b}
                y={y - 6}
                textAnchor="middle"
                fill="white"
                fontSize="14"
              >
                {notes[i].name}
              </text>
            </g>
          );
        })}
      </svg>
      <div>
        <h2>Du clavier au chevalet</h2>
        <p>Modèle D · Vue du dessus. Suivez chaque touche jusqu’au chevalet.</p>
        <div className="choices">
          {notes.map((n) => (
            <button
              type="button"
              key={n.id}
              aria-pressed={active === n}
              onClick={() => select(n)}
            >
              {n.name}
            </button>
          ))}
        </div>
        <p>
          <strong>{routes[index][4]} · </strong>
          {routes[index][5]}
        </p>
        <p className="caption">
          Trajets schématiques. Les dimensions de l’Estonia-Minion ne
          s’appliquent pas à ce piano.
        </p>
        <button type="button" className="accent" onClick={compare}>
          Comparer sur l’Estonia-Minion
        </button>
      </div>
    </section>
  );
}
export function StringView({ mass, still }: { mass: number; still: boolean }) {
  const path = useRef<SVGPathElement>(null);
  const [play, set] = useState(false),
    previous = useRef(mass);
  const [reduced, reduce] = useState(
    matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const time = useRef(0);
  useEffect(() => {
    const pref = matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
      set(false);
      reduce(pref.matches);
    };
    window.addEventListener("blur", stop);
    window.addEventListener("piano:quiet", stop);
    document.addEventListener("visibilitychange", stop);
    pref.addEventListener("change", stop);
    return () => {
      window.removeEventListener("blur", stop);
      window.removeEventListener("piano:quiet", stop);
      document.removeEventListener("visibilitychange", stop);
      pref.removeEventListener("change", stop);
    };
  }, []);
  useEffect(() => {
    if (previous.current !== mass) {
      time.current = 0;
      previous.current = mass;
    }
    let id = 0;
    const start = performance.now() - 1000 * time.current;
    function draw(now: number) {
      time.current = Math.max(0, (now - start) / 1000);
      path.current?.setAttribute("d", profile(ideal(mass), time.current));
      if (play && time.current < 8) id = requestAnimationFrame(draw);
      else if (play) {
        time.current = 0;
        set(false);
      }
    }
    draw(start + time.current * 1000);
    return () => cancelAnimationFrame(id);
  }, [mass, play]);
  return (
    <div className="model">
      <svg
        viewBox="0 0 420 64"
        role="img"
        aria-label="Corde idéale entre deux points fixes, mode fondamental amplifié"
      >
        <path d="M10 32H410" stroke="#998363" strokeDasharray="4 4" />
        <path ref={path} fill="none" stroke="#95382c" strokeWidth="3" />
        {[10, 410].map((x) => (
          <circle key={x} cx={x} cy="32" r="6" />
        ))}
      </svg>
      <button
        type="button"
        className="accent"
        onClick={() => {
          if (!reduced && !still) set(!play);
          else {
            time.current += 0.05;
            path.current?.setAttribute("d", profile(ideal(mass), time.current));
          }
        }}
      >
        {reduced || still
          ? "Avancer de 0,05 s"
          : play
            ? "Pause"
            : "Faire vibrer"}
      </button>{" "}
      <small>
        1 cycle en {fmt(220 / ideal(mass), 2)} s à l’écran · ralenti ×220
      </small>
    </div>
  );
}
