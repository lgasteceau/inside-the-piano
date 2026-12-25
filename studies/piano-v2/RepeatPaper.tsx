import { useState } from "react";
import { attempt, contacts, release, Trace } from "../reprise/motion";
import type { Visit } from "./visit";

function impacts(amount?: number) {
  const trace = new Trace(attempt(amount));
  while (!trace.done) trace.advance(Infinity);
  return trace.hits;
}

const examples = [
  {
    amount: 0.1,
    label: "Insuffisante",
    hint: "L’attrape a libéré le marteau, mais le bâton reste sur le côté. La poussée ne passe pas.",
  },
  {
    amount: 0.45,
    label: "Partielle",
    hint: "Le levier soutient le rouleau. Le bâton se replace dessous et peut relancer le marteau avant le retour complet.",
  },
  {
    amount: 1,
    label: "Complète",
    hint: "La touche et le marteau sont au repos. Le bâton est de nouveau sous le rouleau.",
  },
];
const first = impacts();
const cases = examples.map((item) => {
  const { ready } = contacts(release(item.amount));
  const total = first + impacts(item.amount);
  return {
    ...item,
    ready,
    result: total === 1 ? "1 frappe" : `${total} frappes`,
  };
});

// Diagram of the contact, not a scale drawing. The dotted line through
// the roller and the explicit labels convey the same relation without colour.
function Contact({ ready, rest }: { ready: boolean; rest: boolean }) {
  const y = rest ? 52 : 32;
  const x = ready ? 120 : 78;
  return (
    <svg viewBox="0 0 240 136" aria-hidden="true">
      <path d="M120 4V132" stroke="currentColor" strokeDasharray="3 4" />
      <path
        d={`M18 ${y - 15}H220`}
        stroke="#a77642"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d={`M22 ${y + 23}H100M140 ${y + 23}H195`}
        stroke="#805823"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <circle
        cx="120"
        cy={y}
        r="18"
        stroke="#38271b"
        strokeWidth="3"
        fill="#ead1a0"
      />
      <circle cx="120" cy={y} r="4" fill="currentColor" />
      <path
        d={`M120 123L${x} ${y + 26}`}
        stroke="var(--accent)"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <circle cx="120" cy="123" r="6" fill="currentColor" />
    </svg>
  );
}
export function RepeatPaper({ v }: { v: Visit }) {
  const [selected, select] = useState(() =>
    cases.findIndex((c) => c.amount === v.nav.preparation),
  );
  const [pressed, press] = useState(false);
  const item = cases[selected];
  return (
    <section className="repeat-paper" aria-labelledby="paper-title">
      <h2 id="paper-title">Faut-il laisser la touche remonter entièrement ?</h2>
      <p>
        Le Do4 a déjà sonné une fois. Choisissez une remontée puis appuyez à
        nouveau. Le trait bordeaux représente le bâton, le cercle le rouleau et
        le pointillé son axe.
      </p>
      <fieldset className="paper-cases" aria-label="Remontée de la touche">
        {cases.map(({ label, amount, ready, hint, result }, i) => (
          <article key={label} data-chosen={i === selected}>
            <button
              type="button"
              aria-pressed={i === selected}
              aria-describedby={`hint-${i}`}
              onClick={() => {
                select(i);
                press(false);
                v.patch({ preparation: amount });
              }}
            >
              <Contact ready={ready} rest={amount === 1} />
              {label}
            </button>
            <p id={`hint-${i}`}>{hint}</p>
            <strong>Deux pressions · {result}</strong>
          </article>
        ))}
      </fieldset>
      <div className="paper-try">
        <button type="button" disabled={!item} onClick={() => press(!pressed)}>
          {pressed ? "Recommencer l’essai" : "Réappuyer sur Do4"}
        </button>
        <p role="status" aria-atomic="true">
          {!item
            ? "Choisissez l’une des trois remontées."
            : pressed
              ? `${item.label} · ${item.result} au total. ${item.hint}`
              : `${item.label} · 1 frappe pour le moment.`}
        </p>
      </div>
      <p>
        Schéma de principe sans animation ni son. Les trois exemples illustrent
        un réglage de piano à queue. Le point de réarmement varie selon la
        mécanique.
      </p>
      <button
        className="link"
        type="button"
        onClick={() => {
          const target = v.fromGesture ? ".to-repeat" : ".heading .opener";
          v.chooseCourse(false);
          requestAnimationFrame(() =>
            (
              document.querySelector<HTMLButtonElement>(target) ??
              document.querySelector<HTMLButtonElement>(".heading .opener")
            )?.focus(),
          );
        }}
      >
        Retour au Geste
      </button>
    </section>
  );
}
