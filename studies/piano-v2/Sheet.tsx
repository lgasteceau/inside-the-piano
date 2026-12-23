import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { type Desk, type Panel, picture } from "./Controls";
import {
  angles,
  atlas,
  items,
  layerState,
  layers,
  lesson,
  number,
} from "./course";
import { focusViews, type Mask } from "./visit";

const labels: Record<Panel, string> = {
  aide: "Inside the Piano",
  anatomie: "Anatomie et calques",
  sources: "Sources et crédits",
  cadrages: "Orienter la caméra",
  plan: "Détails du mécanisme",
  reglages: "Affichage",
  lecon: "De la touche au marteau",
  notes: "Notes et pédales",
  mesures: "Mesures du geste",
  bilan: "Tenir une note",
};
export function Sheet({
  v,
  n,
  open,
  panel,
  close,
}: Desk & { panel: Panel | null; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copy, setCopy] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    if (panel) {
      if (!ref.current.open) ref.current.showModal();
      ref.current.scrollTop = 0;
      ref.current.querySelector("button")?.focus({ preventScroll: true });
    } else {
      ref.current.close();
      setCopy("");
      setDone(false);
    }
  }, [panel]);
  const share = async () => {
    const text = `${location.origin + location.pathname}?${v.query(true)}`;
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
    } catch {
      setCopy(text);
    }
  };
  const obs = n.mode === "observer";
  const list: Panel[] = [
    "lecon",
    "anatomie",
    "notes",
    "cadrages",
    "mesures",
    "reglages",
    "sources",
  ];
  const modes = {
    auto: "Selon l’appareil",
    still: "Réduit",
    move: "Continu",
  } as const;
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        <h2 id="dialog-title">{panel ? labels[panel] : "Menu"}</h2>
        <button type="button" onClick={close} aria-label="Fermer">
          <X />
        </button>
      </header>
      {panel === "aide" && (
        <>
          <div className="menu">
            {list
              .filter((k) => !n.fallback || k !== "cadrages")
              .map((k) => (
                <button type="button" key={k} onClick={() => open(k)}>
                  {labels[k]}
                  <ChevronRight />
                </button>
              ))}
          </div>
          <h3>Raccourcis</h3>
          <dl className="bindings">
            <dt>O · C</dt>
            <dd>Observer ou Comprendre</dd>
            <dt>Espace</dt>
            <dd>Lecture et pause</dd>
            <dt>K</dt>
            <dd>Maintenir le Do4, puis le relâcher</dd>
            <dt>Page ↑ ↓</dt>
            <dd>Phase précédente ou suivante</dd>
            <dt>1 · 2 · 3</dt>
            <dd>Angles du piano ou modes du parcours</dd>
            <dt>Flèches</dt>
            <dd>Faire tourner la scène</dd>
            <dt>ZQSD</dt>
            <dd>Déplacer le cadrage sur un clavier AZERTY</dd>
            <dt>+ · − · R</dt>
            <dd>Zoom et retour à la vue initiale</dd>
            <dt>L · F</dt>
            <dd>Repères et grande vue</dd>
          </dl>
          <p>
            Un doigt fait tourner le piano. Pincez à deux doigts pour zoomer ou
            glissez avec les deux doigts pour déplacer la scène.
          </p>
          <button type="button" className="link" onClick={share}>
            {done ? <Check /> : <Copy />}
            {done ? "Lien copié" : "Copier le lien de cette vue"}
          </button>
          {copy && (
            <input
              type="text"
              readOnly
              aria-label="Lien de cette vue"
              onFocus={(e) => e.target.select()}
              value={copy}
            />
          )}
        </>
      )}
      {panel === "lecon" && (
        <>
          <p>
            Comment le marteau peut-il quitter les cordes pendant que le doigt
            tient encore la touche ? Suivez le Do4 au ralenti, puis maintenez la
            touche K.
          </p>
          <div className="menu">
            {lesson.map((entry, i) => (
              <button
                type="button"
                key={entry.id}
                aria-pressed={i === v.index}
                onClick={() => {
                  v.toggle("comprendre");
                  void v.go(entry.at);
                  close();
                }}
              >
                <b>{number(i)}</b>
                {entry.title}
                <ChevronRight />
              </button>
            ))}
          </div>
          <button type="button" className="link" onClick={() => open("bilan")}>
            Vérifier le geste
            <ArrowRight />
          </button>
          <p>
            Le curseur décompose le geste en silence. Avancer vers la frappe
            joue la note. Les pas de la frise indiquent les phases et ne donnent
            aucune durée.
          </p>
        </>
      )}
      {panel === "bilan" && <Recap v={v} close={close} />}
      {panel === "mesures" && (
        <>
          <div className="count">Phase {number(v.index)} / 08</div>
          <h3>{v.spot.title}</h3>
          <dl className="metrics">
            {(
              [
                ["Course de la touche", v.clock.pose.travel],
                ["Écart du marteau aux cordes", v.clock.pose.gap],
                ["Jeu entre bâton et rouleau", v.clock.pose.clearance],
                ["Levée de l’étouffoir", v.clock.pose.lifter],
              ] as const
            ).map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{Math.max(0, value).toFixed(2).replace(".", ",")} mm</dd>
              </div>
            ))}
          </dl>
          <p>
            Les distances viennent de la géométrie du modèle. La course se
            mesure à l’avant de la touche. Le feutre du marteau touche les
            cordes quand l’écart est nul.
          </p>
          <p>
            Glissez entre Échappement et Frappe puis rouvrez cette fiche.
            Observez le jeu qui apparaît sous le rouleau pendant le vol du
            marteau.
          </p>
          <button
            type="button"
            className="link"
            onClick={() => open("sources")}
          >
            Hypothèses et sources
            <ChevronRight />
          </button>
        </>
      )}
      {panel === "anatomie" && (
        <>
          <div className="parts">
            {items.map((id, i) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === n.piece}
                onClick={() => {
                  v.toggle("observer");
                  v.part(id);
                  close();
                }}
              >
                <span
                  aria-hidden="true"
                  className="thumb"
                  style={picture(atlas[id].image)}
                />
                <b>{number(i)}</b>
                {atlas[id].label}
                <ChevronRight />
              </button>
            ))}
          </div>
          {!n.fallback && (
            <>
              <h3>Calques</h3>
              <p>
                Le mode Fantôme laisse voir les parties situées derrière le
                calque. Isoler une pièce conserve ces réglages.
              </p>
              {layers.map((l, i) => (
                <fieldset key={l}>
                  <legend>{l}</legend>
                  {layerState.map((value, j) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={n.masks[i] === j}
                      onClick={() => v.layer(i, j as Mask)}
                    >
                      {value}
                    </button>
                  ))}
                </fieldset>
              ))}
              <button
                type="button"
                className="link"
                onClick={() =>
                  v.patch({ isolated: false, masks: [0, 0, 0, 0, 0] })
                }
              >
                Réafficher tous les calques
              </button>
            </>
          )}
        </>
      )}
      {panel === "notes" && (
        <>
          <p>
            Le Do4 est la touche blanche juste avant les deux touches noires,
            près du milieu du clavier. Il correspond à la note MIDI 60, soit
            environ 261,63 Hz au diapason de 440 Hz.
          </p>
          {!n.fallback && (
            <button
              type="button"
              onClick={() => {
                v.toggle("observer");
                v.layer(4, 0);
                v.patch({ piece: "keys", macro: true, isolated: false });
                close();
              }}
              className="link"
            >
              Situer le Do4
              <ArrowRight />
            </button>
          )}
          <h3>Dans le piano à queue</h3>
          <p>
            La pédale de droite lève les étouffoirs. La pédale centrale, dite
            tonale, retient ceux des notes déjà enfoncées. À gauche, la pédale
            douce décale la mécanique.
          </p>
          <p>
            Dans cette étude, seul le Do4 est actif. Les trois pédales restent
            levées. La vibration des cordes est amplifiée et ralentie pour
            l’observation.
          </p>
        </>
      )}
      {panel === "cadrages" && (
        <>
          {obs && (
            <div className="menu">
              {(Object.keys(angles) as (keyof typeof angles)[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    v.angle(id);
                    close();
                  }}
                >
                  {angles[id]}
                  <ChevronRight />
                </button>
              ))}
            </div>
          )}
          <fieldset>
            <legend>Faire tourner la scène</legend>
            {(["left", "up", "down", "right"] as const).map((cmd, i) => {
              const Icon = [ArrowLeft, ArrowUp, ArrowDown, ArrowRight][i];
              return (
                <button
                  type="button"
                  key={cmd}
                  aria-label={
                    [
                      "Vers la gauche",
                      "Vers le haut",
                      "Vers le bas",
                      "Vers la droite",
                    ][i]
                  }
                  onClick={() => v.api.send?.(cmd)}
                >
                  <Icon />
                </button>
              );
            })}
          </fieldset>
          <button
            type="button"
            className="link"
            onClick={() => {
              v.api.send?.("reset");
              close();
            }}
          >
            Réinitialiser la caméra
          </button>
        </>
      )}
      {panel === "plan" && (
        <div className="menu">
          {(Object.keys(focusViews) as (keyof typeof focusViews)[]).map(
            (id) => (
              <button
                type="button"
                key={id}
                aria-pressed={id === n.detail}
                onClick={() => {
                  v.read("detail", id);
                  close();
                }}
              >
                {focusViews[id]}
                <ChevronRight />
              </button>
            ),
          )}
        </div>
      )}
      {panel === "reglages" && (
        <>
          <fieldset>
            <legend>Mouvement</legend>
            {(Object.keys(modes) as (keyof typeof modes)[]).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={n.setup === k}
                onClick={() => v.patch({ setup: k })}
              >
                {modes[k]}
              </button>
            ))}
          </fieldset>
          <p>
            Le mouvement réduit conserve les huit phases et remplace les
            déplacements de caméra par des changements immédiats.
          </p>
          <button
            type="button"
            className="link"
            onClick={() => {
              v.patch({ full: !n.full });
              close();
            }}
          >
            {n.full ? "Revenir à la vue normale" : "Agrandir la scène"}
          </button>
          <button
            type="button"
            className="link"
            onClick={() => {
              v.patch({ fallback: !n.fallback });
              close();
            }}
          >
            {n.fallback ? "Réessayer la 3D" : "Utiliser le schéma sans 3D"}
          </button>
        </>
      )}
      {panel === "sources" && (
        <>
          <p>
            Le premier parcours suit le Do4 d’un piano à queue de petit format.
            La géométrie est procédurale. Les vignettes d’anatomie proviennent
            du rendu D.
          </p>
          <h3>Facture et fonctionnement</h3>
          <p>
            <a
              href="https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism003.html"
              target="_blank"
              rel="noreferrer"
            >
              Yamaha · la mécanique
            </a>{" "}
            et{" "}
            <a
              href="https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/"
              target="_blank"
              rel="noreferrer"
            >
              le rôle des étouffoirs
            </a>
            .
          </p>
          <p>
            Les repères du{" "}
            <a
              href="https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=24"
              target="_blank"
              rel="noreferrer"
            >
              manuel Kawai
            </a>{" "}
            sont indicatifs. Le départ de l’étouffoir intervient ici à 34 mm des
            cordes pour le marteau, contre 23 mm dans l’exemple du manuel. La
            géométrie intérieure du GB1K reste à mesurer.
          </p>
          <p>
            Une seule vélocité. Le mouvement des cordes est ralenti et amplifié.
            La coupe montre les axes et contacts projetés de profil. Les
            épaisseurs des traits et des garnitures sont simplifiées. Le modèle
            ne calcule pas les forces.
          </p>
          <h3>Crédits</h3>
          <p>
            <a
              href="/audio/salamander/credits.txt"
              target="_blank"
              rel="noreferrer"
            >
              Salamander Grand Piano · Alexander Holm
            </a>
            ,{" "}
            <a
              href="https://creativecommons.org/licenses/by/3.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY 3.0
            </a>
            . <a href="/credits/lucide.txt">Lucide</a>,{" "}
            <a href="/credits/Geist-OFL.txt">Geist</a> et{" "}
            <a href="/credits/sourceserif4-OFL.txt">Source Serif 4</a>.
          </p>
          {import.meta.env.VITE_REVIEW === "1" && (
            <a
              href="/review/index.html"
              className="link"
              target="_blank"
              rel="noreferrer"
            >
              Comparer les témoins
              <ExternalLink />
            </a>
          )}
        </>
      )}
    </dialog>
  );
}

