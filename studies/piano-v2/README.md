# Inside the Piano · Navigation II

[Essayer II](http://127.0.0.1:5675/) · [Anatomie](http://127.0.0.1:5675/?mode=anatomie&piece=lyre) · [Comprendre](http://127.0.0.1:5675/?mode=comprendre&phase=echappement) · [Témoin I](http://127.0.0.1:5674/) · [Comparer I et II](http://127.0.0.1:5469/?a=pianonav&b=pianonav2&vue=v20observer&part=50)

Ce prototype en revue part de la V2.1 au commit `b9ccdc8`. Depuis la racine du dépôt, après installation des dépendances, lancer `node studies/piano-v2/build.mjs && node studies/piano-v2/serve.mjs`. Le serveur local utilise le dossier `build/piano-nav2` et le port 5675. Pour relancer le témoin I si nécessaire, conserver son build et lancer `PIANO_DIST="$PWD/build/piano-v2" node studies/piano-v2/serve.mjs 5674`.

Le trois-quarts à 39° met le clavier en avant. Sur grand écran les contrôles occupent les côtés. Les vues Profil et Dessus restent disponibles. La caméra prend temporairement du recul pour le passage des pièces mobiles. En portrait, les commandes de visibilité et d’isolation précèdent la fiche.

## Reproduire les contrôles

Depuis `studies/piano-v2`, utiliser Chrome et des dossiers de sortie inédits hors du dépôt.

- `node framing.mjs /chemin/prive/cadrages` compare les deux serveurs aux mêmes dimensions. La silhouette est mesurée par son contour sombre. Pour le clavier, le test cherche le premier et le dernier point clair sur le bord frontal projeté des touches blanches. Le résultat varie de quelques pixels selon le lissage.
- `node edge-check.mjs` examine les deux pixels de bord des images rendues sur les douze transitions entre configurations. La lecture des pixels ralentit le rendu et ne convient pas à une mesure de fluidité.
- `node navigation-check.mjs /chemin/prive/navigation` vérifie les onglets, les masques, la restauration et le Do4. `PIANO_LAYOUT=pc,tablet,mobile node verify.mjs /chemin/prive/parcours` couvre les gestes et le clavier.

## Utilisation

- **Observer (O)** présente le modèle D. Activer les repères avec L puis choisir une pièce. La cible, l’orientation et le zoom relatif restent identiques quand la scène change de taille.
- **Anatomie (N)** relie neuf entrées à la scène. Essayer de masquer le clavier, passer les pédales en translucide, isoler la mécanique puis restaurer. Le retour à Observer montre toutes les pièces. Les masques restent mémorisés dans Anatomie pendant la session. En portrait, faire défiler la page depuis la fiche pour atteindre la frise.
- **Comprendre (C)** reprend le Do4 à la phase courante. L’éclaté utilise les groupes statiques du D. Isoler la mécanique montre le mécanisme articulé du Do4 en position assemblée. Sans WebGL, les fiches et la coupe restent consultables.

## Référence V2.1

Les liens et résultats ci-dessous concernent la version de référence sur le port 5660.

Étude du 24 décembre 2026 validée par Loïc sur `codex/piano-v2-1`. La [V2.0 validée](http://127.0.0.1:5650/) reste disponible au [commit a62df3b](https://github.com/lgasteceau/inside-the-piano/commit/a62df3b9437676ebcf2f728e9581ce5d90dbabd1). La [variante D](../grand-d/README.md), la [mécanique validée](../grand-key/README.md), la [maquette Ivoire & Papier](../../docs/piano-v2/README.md), les leçons et la V1 gardent leurs propres points d’entrée. L’étude reste limitée au Do4 du piano à queue.

[Manipuler le piano](http://127.0.0.1:5660/) · [Voir la mécanique](http://127.0.0.1:5660/?mode=comprendre&phase=echappement&plan=detail&detail=escape) · [Comparer aux photos](http://127.0.0.1:5660/review/index.html?photo=levers-rouleau#photos) · [Suivre l’étouffoir](http://127.0.0.1:5660/review/index.html?instant=levee#reglage) · [Voir le film](http://127.0.0.1:5660/review/geste.webm) · [Historique privé](http://127.0.0.1:5469/?page=history&id=pianov21)

## Essayer le geste

1. Dans **Observer**, tourner l’instrument, zoomer et choisir une pièce. Passer de Fermé à Ouvert, Démonté puis [Éclaté](http://127.0.0.1:5660/?configuration=eclate). Jouer. Les ensembles se rapprochent. Le geste démarre après soumission de la vue assemblée. Au retour, vérifier la même orientation, les calques et les repères.
2. Choisir Clavier puis **Centrer**. Cliquer sur le [Do4](http://127.0.0.1:5660/?piece=keys&macro=1) ou le maintenir enfoncé. Le glissement fait tourner la vue. La molette ou le pincement change le zoom.
3. Choisir **De la touche au marteau**. La caisse devient transparente, la mécanique occupe la scène. Suivre la course du bâton sous le rouleau au ralenti, ou passer d’un arrêt au suivant. Essayer **Détail** puis **En place**.
4. Appuyer sur **Temps simulé**. La frise principale accorde une place égale aux huit phases. Le panneau situe les événements dans le temps et propose cinq arrêts silencieux, dont le [départ de levée](http://127.0.0.1:5660/?mode=comprendre&plan=detail&detail=mute&phase=levee) et le [retour du feutre](http://127.0.0.1:5660/?mode=comprendre&plan=detail&detail=mute&phase=etouffement). Les temps décrivent le geste automatique. Une tenue libre dépend du doigt.
5. Ouvrir la [coupe](http://127.0.0.1:5660/?mode=comprendre&plan=coupe&phase=retour). Glisser sur le schéma ou la frise. Sur ordinateur et tablette, la petite vue 3D suit le geste. Passer en mode Observer puis revenir. L’arrêt, la pièce sélectionnée et le cadrage personnel restent en mémoire. Une lecture en cours se met en pause au changement de mode.

**Clavier.** O et C changent de mode. Espace lance ou suspend la lecture. K maintient le Do4. Page précédente et Page suivante changent de phase. Les flèches servent à la rotation ou, lorsque la frise a le focus, au déplacement d’une phase. Les touches +, − et R contrôlent le zoom et le retour au cadre initial. Le menu détaille les raccourcis et permet de copier le lien vers la vue active.

**Tactile.** Utiliser un doigt pour tourner, deux pour déplacer ou pincer. En petit format, faire défiler depuis le texte ou l’en-tête. Les descriptions scientifiques et les huit noms d’étape restent les mêmes. Les repères secondaires s’effacent s’ils se chevauchent. Les pédales sont décrites et restent levées.

## Réglage et temps du geste

[regulation.ts](regulation.ts) réutilise les pivots de la [mécanique Do4](../grand-key/motion.ts). Les réglages de référence viennent du _Grand Piano Regulation Manual_ de Kawai. L’enveloppe du piano D est proche des dimensions d’un [Yamaha GB1K](https://europe.yamaha.com/en/musical-instruments/pianos/products/grand-pianos/gb1k/specs.html). Les réglages ci-dessous sont une transposition pédagogique. Aucun de ces chiffres ne vient d’un relevé sur un GB1K.

| Repère du manuel                                                                                                                     |     V2.0 |     V2.1 | Interprétation                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------: | -------: | ------------------------------------------------------------------ |
| [Enfoncement de touche blanche, p. 13](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=13) | 10,10 mm | 10,10 mm | Bas de la plage de 10,1 à 10,3 mm                                  |
| [Distance au repos, p. 17](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=17)             |    46 mm |    46 mm | Sommet du marteau aux cordes                                       |
| [Départ de la levée, p. 24](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=24)            |  ≈ 34 mm |    23 mm | Écart entre marteau et cordes au début de la montée de l’étouffoir |
| [Échappement, p. 15](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=15)                   |  1,35 mm |  1,50 mm | Choix du médium dans la figure                                     |
| [Attrape, p. 20](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=20)                       |    15 mm |    15 mm | Distance aux cordes après le rebond                                |

La recherche par dichotomie du point à 23 mm donne une touche enfoncée de 4,02 mm dans cette géométrie. Le retour du feutre sur les cordes intervient au même enfoncement. Le marteau soutenu par le levier de répétition est alors à 21,23 mm. Le calcul du pilote, des butées et des contacts impose les poses. La chute statique sous pression très lente, la souplesse des matériaux, le frottement et les forces restent à examiner avec un technicien. Les vibrations sont ralenties et amplifiées. La coupe simplifie les épaisseurs.

[clock.ts](clock.ts) reprend les durées de [lecture du Do4](../grand-key/playback.ts). Le geste automatique prévoit le départ de levée vers 42 ms, l’échappement à 84 ms, la frappe à 86 ms, le début du relâchement à 550 ms, le contact du feutre vers 634 ms et le repos à 690 ms. À 60 images par seconde, les 2 ms de vol libre exigent le ralenti ou le pas à pas pour distinguer l’échappement de la frappe. Le ralenti vise 1 940 ms à la frappe et 4 510 ms au repos. Les temps affichés gardent la référence du geste réel simulé.

Le [moteur audio V1](../../src/lib/audio/audioEngine.ts) initialise neuf échantillons locaux et joue le C4 à vélocité 0,72. Le pas vers Frappe déclenche l’attaque. La consultation, le défilement continu et la marche arrière restent silencieux. Le retour du feutre commande le relâchement musical. L’enveloppe et la réverbération peuvent rester audibles ensuite. La sonde AudioWorklet observe le graphe numérique avant la sortie physique.

## Construction et lecture des images

- [rig.ts](rig.ts), [linkage.ts](linkage.ts), [hardware.ts](hardware.ts), [pilot.ts](pilot.ts) et [repetition.ts](repetition.ts) construisent les leviers, rouleau, fourche, bagues et axes, vis, pilote percé, supports et ressort du Do4. Le bâti de démonstration facilite la lecture de la note isolée. Les modèles du [catalogue Renner, p. 12](https://rennerusa.com/wp-content/uploads/2021/07/Renner-USA-Piano-Action-Parts-Catalog.pdf#page=12) et [p. 26](https://rennerusa.com/wp-content/uploads/2021/07/Renner-USA-Piano-Action-Parts-Catalog.pdf#page=26) servent de références pour le ressort et la présentation.
- [stock.ts](stock.ts), [nap.ts](nap.ts) et [surfaces.ts](surfaces.ts) placent les veines, le bois de bout, le relief des feutres, le cuir et le brossage du métal dans le repère des pièces. Les ombres de proximité complètent l’éclairage. La laque et les alliages reflètent le studio selon le regard. Les photographies restent dans la galerie privée. La scène est procédurale.
- [Stage.tsx](Stage.tsx) rend à la demande. [filter.ts](filter.ts) double la définition des détails sur une cible compatible, sous deux millions de pixels et à densité modérée. La [vignette](vignette.ts) de la grande coupe utilise au maximum 24 % des pixels du tampon principal. Elle disparaît sur téléphone. [Paper.tsx](Paper.tsx) reste disponible en cas de perte de WebGL.
- [camera.ts](camera.ts), [layers.ts](layers.ts) et [casing.ts](casing.ts) séparent l’interpolation du regard de la rotation autour des charnières, du déplacement de la béquille et de l’éclaté. La présentation éclatée est une convention de lecture. [visit.ts](visit.ts) gère les interruptions, la mémoire des cadrages et le retour après audition.
- [regulation.test.ts](regulation.test.ts) parcourt 10 001 poses analytiques. [interference.test.ts](interference.test.ts) interroge les triangles des pièces et des voisins de D aux positions échantillonnées. Les contacts voulus, les garnitures compressibles et les assemblages fixes ont des règles dédiées. Ce contrôle discret laisse ouverts les phénomènes entre poses et les déformations.

## Trois colonnes, droits et précision

Les trois champs rapprochent une photographie, le témoin V2.0 et le candidat V2.1 au repos. Chaque sujet comporte trois cadrages. [landmarks.mjs](landmarks.mjs) consigne les repères choisis et les cadres. [angles.mjs](angles.mjs) vérifie que la projection, l’orientation, le zoom et la position des deux rendus sont les mêmes. Les prises de vue de référence sont en perspective inconnue. Le rapprochement emploie une caméra orthographique, un recadrage proportionnel et les marges nécessaires. Aucun étirement local. L’erreur affichée est la distance entre deux repères rapportée à la largeur du cadre. Un point unique ne suffit pas à vérifier l’angle.

| Planche                                                                  | Photographie d’origine                                                                                                                                | Auteur et statut                                                                                          | Limite principale                                                               |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [Bâton et rouleau](http://127.0.0.1:5660/review/planche-levers.png)      | [Calgary · mécanismes](https://commons.wikimedia.org/wiki/File:Grand_piano_action_-_lots_of_levers,_at_piano_shop_Steinway_Pianos_of_Calgary.jpg)     | Rhona-Mae Arca · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)                                | Plusieurs mécaniques en enfilade, modèle inconnu                                |
| [Chevalet de mécanique](http://127.0.0.1:5660/review/planche-berlin.png) | [Berlin · action d’un piano à queue](https://commons.wikimedia.org/wiki/File:Berlin-_Musical_instruments-_Action_of_the_Grand_Piano_-_4050.jpg)       | © Jorge Royan / http://www.royan.com.ar / [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Support commun à plusieurs notes                                                |
| [Échappement](http://127.0.0.1:5660/review/planche-reglage.png)          | [Double échappement](https://commons.wikimedia.org/wiki/File:Double_escapement1.jpg)                                                                  | Gérard Delafond · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)                         | Numéros présents sur le cliché, modèle inconnu                                  |
| [Marteau](http://127.0.0.1:5660/review/planche-head.png)                 | [Marteaux Boston à Calgary](https://commons.wikimedia.org/wiki/File:Grand_piano_action_-_Piano_Hammers,_at_piano_shop_Steinway_Pianos_of_Calgary.jpg) | Rhona-Mae Arca · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)                                | Série et registre non précisés                                                  |
| [Étouffoir](http://127.0.0.1:5660/review/planche-etouffoir.png)          | [Piano hammers](https://commons.wikimedia.org/wiki/File:Piano_hammers.jpg)                                                                            | Jean-Etienne Poirrier · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)                   | Matières seulement. Deux cordes filées du grave contre trois cordes nues du Do4 |
| [Ensemble](http://127.0.0.1:5660/review/planche-mim.png)                 | [Flügelmechanik MIM](https://commons.wikimedia.org/wiki/File:Fl%C3%BCgelmechanik_MIM.jpg)                                                             | Museumsinsulaner · domaine public                                                                         | Mécanique de musée, modèle inconnu                                              |

Les fichiers originaux restent intacts et privés hors Git. Les recadrages sont placés sous les licences d’origine, avec attribution et renvoi aux fiches. Le code de la galerie n’accorde aucun droit supplémentaire sur ces photographies.

## Construire en local

Après installation des dépendances du verrou et de Chrome, depuis le worktree isolé. Choisir un port libre. Les dossiers de preuves doivent être neufs et privés, hors du dépôt.

```sh
umask 077
export Z=studies/piano-v2
export PIANO_PORT=5663
export PIANO_DIST="$(mktemp -d "$HOME/.local/piano-v21.XXXXXX")"
node "$Z/build.mjs"
node "$Z/serve.mjs" "$PIANO_PORT"
```

Ce build fonctionne seul. Pour préparer la revue, construire avec `VITE_REVIEW=1` et indiquer à `serve.mjs` le futur dossier `PIANO_REVIEW`. Seuls les fichiers autorisés de la démo et de la galerie répondent sur `127.0.0.1`. Les vues `?capture&temoin=…` servent à la comparaison, le paramètre `?inspect` aux sondes.

## Reproduire les contrôles

Dans un second terminal avec les mêmes variables et un dossier neuf. Les tests Playwright sont sans fenêtre et utilisent des profils temporaires. Le port 3100 doit être libre pour la V1.

```sh
umask 077
export PIANO_RUNS_DIR="$(mktemp -d "$HOME/.local/piano-v21-tests.XXXXXX")"
R="$PIANO_RUNS_DIR"
node_modules/.bin/tsc --noEmit -p "$Z/tsconfig.json"
node_modules/.bin/biome check "$Z"
PIANO_N=200 PIANO_CONTACTS="$R/contact.txt" npm test
npm run typecheck
npm run lint
npm run build
npm run test:e2e -- --output "$R/v1"
node "$Z/verify.mjs" "$R/final-ui"
node "$Z/chronology-check.mjs" "$R/final-chronology"
node "$Z/resilience.mjs" "$R/final-resilience"
node "$Z/screens.mjs" "$R/final-screens"
node "$Z/transitions.mjs" "$R/final-transitions"
node "$Z/configurations.mjs" "$R/final-config"
```

Les contrôles suivants nécessitent le serveur V2.0 sur 5650 et `V20_RUNS`, racine privée de ses captures approuvées. Chaque série inspecte les poses et les empreintes des fichiers. Les mesures de rendu et de son s’exécutent successivement, en limitant les autres charges graphiques.

```sh
export WITNESS_PORT=5650
PIANO_PORT="$WITNESS_PORT" node "$Z/transitions.mjs" "$R/witness-transitions"
PIANO_PORT="$WITNESS_PORT" node "$Z/angles.mjs" "$R/witness-angles"
V20_ANGLES="$R/witness-angles" node "$Z/angles.mjs" "$R/final-angles"
V20_REFERENCE="$V20_RUNS/final-pairs" node "$Z/paired.mjs" "$R/final-pairs"
node "$Z/landings.mjs" "$R/final-contacts"
PIANO_FRAMES=32 node "$Z/shimmer.mjs" "$R/final-shimmer"
PIANO_VIEWS=ensemble,clavier,cordes,action,ghost,escape,strike,mute node "$Z/measure.mjs" "$R/bench-desktop"
for layout in tablet mobile; do
  PIANO_LAYOUT="$layout" PIANO_VIEWS=ensemble,action,escape PIANO_ORDERS=AB,BA PIANO_FRAMES=90 PIANO_WARM=24 node "$Z/measure.mjs" "$R/bench-$layout"
done
for edition in witness-sync sync; do
  port="$PIANO_PORT"
  if [ "$edition" = witness-sync ]; then port="$WITNESS_PORT"; fi
  PIANO_PORT="$port" node "$Z/sync.mjs" "$R/$edition-desktop"
  for layout in tablet mobile; do
    PIANO_PORT="$port" PIANO_LAYOUT="$layout" PIANO_RUNS=ensemble:real:3,action:real:4,action:slow:2,coupe:real:3,coupe:slow:2 node "$Z/sync.mjs" "$R/$edition-$layout"
  done
done
node "$Z/film.mjs" "$R/film"
PIANO_FILM_DIR="$R/film" node "$Z/film-check.mjs" "$R/decoded"
```

Le film enregistre uniquement la page Playwright de cette étude et son mixage numérique. La compensation facultative `PIANO_MOVIE_OFFSET` en millisecondes s’applique à cette seule piste d’enregistrement après essai du délai de capture. Le lecteur de contrôle du WebM de Chrome replace les attaques sur les horodatages des blocs Opus et repère la première image encodée après le transfert du geste. Ce rapprochement reste approximatif à la cadence de capture. Employer [sync.mjs](sync.mjs) pour les mesures de synchronisation. [shimmer.mjs](shimmer.mjs) compare les résidus de luminance de deux rotations avec et sans suréchantillonnage. Sa lecture de pixels est séparée des mesures de cadence de [measure.mjs](measure.mjs). Les résultats mobiles sur ordinateur correspondent à la taille, à la densité et au tactile simulés.

Pour fabriquer les planches, `PIANO_PHOTOS` doit contenir les six originaux autorisés et un fichier de provenance JSON par sujet de [documents.mjs](documents.mjs). Chaque paire de fichiers porte le nom de la clé, suivi de `.jpg` et `.json`. Le JSON fournit `name`, `title`, `source`, `licence`, `author` et `sha256`. Vérifier les droits et la correspondance aux originaux avant toute substitution. La galerie est facultative.

```sh
export PIANO_MOVIE="$R/film/geste.webm"
export PIANO_REVIEW="$R/review"
node "$Z/review.mjs" "$PIANO_REVIEW"
node "$Z/plates.mjs" "$R/plates"
cp "$R/plates/"*.png "$PIANO_REVIEW/"
node "$Z/review-check.mjs" "$R/layouts"
node "$Z/links.mjs" "$R/links"
env -u PIANO_REVIEW node "$Z/review-check.mjs" "$R/live"
```

Le dernier passage interroge vraiment le serveur de revue sans substitution. Il faut l’avoir lancé avec le même chemin `PIANO_REVIEW`.

## Crédits complémentaires

[Yamaha, mécanisme du piano à queue](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism003.html) · [Yamaha, rôle des étouffoirs](https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/) · [Dossier mécanique et sources](../grand-key/README.md) · [Salamander Grand Piano d’Alexander Holm](../../public/audio/salamander/credits.txt), CC BY 3.0 · [Licences graphiques](../../docs/piano-v2/README.md#crédits).
