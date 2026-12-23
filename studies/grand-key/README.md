# Du geste au son · un Do4 dans le piano D

Étude du 23 décembre 2026, validée pour la V2.0. La branche `codex/grand-key-poc` part de [D, f5dec3f](https://github.com/lgasteceau/inside-the-piano/commit/f5dec3f8a9fd3df7e91c9c292d2b07c73896d234). Loïc a validé D et le prototype mécanique Do4. Cette étude reste indépendante du site, des leçons et du piano droit. Le sens des indices est celui de la V1, Do4 = MIDI 60 = C4 international.

## Voir et écouter

- [Essayer le Do4](http://127.0.0.1:5624/) puis presser **Jouer Do4**. Le premier geste initialise les neuf échantillons de la V1. Pour tenir la touche, maintenir **K** ou le bouton **Maintenir**, puis relâcher. Une pression courte sur la touche 3D joue un cycle. Un appui immobile de 185 ms commence une tenue. Un glissement immédiat permet de tourner.
- [Fantôme à la frappe](http://127.0.0.1:5624/?vue=ghost&phase=strike), [échappement](http://127.0.0.1:5624/?vue=escape&phase=escapement), [attrape au rebond](http://127.0.0.1:5624/?vue=check&phase=rebound), [cordes en vibration](http://127.0.0.1:5624/?vue=vibration&phase=rebound), [étouffoir à la tenue](http://127.0.0.1:5624/?vue=mute&phase=held), [vue jusqu’au chevalet](http://127.0.0.1:5624/?vue=length). Les liens arrêtés sur une étape sont silencieux.
- [Clavier en temps réel](http://127.0.0.1:5624/?vue=clavier&vitesse=reel), [Do4 parmi ses voisines](http://127.0.0.1:5624/?vue=front&phase=held), [ensemble D](http://127.0.0.1:5624/?vue=ensemble&v=D) et [D originale](http://127.0.0.1:5612/?v=D&vue=ensemble). **V** alterne D et le Do4 actif sans déplacer la caméra. Le passage au témoin interrompt le son et garde la phase de retour. D est entière en contexte et limitée à ses pièces de Do4 dans les coupes.
- **Page ↑/↓** ou les neuf jalons commandent le pas à pas. L’avance sur _Frappe_ joue la note une seule fois. Le curseur et le retour arrière sont silencieux. Après une pause au-delà du contact, reprendre n’invente pas une nouvelle attaque. **Échap** revient au repos.
- Glisser, molette, pincement ou deux doigts pour le déplacement. Flèches, **+ / −**, **W A S D** et **R** pour la caméra. **L** masque les repères, **T** passe au-dessus. Le mouvement réduit conserve les positions clés. En cas de perte WebGL, le profil simplifié reprend la même horloge. En cas d’échec audio, la mécanique reste lisible et le prochain geste réessaie.
- [Planche interactive](http://127.0.0.1:5624/review/index.html) · [Film](http://127.0.0.1:5624/review/index.html#film) · [D validée](http://127.0.0.1:5469/?page=history&id=photod) · [Do4 dans Timeline](http://127.0.0.1:5469/?page=history&id=grandkey) · [Clavier D et Do4](http://127.0.0.1:5469/?a=photod&b=grandkey&vue=photokeys&part=50). La [recherche de direction artistique](http://127.0.0.1:5639/?page=history&id=ivoire) possède son propre catalogue.

## Construire sans intégrer

Depuis la racine du worktree avec les dépendances du verrou existant, les commandes suivantes écrivent dans un nouveau dossier privé. Choisir un port libre. Les outils de preuve utilisent Chrome stable dans des profils temporaires Playwright indépendants. Aucun compte n’est nécessaire.

```sh
umask 077
export RUN="$(mktemp -d "$HOME/inside-key-XXXXXXXX")"
export KEY_PORT=5626
export KEY_DIST="$RUN/demo"
G=studies/grand-key
node "$G/build.mjs"
node "$G/serve.mjs" "$KEY_PORT"
```

Le serveur écoute uniquement en boucle locale. Il n’expose aucun catalogue ni journal. Le build normal fonctionne sans galerie. Pour une revue complète, définir `VITE_REVIEW=1` à la construction et servir le dossier produit par `review.mjs` avec `KEY_REVIEW`. Les médias, tables et paquets de campagne restent hors Git. Les imports de code proviennent de D, du dossier commun des études et de la V1. L’application Next n’importe aucun module du prototype.

## Ce qui est réutilisé

- [Cinématique V1](../../src/lib/mechanics/kinematics.ts) et [types du piano](../../src/types/piano.ts). `motion.ts` appelle `computeActionState` sur le piano à queue, chapitre 1, pédales levées, sans amplification. L’enfoncement, les phases et le profil de rebond sont repris. Les angles absolus de la V1 étaient ceux du modèle pédagogique. Ils sont recalculés pour les pivots de D. La relation touche–marteau n’est donc pas une simple mise à l’échelle de l’animation V1.
- [Audio V1](../../src/lib/audio/audioEngine.ts) et [carte existante](../../public/piano-samples.json). `playback.ts` initialise le moteur, joue C4 à vélocité 0,72, puis libère la note sur le retour du feutre. La vitesse d’échantillon reste 1×. Le son échantillonné est indépendant de la vibration visuelle. Les neuf MP3 sont copiés intacts avec [leur crédit](../../public/audio/salamander/credits.txt). Salamander Grand Piano d’Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), via [Tone.js](https://github.com/Tonejs/audio/tree/master/salamander). La vidéo locale inclut le mix filtré et réverbéré de la V1, encodé en Opus.
- [Studio D](../grand-d/Studio.tsx), clavier, plan de cordes, laque, reflets, lumière et filtrage de D. `partition.ts` sépare les appels de construction avant mise en lots. En mode actif, quatre groupes de substitution évitent de superposer la touche, les trois segments vibrants, l’étouffoir et le marteau factice de D. Les pièces statiques originales restent disponibles pour le témoin. Les dégagements de la maquette concernent le lit de clavier, la joue avant, les barres d’ombre, le dessous du sommier et les traverses fictives. Un coude de 0,85 mm dans la partie basse de la tige voisine de Do♯ évite le passage du feutre. Aucune autre note ne joue.
- `keywork.ts`, `action.ts` et `anchors.ts` décrivent les profils, pivots, garnitures et fixations. Les appuis sectionnés, fragments de sommier et socle de démonstration aident à lire la coupe. Le pupitre et le couvercle sont déposés dans les vues de travail internes. `Scene.tsx` garde une caméra orthographique, sans éclatement de la mécanique. Le fantôme combine un rendu désaturé de la caisse avec la chaîne à sa position réelle. La géométrie demeure en place lorsqu’on change de vue.
- `finishes.ts` et `light.ts` utilisent le repère local des pièces pour le grain, les fibres et le métal, avec ombrage de proximité et pénombre au sol. En contexte, les surfaces visibles empruntent la finition de D. `unison.ts` déforme trois maillages avec points d’appui fixes. Le calcul à la demande s’arrête au repos et après dissipation visuelle en tenue.

## Géométrie et temps

Les pièces sont construites en millimètres et rendues en mètres. +Y est vertical, +Z pointe vers le pianiste. Les figures de profil utilisent [z, y]. Le Do4 part à x = −59,30 mm et rejoint le centre du chœur à x = −33,54 mm, z = 312 mm, y = 888 mm. Les trois brins sont espacés de 3,30 mm. La tangence se fait sous les fils. Le balancier est en [502, 715,5], le pivot du chevalet en [350, 758] et celui du marteau en [448, 802]. La distance de touche est prise à 218 mm de son balancier.

Le pilote est ajusté numériquement pour que le bâton rencontre la butée à l’échappement tout en poussant le rouleau. On intersecte les deux trajectoires circulaires au départ. Après libération, le marteau parcourt son vol libre et revient sur l’attrape portée par la touche. La fourche de répétition soutient le rouleau au retour et le bâton repasse en dessous. Le levier d’étouffoir repose sur la garniture arrière après rattrapage du jeu.

| Position     | Phase V1 | Touche ↓ mm | Écart vertical au marteau mm | Levée de l’étouffoir mm | Temps réel cible ms | Ralenti ms |
| ------------ | -------: | ----------: | ---------------------------: | ----------------------: | ------------------: | ---------: |
| Repos        |        0 |           0 |                           46 |                       0 |                   0 |          0 |
| Transmission |     0,21 |        5,18 |                        16,93 |                    2,32 |                  54 |        830 |
| Échappement  |     0,34 |        8,38 |                         1,35 |                    4,63 |                  84 |      1 420 |
| Frappe       |     0,44 |       10,10 |                            0 |                    5,86 |                  86 |      1 940 |
| Rebond       |     0,54 |       10,10 |                           15 |                    5,86 |                 111 |      2 420 |
| Tenue        |     0,65 |       10,10 |                           15 |                    5,86 |                 135 |      2 910 |
| Retour       |     0,79 |        6,06 |                        11,90 |                    2,96 |                 606 |      3 650 |
| Étouffement  |     0,93 |        2,02 |                        34,02 |                       0 |                 662 |      4 220 |
| Relâchement  |        1 |           0 |                           46 |                       0 |                 690 |      4 510 |

Le temps réel cible un exemple de frappe, sans mesure instrumentée de ce GB1K. La tenue automatique va jusqu’à 550 ms, ou 3 160 ms au ralenti. En commande maintenue, le retour attend la levée du doigt. Les deux instants de contact sont affichés même si une trame arrive en retard. À 60 Hz le vol libre de 2 ms est plus court qu’une trame. Le ralenti pédagogique dilate surtout cette partie et garde le timbre et la hauteur du son.

Les mesures indiquées sont verticales, à la couronne repérée du marteau. Une distance minimale à un fil au seul plan de frappe peut être différente lorsque le marteau décrit son arc. Les nombres caractérisent le modèle et ne donnent aucune tolérance de facture.

### Sources et écarts

- [Yamaha, action du piano à queue](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism003.html), [fonction de l’étouffoir](https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/) et [bois et feutres](https://usa.yamaha.com/musical-instruments/pianos/explore/musical-instrument-guide/piano/manufacturing/manufacturing002.html). [Schéma du manuel Steinway, p. 3](https://www.indyptg.org/PTG/SteinwayServiceManuals/Chp2.pdf#page=3). Figures consultées par lien, aucune photographie ou illustration du constructeur dans la scène.
- [Manuel de réglage Kawai, p. 15 à 24 du PDF](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=15). Les cibles 46 mm, 10,1 mm et 15 mm, ainsi que l’échappement choisi à 1,35 mm dans l’intervalle médium de 1 à 1,5 mm, donnent des ordres de grandeur. La géométrie interne du [Yamaha GB1K](https://europe.yamaha.com/en/musical-instruments/pianos/products/grand-pianos/gb1k/specs.html) n’a pas été relevée. Le plan de cordes demeure celui de D.
- Écart important du réglage d’étouffoir. Pour conserver le retour sur les cordes à la phase V1 0,93, le levier commence à bouger à 20 % de la course, vers la phase 0,082 et un écart de 34 mm au marteau. La V1 commence à 0,10. Le manuel Kawai donne le demi-parcours du marteau, 23 mm, pour le réglage de ses échantillons. Ce point doit être arbitré avec un technicien avant une intégration. Le jeu et la levée sont ici issus de la géométrie.
- [Goebl, Bresin et Galembo, JASA 2005](https://iwk.mdw.ac.at/goebl/papers/Goebl-Bresin-Galembo_JASA2005_PianoAction.pdf#page=10). La chronologie varie selon l’attaque. Une seule vélocité est proposée. La cinématique prescrit les poses, sans calcul des efforts, compression du feutre, inertie dynamique, friction ou répétition rapide. Les ressorts sont représentés. La corde utilise une enveloppe didactique de 2,1 mm, un fondamental visuel proche de 5,2 Hz et un second mode. Il ne faut en déduire ni la hauteur du son ni l’amplitude acoustique réelle.

## Protocole de validation

Les tests mécaniques inspectent 10 001 poses et, avec `KEY_N=200`, 201 positions de maillages face à 745 éléments proches. Les paires de surfaces autorisées sont les axes et leurs bagues, les assemblages de support, les portées et garnitures, les fils sur leurs appuis et les contacts fonctionnels. Les jonctions volontairement assemblées ne constituent pas une simulation de déformation. Le contrôle par surface et les positions discrètes ne prouvent pas l’absence de toute interférence entre deux échantillons.

À la frappe, le test trouve la surface du feutre à moins de 0,001 mm de chacun des trois brins. Le point de contrôle de l’attrape sur le maillage est à environ 0,003 mm de la queue au rebond. Les deux valeurs sont des vérifications numériques du dessin. Les pièces statiques de D n’ont pas été transformées en 87 mécaniques additionnelles.

### Résultats de la série de revue

Chrome 154.0.8037.99 en mode headless, WebGL 2, Apple M5, ANGLE Metal. Les colonnes D et Do4 mesurent le même binaire avec une caméra identique, la mécanique au repos et une orbite ±0,11 radian. 32 images de chauffe et 120 mesurées à chacun des quatre passages par version, en ordre alterné D/K, K/D, K/D, D/K. Le rendu peut s’arrêter à l’image fixe. Les intervalles GPU proviennent de `EXT_disjoint_timer_query_webgl2`, avec vérification de disponibilité et de validité. Un GPU à fréquence variable peut donner un résultat plus court même pour un dessin plus coûteux.

| Bureau 1 440 × 900 | GPU D médian ms | GPU Do4 médian ms | GPU Do4 p95 ms | Do4 im/s |
| ------------------ | --------------: | ----------------: | -------------: | -------: |
| Ensemble           |            5,97 |              7,86 |          11,27 |    60,01 |
| Clavier            |            6,41 |              6,16 |          10,09 |    60,01 |
| Cordes             |            7,98 |              8,16 |          10,96 |    60,00 |
| Mécanique isolée   |            2,61 |              3,60 |           8,55 |    60,00 |
| Fantôme            |            5,80 |              5,54 |           8,78 |    59,98 |
| Échappement        |            2,68 |              4,61 |           9,93 |    60,01 |

Les trois vues en contexte servent de comparaison directe. Dans les trois autres, la référence montre les éléments statiques de D extraits. Les contrôles tablette et mobile ont mesuré ensemble, mécanique et fantôme avec des tampons de 1 536 × 1 152 et 585 × 1 266. Les douze comparaisons totalisent 11 520 intervalles, aucun au-delà de 25 ms dans cette série. Ces mesures n’engagent ni un appareil physique ni une autre configuration graphique.

La sonde `sound-probe.mjs` est injectée dans une page isolée utilisée seulement par les tests. Elle observe un seul départ du tampon C4 et un seul ordre de relâchement sur chacun des 31 cycles PC et mobile, dont deux chargements initiaux de 231,1 et 207,6 ms. Les 29 cycles chauds comportent 22 lectures réelles et 7 ralenties. Le moteur appelle l’attaque sur la trame du contact et le relâchement sur celle de l’étouffement. Les premiers échantillons au-dessus de 0,0005 en valeur absolue arrivent à 8,15 ms de la fin de soumission de la frappe en médiane et à 13,48 ms au p95, sur l’horloge du contexte audio. Le déclenchement du relâchement suit le retour du feutre de 0,20 ms en médiane. Le filtre, l’enveloppe de relâchement de 320 ms et la réverbération V1 subsistent. La cadence médiane en lecture à chaud est 60,00 im/s. La frappe réelle chaude est mesurée à 98,1 ms en médiane après démarrage de l’horloge.

La mesure utilise le signal numérique de la page, sans microphone. Au pas de 128 échantillons à 48 kHz, le temps courant de l’AudioContext est quantifié. La soumission graphique ne dit pas quand la dalle affiche une image. Aucune latence acoustique physique n’est mesurée. La vidéo est une aide à la lecture et passe par un encodage indépendant.

### Reproduire les essais

Les scripts suivants prennent une destination **inédite**, dans un dossier privé hors dépôt. Les répertoires sont créés en mode privé. Laisser le serveur de test actif sur le port choisi et exporter les mêmes variables dans le terminal d’essai. Pour reconstruire la galerie, activer les liens en construisant avec `VITE_REVIEW=1`. Indiquer `KEY_REFERENCE` uniquement si l’on dispose du dossier de preuves original de D contenant `captures.json` et ses PNG. En son absence, les comparaisons internes restent possibles. La génération de la revue complète exige les quatre correspondances d’archive.

```sh
node_modules/.bin/tsc --noEmit -p "$G/tsconfig.json"
node_modules/.bin/biome check "$G"
KEY_N=200 KEY_OUT="$RUN/contact-data.txt" node_modules/.bin/vitest run "$G"
node "$G/verify.mjs" "$RUN/interactions"
node "$G/capture.mjs" "$RUN/paired"
node "$G/measure.mjs" "$RUN/desktop"
KEY_LAYOUT=tablet KEY_VIEWS=ensemble,action,ghost node "$G/measure.mjs" "$RUN/tablet"
KEY_LAYOUT=mobile KEY_VIEWS=ensemble,action,ghost node "$G/measure.mjs" "$RUN/mobile"
node "$G/sync.mjs" "$RUN/audio"
KEY_LAYOUT=mobile KEY_RUNS=action:real:5,ghost:slow:2,clavier:real:3 node "$G/sync.mjs" "$RUN/touch"
node "$G/film.mjs" "$RUN/film"
node "$G/review.mjs" "$RUN/review" "$RUN"
KEY_PORT=5627 node "$G/verify-review.mjs" "$RUN/board-checks" "$RUN" "$RUN/review"
```

Le dernier contrôle ouvre uniquement son propre serveur sur un second port libre, produit les deux planches PNG et l’affiche du film, vérifie les chapitres, les pistes et les interactions, puis ferme son serveur temporaire. `index-webm.mjs` ajoute la durée et les points d’accès au fichier de Chrome, avec comparaison octet par octet des blocs audio et vidéo. [Spécification des éléments Matroska](https://www.matroska.org/technical/elements.html) et [guide du conteneur WebM](https://www.webmproject.org/docs/container/).

Les valeurs et identifiants de campagne de cette revue sont privés. Les 19 paires contrôlent pose, cible, zoom, projection, quaternion, format et retour pixel à pixel. Les quatre témoins du piano complet sont identiques aux originaux de D par SHA-256. Dans Timeline, quatre vues historiques utilisent le protocole commun de studio. Les quinze paires internes gardent le mode double tant que Loïc n’a pas certifié le cadrage. La planche locale autorise l’examen au volet.
