import { useSyncExternalStore } from "react";
import { Piano, RotateCcw, VolumeX } from "lucide-react";
import type { Desk } from "./Controls";
import { type Playback, comparisonMs, returnAfterStrike } from "./clock";
import levels from "./envelope.json";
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
      <div className="pedal-controls">
        <button
          type="button"
          className="do-key"
          aria-label={c.manual ? "Relâcher Do4" : "Tenir Do4"}
          aria-pressed={down}
          aria-keyshortcuts={n.shortcuts ? "K" : undefined}
          onClick={() => c.toggleKey()}
        >
          <Piano />
          {c.manual ? "Relâcher Do4" : "Tenir Do4"}
          {n.shortcuts && <kbd>K</kbd>}
        </button>
        <button
          type="button"
          className="do-pedal"
          aria-label={c.pedal ? "Lever la pédale forte" : "Pédale forte"}
          aria-keyshortcuts={n.shortcuts ? "P" : undefined}
          aria-pressed={c.pedal}
          onClick={() => c.setPedal(!c.pedal)}
        >
          <span className="lyre-view" aria-hidden="true">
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
          </span>
          {c.pedal ? "Lever la pédale" : "Pédale forte"}
          {n.shortcuts && <kbd>P</kbd>}
        </button>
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
// Levels are precomputed from two takes per condition, on a shared scale.
const points = (db: number[]) =>
  db
    .map((value, i) =>
      [(((i + 0.5) * 600) / db.length).toFixed(2), 5 - value * 1.2].join(","),
    )
    .join(" ");
const dry = points(levels.without),
  held = points(levels.with);
export function Compare({ v }: Desk) {
  const c = v.clock;
  usePedal(c);
  const started = useSyncExternalStore(
    c.subscribe,
    () => c.comparison !== null && c.p >= phases.strike && !c.reduced,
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
          aria-label={`Niveau numérique relatif de 0 à moins 60 décibels. Zéro à l’attaque du Do4. Le doigt commence à remonter après ${returnAfterStrike} ms. Une seconde après la frappe, le signal est plus faible sans pédale (pointillés) qu’avec pédale (trait plein).`}
        >
          <path
            d={`M0 5H600M0 41H600M0 77H600M${(600 * returnAfterStrike) / comparisonMs} 2V80`}
            stroke="#ad9374"
            strokeDasharray="3 4"
          />
          <polyline
            points={held}
            stroke="#982e25"
            fill="none"
            strokeWidth={c.comparison === true ? 4 : 2.5}
          />
          <polyline
            points={dry}
            stroke="#58402d"
            fill="none"
            strokeDasharray="7 4"
            strokeWidth={c.comparison === false ? 4 : 2.5}
          />
          {started && (
            <path
              className="cursor"
              style={{ animationDuration: `${comparisonMs}ms` }}
              d="M1 2v78"
              stroke="#372922"
              strokeWidth="2"
            />
          )}
        </svg>
        <div>
          <span>0 s</span>
          <span>+{returnAfterStrike} ms</span>
          <span>{(comparisonMs / 1000).toLocaleString("fr-FR")} s</span>
        </div>
      </div>
      <p>
        <strong>Do4 · Niveau numérique mesuré</strong>
        <br />
        Zéro à l’attaque · trait vertical au début du relâchement. Deux prises
        par courbe, de 0 à −60 dB relatifs. Seul l’étouffoir du Do4 est animé,
        sans résonance sympathique.
      </p>
    </section>
  );
}
