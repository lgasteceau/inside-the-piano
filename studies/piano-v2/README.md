# Inside the Piano · V2.0

Étude fonctionnelle du 23 décembre 2026, validée par Loïc. [Observer](http://127.0.0.1:5650/) · [Comprendre](http://127.0.0.1:5650/?mode=comprendre) · [Comparer](http://127.0.0.1:5650/review/index.html?paire=dkescape#temoins) · [Film avec son](http://127.0.0.1:5650/review/geste.webm) · [Feuille de route](../../docs/piano-v2/README.md)

La branche locale `codex/piano-v2-0` part du [Do4 validé, dbbe5a2](https://github.com/lgasteceau/inside-the-piano/commit/dbbe5a26ed6c860837f300b0966bfbc9e684ff9a). Elle reprend la [variante D](../grand-d/README.md) et la [direction Ivoire & Papier, 4080d82](https://github.com/lgasteceau/inside-the-piano/commit/4080d825eab26dcb8e2ca93c28656d38a87c0d67). Le point d’entrée est autonome. La V1, son contenu pédagogique et les témoins gardent leur fonctionnement et leurs liens. L’interface de cette étude est en français.

## Essayer le geste

1. Dans **Observer**, tourner le piano, zoomer et choisir un repère. Les boutons Vue 3/4, Profil et Dessus restent directement accessibles. Essayer les quatre configurations, puis revenir à Ouvert. L’éclaté sépare les ensembles pour les identifier. Jouer dans cet état les rassemble.
2. Choisir Clavier, puis **Centrer**. Cliquer sur le [Do4](http://127.0.0.1:5650/?piece=keys&macro=1) ou le maintenir enfoncé. Le glissement fait tourner la vue. La molette ou le pincement change le zoom.
3. Choisir **De la touche au marteau**. La caisse devient transparente, la mécanique occupe la scène. Lancer le ralenti, ou passer d’un arrêt au suivant. Les huit arrêts sont équidistants pour la lecture. Le temps écoulé varie d’une phase à l’autre.
4. À [Échappement](http://127.0.0.1:5650/?mode=comprendre&phase=echappement), ouvrir **Détail** pour voir le bâton. Avancer vers **Frappe** pour écouter. Le cadrage de détail reste fixe pendant le déplacement. Le sélecteur de détail propose dix vues. **En place** restitue le contexte du Do4.
5. Ouvrir la [coupe](http://127.0.0.1:5650/?mode=comprendre&plan=coupe&phase=retour). Glisser sur le schéma ou la frise pour décomposer le retour en silence. Consulter les mesures à droite du titre de la frise. Revenir au repos et répondre à la question finale.
6. Repasser dans **Observer**. L’arrêt, la pièce sélectionnée et le cadrage personnel sont conservés. Une lecture en cours se met en pause au changement de mode. Revenir dans Comprendre pour la reprendre.

**Clavier.** O et C changent de mode. Espace lance ou suspend la lecture. K maintient le Do4. Page précédente et Page suivante changent de phase. Les flèches servent à la rotation ou, lorsque la frise a le focus, au déplacement d’une phase. Les touches +, − et R contrôlent le zoom et le retour au cadre initial. Le menu détaille les raccourcis et permet de copier le lien vers la vue active.

**Tactile.** Utiliser un doigt pour tourner, deux pour déplacer ou pincer. En petit format, faire défiler depuis le texte ou l’en-tête. Les descriptions scientifiques et les huit noms d’étape restent les mêmes sur les six formats contrôlés. Les repères secondaires s’effacent s’ils se chevauchent. Les pédales sont décrites et restent levées. Une seule note est jouable.

## Architecture et limites physiques

- [Stage.tsx](Stage.tsx) rend la scène Three.js à la demande. [camera.ts](camera.ts) conserve les cadres par vue, interpole l’angle par le chemin court et le zoom sur une échelle logarithmique. Le trajet dure environ 0,93 s, y compris si la hauteur change avec les outils. Les mouvements réduits remplacent le trajet par un changement immédiat.
- [layers.ts](layers.ts) partitionne les ensembles de D. [surfaces.ts](surfaces.ts) ajoute le relief des fibres, la diffusion des feutres et le brossage du métal dans le repère des pièces mobiles. Les reflets de la laque dépendent de la caméra. Les vignettes d’anatomie et la vue fixe de secours viennent des rendus D. Aucune photographie de fabricant n’est utilisée.
- [visit.ts](visit.ts) et [course.ts](course.ts) pilotent le changement de mode et la progression. [Paper.tsx](Paper.tsx) utilise les poses de [la mécanique validée](../grand-key/README.md) et ses contacts. En grande coupe, l’horloge et la pose avancent sans redessiner la 3D cachée. Le schéma reste utilisable après une perte de WebGL.
- [Cinématique V1](../../src/lib/mechanics/kinematics.ts) et [lecture du Do4](../grand-key/playback.ts) restent les références. La touche parcourt 10,10 mm. Le marteau est à 46 mm au repos, 1,35 mm à l’échappement, 0 mm à la frappe et 15 mm après le rebond. Le contact de l’étouffoir intervient pendant la huitième phase. Une lecture réelle vise 86 ms à la frappe et 690 ms pour ce geste. Le ralenti vise 1 940 et 4 510 ms. Les transitions sonores suivent le contact et le retour du feutre, y compris lors du jeu tenu.
- [Moteur audio V1](../../src/lib/audio/audioEngine.ts), échantillon C4, vélocité 0,72. Le premier geste initialise neuf échantillons locaux. Le pas vers Frappe déclenche l’attaque. Un déplacement continu de la frise, une marche arrière et un lien de consultation restent silencieux. Le début du signal mesuré dans le graphe audio précède l’écoute sur un dispositif physique.
- La coupe simplifie les épaisseurs. Les vibrations sont ralenties et amplifiées. Les forces, les nuances, la polyphonie, le jeu des pédales et les autres notes ne sont pas simulés. Le modèle garde le calage de la V1. La levée initiale de l’étouffoir intervient lorsque le marteau est à environ 34 mm des cordes. Le [manuel Kawai, page 24](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=24) donne 23 mm pour son propre réglage. Il reste à examiner cet écart avec un technicien. Le modèle n’est pas coté d’après un relevé du Yamaha GB1K.

## Construire en local

Depuis la racine du worktree, après installation des dépendances du verrou et de Chrome. Le dossier de sortie et les preuves restent hors du dépôt. Utiliser un port libre. Le serveur refuse les autres hôtes et ne sert que les ressources de la démo et de la galerie.

```sh
umask 077
export Z=studies/piano-v2
export PIANO_PORT=5653
export PIANO_DIST="$(mktemp -d "$HOME/.local/piano-v20.XXXXXX")"
node "$Z/build.mjs"
node "$Z/serve.mjs" "$PIANO_PORT"
```

Le build autonome permet l’usage sans galerie. Dans le build de revue, `VITE_REVIEW=1` ajoute le lien Comparer et `PIANO_REVIEW` désigne le répertoire privé servi sous `/review/index.html`. La galerie n’est chargée qu’à l’ouverture du lien. L’enveloppe `?capture&temoin=…` est réservée au contrôle des images. `?inspect` expose les instruments de mesure dans un profil de test. L’adresse normale n’expose pas cette interface.

## Vérifier

```sh
export Z=studies/piano-v2
export PIANO_PORT=5653
export PIANO_RUNS_DIR="$(mktemp -d "$HOME/.local/piano-v20-check.XXXXXX")"
node_modules/.bin/tsc --noEmit -p "$Z/tsconfig.json"
node_modules/.bin/biome check "$Z"
npm test
npm run typecheck
npm run lint
npm run build
npm run test:e2e
node "$Z/verify.mjs" "$PIANO_RUNS_DIR/final-ui"
node "$Z/resilience.mjs" "$PIANO_RUNS_DIR/final-resilience"
node "$Z/screens.mjs" "$PIANO_RUNS_DIR/final-screens"
node "$Z/transitions.mjs" "$PIANO_RUNS_DIR/final-transitions"
```

Les scripts Playwright ouvrent des profils temporaires. Chaque destination doit être nouvelle. [paired.mjs](paired.mjs) attend `KEY_REFERENCE`, le dossier privé contenant les 38 témoins originaux et leurs empreintes. [measure.mjs](measure.mjs) exige aussi le comparateur D et Do4 du commit de base, indiqué par `KEY_PORT`, 5624 par défaut. Exécuter les mesures séquentiellement, sans autre charge graphique.

```sh
node "$Z/paired.mjs" "$PIANO_RUNS_DIR/final-pairs"
node "$Z/measure.mjs" "$PIANO_RUNS_DIR/bench-desktop"
node "$Z/sync.mjs" "$PIANO_RUNS_DIR/sync-desktop"
for layout in tablet mobile; do
  PIANO_LAYOUT="$layout" PIANO_VIEWS=ensemble,action,escape PIANO_ORDERS=DKV,VKD PIANO_FRAMES=90 PIANO_WARM=24 node "$Z/measure.mjs" "$PIANO_RUNS_DIR/bench-$layout"
  PIANO_LAYOUT="$layout" PIANO_RUNS=ensemble:real:3,action:real:4,action:slow:2,coupe:real:3,coupe:slow:2 node "$Z/sync.mjs" "$PIANO_RUNS_DIR/sync-$layout"
done
node "$Z/film.mjs" "$PIANO_RUNS_DIR/film"
PIANO_FILM_DIR="$PIANO_RUNS_DIR/film" node "$Z/film-check.mjs" "$PIANO_RUNS_DIR/decoded"
```

Le film enregistre uniquement la page Playwright de cette étude et son mixage numérique. Sa compression et ses horodatages vidéo le destinent à la revue visuelle. Les mesures de synchronisation proviennent de la sonde AudioWorklet exécutée séparément.

Pour la galerie, fournir `ART_REFERENCE`, répertoire privé `data-piano-da-v2` du comparateur de la maquette, et `KEY_REFERENCE`. La galerie est facultative. Les témoins, le film, les mesures et les planches restent hors Git.

```sh
export PIANO_MOVIE="$PIANO_RUNS_DIR/film/geste.webm"
export PIANO_REVIEW="$PIANO_RUNS_DIR/review"
node "$Z/review.mjs" "$PIANO_REVIEW"
node "$Z/plates.mjs" "$PIANO_RUNS_DIR/plates"
cp "$PIANO_RUNS_DIR/plates/"*.png "$PIANO_REVIEW/"
node "$Z/review-check.mjs" "$PIANO_RUNS_DIR/layouts"
node "$Z/links.mjs" "$PIANO_RUNS_DIR/links"
```

Avant le contrôle des liens locaux, lancer le serveur de la version de revue avec le même `PIANO_REVIEW`. Le contrôle final passe par le vrai serveur sans substitution des fichiers de galerie. Utiliser `env -u PIANO_REVIEW node "$Z/review-check.mjs" "$PIANO_RUNS_DIR/live"`.

## Crédits

[Yamaha, mécanisme du piano à queue](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism003.html) · [Yamaha, rôle des étouffoirs](https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/) · [Dossier mécanique et sources](../grand-key/README.md) · [Salamander Grand Piano d’Alexander Holm](../../public/audio/salamander/credits.txt), CC BY 3.0 · [Licences graphiques](../../docs/piano-v2/README.md#crédits).
