import { ChevronRight } from "lucide-react";
import { useSyncExternalStore } from "react";
import {
  gestureTime,
  type Playback,
  releaseAt,
  strikeAt,
  returnAfterStrike,
} from "./clock";
import { departure, phases } from "./regulation";
import type { Visit } from "./visit";

const total = gestureTime(1);

const seat = gestureTime(phases.damped);
const lift = gestureTime(departure);

export function TimeReadout({ clock: c }: { clock: Playback }) {
  useSyncExternalStore(c.subscribe, c.snapshot);
  const manual = c.manual && c.state === "holding";
  return (
    <>
      <span className="sim-time">
        {manual ? "Tenue libre" : "Temps simulé"}
      </span>
      {!manual && (
        <span className="ms">
          {Math.round(c.milliseconds)}
          <i> / {total}</i> ms
        </span>
      )}
    </>
  );
}
const stops = [
  [departure, "Départ de l’étouffoir", lift],
  [phases.escapement, "Échappement", gestureTime(phases.escapement)],
  [phases.strike, "Frappe", strikeAt],
  [phases.held, "Touche maintenue", gestureTime(phases.held)],
  [phases.damped, "Retour sur les cordes", seat],
] as const;
export function Chronology({ v, close }: { v: Visit; close: () => void }) {
  const at = v.clock.milliseconds;
  return (
    <section className="chronology" aria-label="Durée du geste simulé">
      <h3>Temps simulé</h3>
      <div className="time-numbers">
        <span>0 ms</span>
        <strong>{Math.round(at)} ms</strong>
        <span>{total} ms</span>
      </div>
      <div className="time-axis" aria-hidden="true">
        <i
          style={{
            left: `${(strikeAt / total) * 100}%`,
            width: `${((seat - strikeAt) / total) * 100}%`,
          }}
        />
        <b style={{ left: `${(at / total) * 100}%` }} />
      </div>
      <p>
        La bande ocre va de la frappe au contact de l’étouffoir. La frise
        principale accorde la même place à chacune des huit phases. Ici, la
        distance représente la durée. Choisissez un instant pour l’examiner en
        silence.
      </p>
      <div className="menu">
        {stops.map(([p, label, ms]) => (
          <button
            type="button"
            key={p}
            aria-pressed={Math.abs(p - v.clock.p) < 1e-8}
            onClick={() => {
              v.toggle("comprendre");
              void v.go(p);
              if (v.nav.after)
                v.follow(
                  p === phases.strike || p === phases.escapement
                    ? "marteau"
                    : "etouffoir",
                );
              else
                v.read(
                  v.nav.fallback ? "coupe" : "detail",
                  p === departure || p === phases.held || p === phases.damped
                    ? "mute"
                    : p === phases.strike
                      ? "strike"
                      : "escape",
                );
              close();
            }}
          >
            <b>{Math.round(ms)} ms</b>
            {label}
            <ChevronRight />
          </button>
        ))}
      </div>
      <p>
        À t = 0, la touche commence à descendre. Le doigt commence à remonter à{" "}
        {releaseAt.real} ms, soit {returnAfterStrike} ms après la frappe. En
        tenue libre, vous choisissez l’instant du relâchement. Le ralenti étire
        inégalement le mouvement à l’écran et conserve ces repères. Les temps
        proviennent du scénario.
      </p>
    </section>
  );
}
