import { useSyncExternalStore } from "react";
import { ArrowLeft, Info, Piano, RotateCcw, VolumeX } from "lucide-react";
import type { Desk } from "./Controls";
import { type Playback, comparisonMs, returnAfterStrike } from "./clock";
import { noteHasDamper } from "../../src/types/piano";
import levels from "./envelope.json";
import { note, phases } from "./regulation";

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
      c.firstRelease,
      c.ringing,
      c.muted,
      c.failed,
      c.p === 1,
    ].join("/"),
  );
}
// Same scale and cut-off as the illustrated D. One symbol per note, not
// per string. Only the Do4 symbol also follows the individual action.
const keys = Array.from({ length: 88 }, (_, i) => i + 21);
const fitted = keys.filter(noteHasDamper);
const x = (n: number) => 2 + 4 * (n - keys[0]);
const neighbours = fitted
  .filter((n) => n !== note)
  .map((n) => `M${x(n)} 17v10`)
  .join("");
const wires = keys.map((n) => `M${x(n)} 14v17`).join("");

function DamperRow({ lift, pedal }: { lift: boolean; pedal: boolean }) {
  const count = pedal ? fitted.length : Number(lift);
  const plural = count > 1 ? "s" : "";
  return (
    <figure
      className="damper-row"
      aria-label={`Sur ce modèle, ${count} étouffoir${plural} levé${plural} sur ${fitted.length}. Les ${keys.length - fitted.length} notes les plus aiguës n’ont pas d’étouffoir.`}
    >
      <svg viewBox="0 0 352 39" preserveAspectRatio="none" aria-hidden="true">
        <path d={wires} stroke="#b89971" strokeWidth="0.85" />
        <path d="M0 28H352" stroke="#99734d" />
        <g transform={pedal ? "translate(0 -14)" : undefined}>
          <path d={neighbours} stroke="#49382e" strokeWidth="2.85" />
          <path
            d={neighbours}
            stroke="#ab6849"
            strokeWidth="2.85"
            strokeDasharray="0 7 3 0"
          />
        </g>
        <g transform={`translate(${x(note)} 0)`} fill="var(--accent)">
          <rect x="-2.6" y={lift ? 1 : 15} width="5.2" height="13" rx="1" />
          <path d="M0 30l-4 6h8z" />
        </g>
      </svg>
      <figcaption aria-hidden="true">
        <b>
          Levés · {count}/{fitted.length}
        </b>
        <span
          className="damper-pointer"
          style={{ left: `${(100 * x(note)) / (keys.length * 4)}%` }}
        >
          Do4
        </span>
        <span>{keys.length - fitted.length} aigus sans étouffoir</span>
      </figcaption>
    </figure>
  );
}

function explanation(c: Playback) {
  if (c.state === "loading") return "Préparation du Do4…";
  if (c.comparison !== null) {
    if (c.keyDown)
      return c.comparison
        ? "La pédale lève tous les étouffoirs. L’attaque du Do4 reste identique."
        : "Sans pédale, seule la touche du Do4 soulève son étouffoir.";
    if (c.pedal)
      return "Le doigt est relevé. La pédale retient les étouffoirs. Les cordes restent libres de vibrer.";
    if (!c.pose.lifter && (c.muted || c.failed))
      return c.comparison
        ? "Le feutre revient sur les cordes quand le pied se relève."
        : "Le feutre revient sur les cordes dès que le doigt se relève.";
    if (!c.pose.lifter)
      return c.comparison
        ? "Le pied s’est relevé en dernier. Le fondu du Do4 a commencé au retour du feutre."
        : "Le feutre a suivi la touche. Le Do4 s’estompe et la réverbération peut persister.";
  }
  if (c.pedal && c.keyDown)
    return "Les deux commandes sont enfoncées. Relâchez d’abord la touche ou la pédale.";
  if (c.pedal) {
    if (c.ringing)
      return "Touche relâchée en premier. La pédale laisse les cordes du Do4 libres de vibrer.";
    return "La pédale seule lève tous les étouffoirs sans jouer de note. Essayez le Do4.";
  }
  if (c.keyDown) {
    if (c.firstRelease === "pedal")
      return "Pédale relâchée en premier. La touche retient encore le feutre du Do4. Relâchez-la.";
    return "La touche ne lève que son étouffoir. Enfoncez la pédale pour lever les autres.";
  }
  if (c.pose.lifter > 0)
    return "La touche remonte. Le feutre se rapproche des cordes.";
  if (c.firstRelease === "pedal")
    return "Le pied puis le doigt. Le feutre a retrouvé les cordes au retour de la touche.";
  if (c.firstRelease === "key")
    return "Le doigt puis le pied. Le feutre a retrouvé les cordes au retour de la pédale.";
  if (c.p >= phases.damped)
    return "Sans pédale, le feutre amortit le Do4 dès son retour sur les cordes.";
  return "Tenez le Do4, puis enfoncez la pédale. Essayez les deux ordres de relâchement.";
}

export function PedalPanel({ v, n }: Desk) {
  const c = v.clock;
  usePedal(c);
  const lift = c.pose.lifter > 0;
  const down = c.keyDown;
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
      <div role="status" aria-atomic="true">
        <DamperRow lift={lift} pedal={c.pedal} />
        <div className="pedal-caption">
          <strong>Do4 · {lift ? "étouffoir levé" : "étouffoir posé"}</strong>
          <p>
            {explanation(c)}
            {c.failed && " Son indisponible. Rejouez le Do4 pour réessayer."}
          </p>
        </div>
      </div>
      {v.fromDamper && (
        <button
          type="button"
          className="link back-to-damper"
          onClick={() => {
            v.chooseCourse(true);
            requestAnimationFrame(() =>
              document
                .querySelector<HTMLButtonElement>(".sound-note .question")
                ?.focus(),
            );
          }}
        >
          <ArrowLeft aria-hidden="true" /> Retour à l’étouffoir
        </button>
      )}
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
export function Compare({ v, open }: Desk) {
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
        <b>Même Do4, même attaque</b>
        <div>
          {["Sans pédale", "Avec pédale"].map((title, i) => (
            <button
              key={title}
              type="button"
              aria-label={title}
              aria-describedby={i ? "fade-held" : "fade-dry"}
              aria-pressed={c.comparison === !!i}
              onClick={() => void c.compare(!!i)}
            >
              <span>{title}</span>
              <small id={i ? "fade-held" : "fade-dry"}>
                {i ? "Le pied prolonge le son" : "Le feutre revient tôt"}
              </small>
            </button>
          ))}
        </div>
        <p>Le doigt se relève au même instant dans les deux essais.</p>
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
          <span
            style={{ left: `${(100 * returnAfterStrike) / comparisonMs}%` }}
          >
            +{returnAfterStrike} ms
          </span>
          <span>{(comparisonMs / 1000).toLocaleString("fr-FR")} s</span>
        </div>
      </div>
      <div className="pedal-reading">
        <button
          type="button"
          className="measure-link"
          onClick={() => open("sources")}
          aria-haspopup="dialog"
        >
          Mesure · 0 à −60 dB relatifs <Info aria-hidden="true" size={15} />
        </button>
        <p>
          La pédale prolonge la lecture du Do4. Même réverbération, sans
          résonance sympathique simulée.
        </p>
      </div>
    </section>
  );
}
