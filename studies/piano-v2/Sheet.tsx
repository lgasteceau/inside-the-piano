import { measuring, inSection } from "./radiation-state";
import { saveShortcuts } from "./keyboard";
import {
  comparisonMs,
  contactAfterStrike,
  releaseAt,
  strikeAt,
  returnAfterStrike,
} from "./clock";
import { courseQuery } from "./discovery";
import levels from "./envelope.json";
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
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Desk, Panel } from "./Controls";
import { angles, lesson, number } from "./course";
import { Chronology } from "./Timing";
import { focusViews } from "./visit";

// Read the same 50 ms window as the displayed mix, including the room.
function atOneSecond(curve: number[]) {
  return curve[1000 / levels.stepMs].toLocaleString("fr-FR").replace("-", "−");
}

const labels: Record<Panel, string> = {
  aide: "Inside the Piano",
  raccourcis: "Raccourcis clavier",
  sources: "Sources et crédits",
  cadrages: "Orienter la caméra",
  plan: "Détails du mécanisme",
  reglages: "Affichage",
  lecon: "Parcours du Do4",
  notes: "Notes et pédales",
  mesures: "Valeurs du modèle",
  bilan: "Tenir une note",
};
export function Sheet({
  v,
  n,
  open,
  panel,
  landing,
  courseSources,
  close,
}: Desk & {
  courseSources: ReactNode;
  landing: boolean;
  panel: Panel | null;
  close: () => void;
}) {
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
    const text = `${location.origin + location.pathname}?${courseQuery(v, landing, true)}`;
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
    } catch {
      setCopy(text);
    }
  };
  const obs = n.mode !== "comprendre";
  const strings = n.registers && !obs;
  const repeat = n.repeating && !obs;
  const pedalDiagram = !obs && n.pedalView !== "forte";
  const section = !landing && inSection(n);
  const study = section && measuring(n);
  const localSources = strings || pedalDiagram || section;
  const list: Panel[] =
    strings || repeat || pedalDiagram || study
      ? ["sources"]
      : ["lecon", "notes", "cadrages", "mesures", "reglages", "sources"];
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
              .filter((k) => !(n.fallback || section) || k !== "cadrages")
              .map((k) => (
                <button type="button" key={k} onClick={() => open(k)}>
                  {labels[k]}
                  <ChevronRight />
                </button>
              ))}
          </div>
          {strings && (
            <button
              className="link"
              type="button"
              onClick={() => {
                v.patch({ fallback: !n.fallback });
                close();
              }}
            >
              {n.fallback ? "Réessayer la 3D" : "Utiliser le schéma sans 3D"}
            </button>
          )}
        </>
      )}
      {(panel === "raccourcis" || panel === "aide") && (
        <>
          {panel === "aide" && <h3>Raccourcis</h3>}
          <label className="shortcut-option">
            <input
              type="checkbox"
              checked={n.shortcuts}
              onChange={(e) => {
                const shortcuts = e.target.checked;
                saveShortcuts(shortcuts);
                v.patch({ shortcuts });
              }}
            />
            Activer les raccourcis à une touche
          </label>
          <p>
            Tab place le focus dans la zone de travail. Les lettres, chiffres et
            signes y sont actifs uniquement si cette option est cochée, hors
            champs et menus. Tab, Entrée et les flèches des curseurs restent
            disponibles.
          </p>
          {landing ? (
            <p>
              Flèches pour choisir une carte, Entrée pour ouvrir le parcours.
            </p>
          ) : study ? (
            <p>
              L’étude reste silencieuse. Tab atteint les deux comparaisons,
              Entrée ou Espace les affiche. Échap revient au schéma. O, N et C
              changent de mode.
            </p>
          ) : pedalDiagram && n.pedalView === "sostenuto" ? (
            <dl className="bindings">
              <dt>1 à 4</dt>
              <dd>
                Enfoncer ou relâcher Do4, Mi4, Sol4 ou Do7. Plusieurs touches
                peuvent rester enfoncées.
              </dd>
              <dt>P</dt>
              <dd>Enfoncer ou relever la pédale centrale</dd>
              <dt>Échap</dt>
              <dd>Relever les doigts et le pied</dd>
              <dt>O · N · C</dt>
              <dd>Observer, Anatomie ou Comprendre</dd>
            </dl>
          ) : pedalDiagram ? (
            <dl className="bindings">
              <dt>P</dt>
              <dd>Enfoncer ou relever la pédale douce</dd>
              <dt>K</dt>
              <dd>Passer du repos à la frappe, puis au rebond et au repos</dd>
              <dt>1 à 4</dt>
              <dd>Choisir La0, Do3, Do4 ou La5</dd>
              <dt>Échap</dt>
              <dd>Relever la pédale et revenir au repos</dd>
              <dt>O · N · C</dt>
              <dd>Observer, Anatomie ou Comprendre</dd>
            </dl>
          ) : repeat && (n.fallback || n.comparative) ? (
            <p>
              Choisissez une remontée puis appuyez de nouveau pour comparer les
              frappes.
            </p>
          ) : repeat ? (
            <p>
              Glissez la touche Do4 vers le haut ou réglez la remontée avec les
              flèches. Appuyez de nouveau pour tester le réarmement. La loupe
              compare les positions du bâton. Le pas à pas respecte le mouvement
              réduit. O, N et C changent de mode.
            </p>
          ) : strings ? (
            <p>
              O, N et C changent de mode. Tab parcourt les commandes. Les
              flèches règlent le temps ou l’angle. En vue Longueurs ou Macro, «
              Écouter » joue le Do3. Échap arrête la prise. La sélection des
              cordes et leur animation restent silencieuses. Le réglage de
              mouvement réduit du système active les pas manuels.
            </p>
          ) : (
            <>
              {section && (
                <p>
                  Les flèches déplacent le curseur d’un cycle. Le bouton
                  d’animation montre le mouvement sans jouer le Do4. En
                  mouvement réduit, avancez par quarts de cycle.
                </p>
              )}
              <dl className="bindings">
                <dt>O · N · C</dt>
                <dd>Observer, Anatomie ou Comprendre</dd>
                <dt>Espace</dt>
                <dd>
                  {n.sustain && n.mode === "comprendre"
                    ? "Tenir ou relâcher le Do4"
                    : "Lecture et pause"}
                </dd>
                <dt>K</dt>
                <dd>Maintenir le Do4, puis le relâcher</dd>
                {n.sustain && n.mode === "comprendre" ? (
                  <>
                    <dt>P</dt>
                    <dd>Enfoncer ou lever la pédale forte</dd>
                    <dt>Échap</dt>
                    <dd>Retour au repos</dd>
                  </>
                ) : (
                  <>
                    <dt>Page ↑ ↓</dt>
                    <dd>Phase précédente ou suivante</dd>
                    <dt>1 · 2 · 3</dt>
                    <dd>Angles du piano ou modes du parcours</dd>
                  </>
                )}
                {!section && (
                  <>
                    <dt>Flèches</dt>
                    <dd>Faire tourner la scène</dd>
                    <dt>ZQSD</dt>
                    <dd>Déplacer le cadrage sur un clavier AZERTY</dd>
                    <dt>+ · − · R</dt>
                    <dd>Zoom et retour à la vue initiale</dd>
                  </>
                )}
                {section || (n.sustain && n.mode === "comprendre") ? (
                  <>
                    <dt>F</dt>
                    <dd>Grande vue</dd>
                  </>
                ) : (
                  <>
                    <dt>L · F</dt>
                    <dd>Repères et grande vue</dd>
                  </>
                )}
              </dl>
              {!section && (
                <p>
                  Un doigt fait tourner le piano. Pincez à deux doigts pour
                  zoomer ou glissez avec les deux doigts pour déplacer la scène.
                </p>
              )}
            </>
          )}
          {!landing && n.shortcuts && (
            <p>
              Dans la zone de travail, la touche <kbd>?</kbd> affiche ces
              raccourcis.
            </p>
          )}
        </>
      )}
      {panel === "aide" && (
        <>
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
          {n.sustain && (
            <>
              <p>
                Activez « Tenir Do4 » puis « Pédale forte ». Relâchez d’abord la
                touche. Tous les étouffoirs restent levés jusqu’à ce que vous
                releviez le pied.
              </p>
              <p>
                Recommencez en relevant le pied en premier. La touche retient
                son seul étouffoir. Relâchez-la pour amortir le Do4.
              </p>
              <p>
                Au clavier, maintenez K et basculez la pédale avec P si les
                raccourcis sont actifs. Échap ramène les deux commandes au
                repos.
              </p>
            </>
          )}
          {n.after && (
            <>
              <p>
                Activez « Tenir Do4 » une fois, puis suivez les cordes jusqu’au
                chevalet de table. « Relâcher Do4 » fait revenir l’étouffoir.
              </p>
              <p>
                Les cinq vues changent le point d’observation. Les huit phases
                changent l’instant du geste. La vibration est ralentie et
                amplifiée. Dans « Table et air », suivez les quatre repères et
                déplacez le curseur d’un cycle. Le point cerclé oscille tandis
                que la zone de compression se déplace. « Mesure publiée » ouvre
                une expérience distincte, sans son.
              </p>
              <button
                type="button"
                className="link"
                onClick={() => {
                  v.chooseCourse(true);
                  close();
                }}
              >
                Explorer la vibration <ArrowRight />
              </button>
            </>
          )}
        </>
      )}
      {panel === "lecon" && !n.after && !n.sustain && (
        <>
          <p>
            Suivez le bâton d’échappement au ralenti. Gardez « Maintenir Do4 »
            enfoncé et observez le marteau revenir avant la touche.
            {n.shortcuts &&
              " Vous pouvez aussi maintenir K dans la zone de travail."}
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
            Faites glisser le curseur pour examiner le geste en silence. Passez
            à la phase Frappe pour jouer la note. La frise sépare les huit
            phases à intervalles égaux. Ouvrez Temps simulé pour comparer leurs
            durées.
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
            Distances calculées sur la mécanique du Do4. La course se lit à
            l’avant de la touche. L’étouffoir commence à se lever quand le
            marteau est encore à 23 mm des cordes.
          </p>
          <Chronology v={v} close={close} />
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
                v.toggle("anatomie");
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
          <h3>Sur ce piano à queue</h3>
          <p>
            À droite, la pédale forte lève tous les étouffoirs. Au centre, la
            sostenuto, ou pédale tonale, retient ceux déjà levés à l’appui. À
            gauche, la pédale douce décale la mécanique.
          </p>
          <p>
            La fonction de la pédale centrale varie selon le piano. Dans « Les
            pédales », essayez la forte sur Do4 et les deux autres pédales sur
            des schémas silencieux.
          </p>
          <p>
            Sur la mécanique, seul le Do4 est actif. La vibration des cordes est
            amplifiée et ralentie pour l’observation.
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
      {panel === "sources" && localSources && courseSources}
      {panel === "sources" && repeat && (
        <>
          <h3>Double échappement · modèle qualitatif</h3>
          <p>
            <strong>Calculé dans les deux vues.</strong> Seul un contact
            marteau-cordes ajoute une frappe. Le schéma compare trois remontées
            prédéfinies. Le repère de départ (t = 0) est le repos pour la
            première pression, puis l’inversion du geste pour le nouvel essai.
            Aucun temps de répétition ni seuil universel ne se déduit de ces
            positions.
          </p>
          <p>
            Le levier soutient le rouleau pour permettre au bâton de revenir
            sous lui. Les trois retours illustrent un réglage du modèle. La
            vitesse, les forces et les frottements ne sont pas simulés.
          </p>
          <p>
            <a href="https://www.speech.kth.se/music/5_lectures/askenflt/timing.html">
              Askenfelt et Jansson · figure 2
            </a>{" "}
            ·{" "}
            <a href="https://ericjohnsonpianos.com/wp-content/uploads/2016/08/kawaigrandregulation.pdf#page=12">
              Kawai · réglages 8 et 9
            </a>
          </p>
        </>
      )}
      {panel === "sources" && !localSources && !repeat && (
        <>
          {!obs && !landing && !n.sustain && (
            <>
              <h3>{n.after ? "Après la frappe" : "Le geste"} · temps simulé</h3>
              <p>
                À t = 0, la touche part du repos. La frappe à {strikeAt} ms et
                le début du relâchement à {releaseAt.real} ms sont des choix du
                scénario. La tenue libre change cette durée.
              </p>
            </>
          )}
          {!n.after && !n.sustain && (
            <p>
              <strong>Calculé.</strong> Les distances résultent du réglage et de
              la géométrie des leviers. Le ralenti dilate certaines phases pour
              rendre les contacts visibles. Les huit cases ne représentent pas
              des durées égales.
            </p>
          )}
          {(obs || landing || n.sustain) && (
            <>
              <h3>Pédale forte · une seule prise de Do4</h3>
              <p>
                <strong>Levée collective.</strong> Le repère rouge situe le Do4
                sur la frise. Dans ce modèle D, la pédale libère les 68 notes
                munies d’un étouffoir, de La0 à Mi6. Les 20 notes de Fa6 à Do8
                n’en ont pas. La limite varie selon les pianos. La frise
                agrandit la levée et représente chaque note par un trait.
              </p>
              <p>
                <strong>Durée de lecture.</strong> Les deux essais jouent le
                même Do4 du Yamaha C5 à la même vélocité. Le repère t = 0 des
                courbes correspond au démarrage de la prise. La frappe est
                prévue à {strikeAt} ms du début du geste. Le trait vertical
                marque le début de la remontée du doigt, {returnAfterStrike} ms
                après la frappe. Sans pédale, le feutre revient au contact vers
                +{contactAfterStrike} ms. Avec pédale, il revient quand le pied
                se relève vers +{(comparisonMs / 1000).toLocaleString("fr-FR")}{" "}
                s. Ce retour déclenche un fondu réglé à 0,32 s.
              </p>
              <p>
                <strong>Réverbération.</strong> Le même effet de salle prolonge
                le signal dans les deux cas. Il peut rester audible après le
                retour du feutre. La pédale seule ne démarre aucune lecture.
              </p>
              <p>
                <strong>Résonance sympathique.</strong> Sur un piano acoustique,
                les vibrations du Do4 peuvent mettre en mouvement d’autres
                cordes libres. La prise seule ne permet pas d’isoler leur
                contribution. Ce couplage n’est ni simulé ni mesuré ici.
              </p>
              <h3>Lire la mesure</h3>
              <p>
                Deux lectures par condition. Niveau efficace du mixage à 48 kHz,
                réverbération comprise, par fenêtres de 50 ms. Le maximum commun
                fixe le 0 dB et les valeurs inférieures à −60 dB sont ramenées à
                ce plancher. Le trait plein correspond à la pédale enfoncée, les
                pointillés au pied levé.
              </p>
              <p>
                Entre 1,00 et 1,05 s après l’attaque, on lit{" "}
                <strong>{atOneSecond(levels.without)} dB sans pédale</strong> et{" "}
                <strong>{atOneSecond(levels.with)} dB avec pédale</strong>. Le
                curseur suit les essais prédéfinis. Les courbes restent fixes
                pendant le jeu libre. Elles ne mesurent ni la pression
                acoustique ni le déplacement des cordes. Pas de demi-pédale.
              </p>
              <p>
                <a
                  href="https://pubmed.ncbi.nlm.nih.gov/17927438/"
                  rel="noreferrer"
                  target="_blank"
                >
                  Lehtonen et al. · décroissance des partiels
                </a>{" "}
                ·{" "}
                <a
                  href="https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/"
                  rel="noreferrer"
                  target="_blank"
                >
                  Yamaha · étouffoirs et pédales
                </a>
              </p>
            </>
          )}
          {(obs || landing || n.after) && (
            <>
              <h3>Propagation schématique</h3>
              <p>
                Les cinq étapes sont des lieux à explorer, pas des délais de
                propagation. La vibration amplifiée et ralentie peut être revue
                sans nouvelle frappe. Le chevalet de mécanique transmet le
                geste. Le chevalet de table transmet la vibration. La coupe
                situe les cordes, leur appui et la table. Le dessin ne calcule
                ni les modes propres de la table ni le champ acoustique.
              </p>
              <p>
                <a
                  href="https://doi.org/10.1016/j.jsv.2012.10.012"
                  target="_blank"
                  rel="noreferrer"
                >
                  Ege, Boutillon et Rébillat · vibrations de la table d’un piano
                  droit
                </a>
              </p>
            </>
          )}
          <h3>Facture et fonctionnement</h3>
          <p>
            D est une illustration procédurale de petit piano à queue. Les
            vignettes d’anatomie proviennent de son rendu.
          </p>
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
            guident le réglage de la simulation. Les pages 13, 15, 17, 20 et 24
            donnent la course des touches blanches, l’échappement, la distance
            de frappe, l’attrape et le départ de l’étouffoir.
          </p>
          <p>
            La touche parcourt 10,1 mm. Le marteau part à 46 mm des cordes,
            l’étouffoir commence à se lever quand le marteau est encore à 23 mm
            des cordes et l’échappement intervient à 1,5 mm. Après le rebond,
            l’attrape retient le marteau à 15 mm. La touche a parcouru environ
            4,02 mm au départ de l’étouffoir dans ce modèle.
          </p>
          <p>
            La caisse reprend les proportions du{" "}
            <a
              href="https://europe.yamaha.com/en/musical-instruments/pianos/products/grand-pianos/gb1k/specs.html"
              target="_blank"
              rel="noreferrer"
            >
              Yamaha GB1K
            </a>
            . La géométrie intérieure et le réglage de ce modèle restent à
            mesurer. Le ressort et les axes s’inspirent du{" "}
            <a
              href="https://rennerusa.com/wp-content/uploads/2021/07/Renner-USA-Piano-Action-Parts-Catalog.pdf#page=12"
              target="_blank"
              rel="noreferrer"
            >
              catalogue Renner, p. 12
            </a>
            .
          </p>
          <p>
            Comme sur une{" "}
            <a
              href="https://rennerusa.com/wp-content/uploads/2021/07/Renner-USA-Piano-Action-Parts-Catalog.pdf#page=26"
              target="_blank"
              rel="noreferrer"
            >
              maquette de démonstration
            </a>
            , le sommier et le guide de l’étouffoir prennent appui sur des
            montants de présentation. Ces deux supports ne sont visibles qu’en
            vue isolée.
          </p>
          <p>
            Une seule vélocité. Le mouvement des cordes est ralenti et amplifié.
            La coupe montre les axes et contacts projetés de profil. Les
            épaisseurs des traits et des garnitures sont simplifiées. Le modèle
            ne calcule pas les forces.
          </p>
        </>
      )}
      {panel === "sources" && (
        <>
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
            . <a href="/credits/tone.txt">Tone.js</a>,{" "}
            <a href="/credits/lucide.txt">Lucide</a>,{" "}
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
