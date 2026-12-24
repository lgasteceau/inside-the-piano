import { useSyncExternalStore } from "react";
import { Piano, RotateCcw, VolumeX } from "lucide-react";
import type { Desk } from "./Controls";
import type { Playback } from "./clock";
import { phases } from "./regulation";

function usePedal(c: Playback) {
  useSyncExternalStore(c.subscribe, () =>
    [
      c.manual,
      c.keyDown,
      c.live,
      c.pedal,
      !!c.pose.lifter,
      c.state,
      c.comparison,
      c.ringing,
      c.muted,
      c.failed,
      c.p === 1,
    ].join("/"),
  );
}
export function PedalPanel({ v, n }: Desk) {
  const c = v.clock;
  usePedal(c);
  const lift = c.pose.lifter > 0;
  const down = c.keyDown;
  const text = c.failed
    ? "Son indisponible. Rejouez le Do4 pour réessayer."
    : !lift
      ? c.p === 1
        ? "Le feutre revient sur les cordes et amortit leur vibration."
        : "Tenez le Do4, enfoncez la pédale de droite puis relâchez la touche."
      : c.pedal
        ? down
          ? "Les deux commandes lèvent le même étouffoir. Relâchez-en une."
          : c.ringing
            ? "La touche est remontée. La pédale garde les cordes libres, le son décroît."
            : "La pédale lève les étouffoirs. Sans frappe, les cordes restent silencieuses."
        : "La touche seule maintient son étouffoir levé. Levez le doigt pour amortir le son.";
  return (
    <aside className="pedal-panel" aria-label="Expérience avec le Do4">
      <div className="foot-row">
        <button
          className="lyre-view"
          type="button"
          aria-pressed={c.pedal}
          aria-label="Actionner la pédale droite en vue rapprochée"
          onClick={() => c.setPedal(!c.pedal)}
        >
          {n.fallback ? (
            <svg viewBox="0 0 220 100" aria-hidden="true">
              <path d="M22 10H198V46H22Z" fill="#362823" />
              {[50, 110, 170].map((x) => (
                <rect
                  key={x}
                  x={x - 12}
                  y={x === 170 && c.pedal ? 44 : 33}
                  width="24"
                  height="42"
                  rx="8"
                  fill="#bd9149"
                />
              ))}
            </svg>
          ) : (
            <canvas
              ref={(node) => {
                v.api.foot = node;
              }}
              aria-label="Les trois pédales du modèle D"
            />
          )}
          <span aria-hidden="true">↓</span>
        </button>
        <div className="pedal-controls">
          <button
            type="button"
            className="do-key"
            aria-pressed={down}
            aria-keyshortcuts="K"
            onClick={() => c.toggleKey()}
          >
            <Piano />
            {c.manual ? "Relâcher Do4" : "Tenir Do4"}
            <kbd>K</kbd>
          </button>
          <button
            type="button"
            className="do-pedal"
            aria-keyshortcuts="P"
            aria-pressed={c.pedal}
            onClick={() => c.setPedal(!c.pedal)}
          >
            {c.pedal ? "Lever la pédale" : "Pédale forte"}
            <kbd>P</kbd>
          </button>
        </div>
      </div>
      <div className="pedal-caption" role="status">
        <strong>{lift ? "Étouffoir levé" : "Étouffoir posé"}</strong>
        <p>{text}</p>
      </div>
    </aside>
  );
}
export function PedalViews({ v, n }: Desk) {
  const c = v.clock;
  usePedal(c);
  return (
    <div className="cam-bar pedal-views">
      {!n.fallback && (
        <div className="choices">
          {["Étouffoir", "Piano entier"].map((label, i) => (
            <button
              type="button"
              key={label}
              aria-pressed={n.panorama === !!i}
              onClick={() => {
                if (n.panorama === !!i) v.api.send?.("reset");
                else v.patch({ panorama: !!i, loupe: false });
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        title="Retour au repos"
        aria-label="Tout relâcher"
        onClick={() => c.reset()}
      >
        <RotateCcw />
        Repos
      </button>
    </div>
  );
}
export function PedalStatus({ v }: Desk) {
  const c = v.clock;
  usePedal(c);
  return (
    <div className="guide pedal-status">
      {c.muted && <VolumeX />}Touche {c.keyDown ? "enfoncée" : "libre"} · Pédale{" "}
      {c.pedal ? "enfoncée" : "levée"}
    </div>
  );
}
export function Compare({ v }: Desk) {
  const c = v.clock;
  usePedal(c);
  const t = useSyncExternalStore(c.subscribe, () =>
    c.comparison === null
      ? 0
      : c.p < phases.strike
        ? 0
        : c.p === 1 && !c.pedal && c.comparison === true
          ? 1
          : Math.min(1, c.seconds / 2.8),
  );
  return (
    <section
      className="compare-note"
      aria-label="Comparer deux frappes identiques"
    >
      <div className="choices-ab">
        <b>Même frappe, même relâchement</b>
        <div>
          {["Sans pédale", "Avec pédale"].map((title, i) => (
            <button
              key={title}
              type="button"
              aria-pressed={c.comparison === !!i}
              onClick={() => void c.compare(!!i)}
            >
              {title}
            </button>
          ))}
        </div>
      </div>
      <div className="decay">
        <svg
          viewBox="0 0 600 82"
          preserveAspectRatio="none"
          role="img"
          aria-label="Après le relâchement du Do4, la vibration s’amortit vite sans pédale et décroît plus longtemps avec la pédale."
        >
          <path d="M0 74H600M99 2V77" stroke="#ad9374" strokeDasharray="3 4" />
          <path
            d="M0 6 Q50 19 99 27 L117 30 Q126 73 173 74 H600"
            fill="none"
            stroke="#6b5540"
            strokeWidth={c.comparison === false ? 4 : 2.4}
            strokeDasharray="6 4"
          />
          <path
            d="M0 6 Q50 19 99 27 Q308 60 600 67"
            stroke="#982e25"
            fill="none"
            strokeWidth={c.comparison === true ? 4 : 2.4}
          />
          {c.comparison !== null && !c.reduced && (
            <path d={`M${t * 598 + 1} 2v75`} stroke="#372922" strokeWidth="2" />
          )}
        </svg>
        <div>
          <span>Frappe</span>
          <span>Doigt levé</span>
          <span>Temps →</span>
        </div>
      </div>
      <p>
        Décroissance schématique · Do4 échantillonné. Seul son étouffoir est
        animé. Aucune résonance sympathique simulée.
      </p>
    </section>
  );
}