const choices = [
  {
    label: "L’étouffoir retient le marteau.",
    why: "L’étouffoir agit sur les cordes. Pendant la tenue, son feutre reste levé.",
  },
  {
    label: "Le bâton se dérobe avant la frappe.",
    why: "Oui. Le marteau termine sa course librement, rebondit puis rencontre l’attrape. Les cordes vibrent tant que l’étouffoir les laisse libres.",
  },
  {
    label: "Le doigt relève la touche dès la frappe.",
    why: "La touche peut rester enfoncée. En tenant le Do4 au ralenti, regardez le marteau s’écarter tandis que le clavier reste abaissé.",
  },
];
function Recap({ v, close }: { v: Desk["v"]; close: () => void }) {
  const [answer, setAnswer] = useState<number | null>(null);
  return (
    <>
      <p>
        Vous gardez le Do4 enfoncé. Pourquoi le marteau peut-il quitter les
        cordes après les avoir frappées ?
      </p>
      <div className="menu">
        {choices.map((choice, i) => (
          <button
            type="button"
            key={choice.label}
            aria-pressed={i === answer}
            onClick={() => setAnswer(i)}
          >
            {choice.label}
          </button>
        ))}
      </div>
      <p aria-live="polite">{answer !== null && choices[answer].why}</p>
      <button
        type="button"
        className="link"
        onClick={() => {
          v.toggle("comprendre");
          v.read(v.nav.fallback ? "coupe" : "detail", "escape");
          void v.go(lesson[2].at);
          close();
        }}
      >
        Revoir l’échappement
        <ChevronRight />
      </button>
      <div>
        <button
          type="button"
          className="cta"
          onClick={() => {
            v.toggle("observer");
            close();
          }}
        >
          Retour au piano
          <ArrowRight />
        </button>
      </div>
    </>
  );
}
