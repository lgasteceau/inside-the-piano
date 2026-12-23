# Piano à queue · étude D

Examen du 23 décembre 2026 à partir de `5f70e06` et de Three.js r188. Cette étude autonome importe le modèle C de [l’étude précédente](../grand/). Le laboratoire, ses leçons, ses sons et le piano droit restent hors du périmètre. Aucun changement de route ou de dépendance de l’application. La diffusion et le choix d’intégration restent à décider par Loïc.

## Ordre de revue

1. [Photo et rendu de la même vue](http://127.0.0.1:5612/review/planche.html?vue=gb300). Commencer par le bord du couvercle, les pieds puis le reflet sur la joue droite. Faire glisser le rideau. Comparer les angles fermés et le cylindre. Terminer par le clavier, la lyre et la plongée intérieure.
2. [Instrument manipulable](http://127.0.0.1:5612/?v=D&vue=gb300). Glisser pour tourner, molette pour zoomer, clic droit pour déplacer. Au toucher, pincer ou déplacer à deux doigts. `R` rétablit le cadrage. `C` et `D` figent la rotation à la même pose. La lampe change l’éclairage de D. C garde son studio. Le diaphragme change de projection. Le mode Atelier dépose couvercle, béquille et pupitre sur les deux instruments.
3. [35 confrontations en studio](http://127.0.0.1:5612/review/comparaison.html?vue=open&mode=rideau). Examiner les spires de cuivre et leurs derniers tours, l’âme à nu entre les pointes, les ombres dans les ouïes et le filet de feutre derrière les dièses. La vue fermée historique garde le clavier visible dans C et D. Sur les vues GB1K 306, 307 et 308, D ferme aussi le cylindre. C présente ses touches.
4. [Rotation C/D et mesures](http://127.0.0.1:5612/review/films.html?film=duo). Les deux moitiés utilisent la même pose calculée à chaque image. Voir aussi les deux rotations complètes, le film dans la salle et les onze gros plans animés. La page donne accès aux planches imprimables de rendus seuls.
5. [Timeline privée, comparaison historique](http://127.0.0.1:5469/?a=photoc&b=photod&vue=photoopen&part=50) et [lecteur des 35 paires](http://127.0.0.1:5613/?a=photocangles&b=photod&vue=studiogb300&part=50). Utiliser « Photo C · Candidat » pour les 19 vues d’origine et « Photo C · Angles » pour les 16 ajouts. La déclaration des vues superposables de l’historique est conservée. Le lecteur privé 5613 étend cette seule liste pour la revue. Les sept rendus en salle sont disponibles à part dans D. Aucune validation humaine n’est enregistrée.

## Référence visuelle et droits

L’[annonce de Toyo Piano](https://toyo-piano.com/used/gb1k/) montre le GB1K noir de série J3049585, fabrication 2013. Les références [300](https://toyo-piano.com/wp-content/uploads/300.jpg), [306](https://toyo-piano.com/wp-content/uploads/306.jpg), [307](https://toyo-piano.com/wp-content/uploads/307.jpg), [308](https://toyo-piano.com/wp-content/uploads/308.jpg), [302](https://toyo-piano.com/wp-content/uploads/302.jpg), [305](https://toyo-piano.com/wp-content/uploads/305.jpg) et [304](https://toyo-piano.com/wp-content/uploads/304.jpg) montrent le même exemplaire. Date de prise de vue inconnue. Consultation du 23 décembre 2026.

La planche privée demande au navigateur de lire l’image choisie directement chez Toyo, sans envoi du référent. L’ouverture de cette page contacte donc le site du vendeur. Les originaux et les marques restent la propriété de leurs ayants droit. Aucune autorisation de redistribution présumée. Aucun original, cache de photo, extrait, décor photographique ou image comparative contenant la photo n’est livré. Sans accès à l’hôte, la planche conserve un lien et le rendu local. Les vidéos, le modèle, les planches imprimables et Timeline sont indépendants du vendeur. Le monogramme, l’inscription Sourceae et la rosace sont originaux.

La [fiche de Yamaha Europe](https://europe.yamaha.com/en/musical-instruments/pianos/products/grand-pianos/gb1k/specs.html) indique 1 460 × 990 × 1 510 mm, largeur × hauteur × profondeur. L’encombrement calculé de D fermé est 1 460 × 989,95 × 1 510,07 mm. En position ouverte, quincaillerie comprise, il est d’environ 1 473 × 1 680 × 1 510 mm. L’ouverture de 27,8° est déduite des clichés. L’hypothèse de C s’appuyait sur la version Silent. Aucune cote intérieure de fabrication n’est revendiquée.

La disposition suit la logique du laboratoire. Voir [Yamaha sur les cordes](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism004.html), [le montage](https://www.yamaha.com/en/musical_instrument_guide/piano/manufacturing/manufacturing003.html) et [la pratique de l’entaillage des chevalets chez Yun’s Piano Service](https://www.yunspianoservice.com/shop-notes/bridge-notching-practice). D garde 33 basses filées et 179 fils clairs. Ces nombres décrivent le modèle pédagogique. La répartition exacte du GB1K reste inconnue.

## Calage de la perspective

Les points manuels de [landmarks.mjs](landmarks.mjs) ne servent qu’à mesurer la projection. Estimation conjointe de l’enveloppe et des poses à partir des quatre vues d’ensemble, puis réglage des angles de détail. Les paramètres définitifs sont dans [camera.ts](camera.ts). [extra.mjs](extra.mjs) applique la projection réelle de Chrome aux repères du modèle. La distance est mesurée en pixels dans l’image de 1 000 × 750, sans déformation de l’image, étirement indépendant des axes ou correction de distorsion. Les repères de réglage ne constituent pas une validation métrologique indépendante.

| Vue                       | Repères | Champ horizontal | Médiane en px | Maximum en px |
| ------------------------- | ------: | ---------------: | ------------: | ------------: |
| 300 · Trois quarts ouvert |      26 |            65,3° |          2,89 |          5,96 |
| 306 · Cylindre fermé      |      24 |            63,8° |          2,79 |         10,10 |
| 307 · Plongée fermée      |      16 |            62,4° |          2,26 |         13,76 |
| 308 · Profil aigu         |      15 |            64,2° |          2,29 |          5,85 |
| 302 · Clavier             |      25 |            62,7° |          2,81 |         12,28 |
| 305 · Lyre                |      14 |            51,3° |          7,99 |         19,29 |
| 304 · Intérieur           |      16 |            77,0° |         10,78 |         56,77 |

Trois contrôles complémentaires sur 300 donnent des écarts de 8,52 px à l’appui haut, 8,88 px à la signature et 11,45 px sur la courbe. L’épaule droite reste un peu pleine. Sur 305, les protections en plastique masquent une partie des pédales. Elles sont absentes du modèle. Sur 304, le point théorique du pupitre est hors cadre et la deuxième ouïe est décalée de 23,4 px. La reprise de la branche en fonte ramène l’écart de la quatrième ouïe de 52,9 à 8,9 px. Après exclusion des deux étouffoirs dont les points ont été redéfinis, la médiane intérieure sur les 14 repères restants passe de 15,0 à 9,9 px. L’écart géométrique ne mesure ni les couleurs ni le réalisme.

## Choix de rendu et limites

- **Laque et lumière.** [Studio.tsx](Studio.tsx), [room.ts](room.ts) et [surfaces.ts](surfaces.ts) associent des reflets plans calculés en mouvement à des sources analytiques sur les surfaces courbes. Le cylindre réfléchit le clavier, la moulure en donne une seconde image comprimée. Les lames du parquet, rideaux, cloisons et sources hors champ sont une interprétation. L’éclairage indirect et les ombres de contact restent approximés. Les vernis sont trop réguliers.
- **Profils.** [cabinet.ts](cabinet.ts), [hardware.ts](hardware.ts) et [keyboard.ts](keyboard.ts) définissent ceinture, joues, retour de couvercle, charnières, pieds effilés, montants, mortaises du pédalier, feutres, touches et biseaux. La couronne des dièses est arrondie et ses normales sont continues. Le laiton paraît neuf.
- **Cadre.** [foundry.ts](foundry.ts) construit l’embranchement de fonte, les lèvres d’ouïes et les bossages. [contact.ts](contact.ts) place les contacts aux fixations. Les creux et le chant sont en relief. La granulation est procédurale.
- **Vibration.** [winding.ts](winding.ts), [notching.ts](notching.ts) et [span.ts](span.ts) relient les fils aux 123 ancrages via les deux rangs de pointes et les 88 portées. Les boucles et les tours terminaux du cuivre sont géométriques. La section longue utilise un pas analytique filtré. La régularité des spires et la répétition du feutre restent perceptibles en macro. [instrument.test.ts](instrument.test.ts) vérifie notamment 424 contacts, les rayons dans les ouïes, les appuis de boulons et le repli du couvercle.
- **Stabilité en mouvement.** [filter.ts](filter.ts) et [film.ts](film.ts) combinent une résolution interne supérieure, plafonnée, et le multisampling. La compression des hautes lumières intervient avant la reconstruction du passage visible. Les miroirs restent linéaires. Les surfaces brillantes coûtent plus de temps GPU. Le test temporel mesure la variation d’erreur face à une référence calculée à résolution double, en gardant les reflets mobiles.

## Reproduire localement

Depuis la racine du worktree avec ses dépendances et Google Chrome installé. Utiliser un dossier neuf hors Git. Ces commandes gardent le serveur de revue existant sur son port. Choisir un autre port local libre si nécessaire. Pour examiner le modèle seul, omettre `VITE_REVIEW=1`. La page de revue nécessite les étapes de fabrication ci-dessous.

```sh
umask 077
export S=studies/grand-d
export GRAND_PORT=5614
export OUT="$(mktemp -d "$HOME/inside-grand-XXXXXXXX")"
export GRAND_DIST="$OUT/demo" GRAND_REVIEW="$OUT/review"
mkdir "$GRAND_REVIEW" "$OUT/measures"
VITE_REVIEW=1 node "$S/build.mjs"
node "$S/serve.mjs" "$GRAND_PORT"
```

Pour régénérer les données, ouvrir un autre terminal et reprendre les mêmes valeurs de `OUT`, `GRAND_PORT` et `S`. Le paramètre `ORIGINAL` désigne les preuves privées A/B/C, avec `captures.json` et leurs PNG. Le contrôle à l’octet près dépend de la version de Chrome, des polices et du GPU du poste de référence. En cas d’écart, conserver le témoin et rechercher la cause avant de produire les planches. Les liens vers Timeline pointent vers les lecteurs de revue existants.

```sh
umask 077
export ORIGINAL="$HOME/.local/share/sourceae-timeline/piano-photo-77bf/proof"
node "$S/capture.mjs" "$OUT/proof"
node "$S/witness.mjs" "$ORIGINAL" "$OUT/proof"
node "$S/extra.mjs" "$OUT/angles"
node "$S/boards.mjs" "$OUT/proof" "$OUT/angles" "$OUT/demo" "$OUT/review"
node "$S/sheets.mjs" "$OUT/review"
node "$S/verify.mjs" "$OUT/controls"
```

Pour reproduire les mesures, garder une exécution séquentielle sans autre charge graphique. Les journaux séparent temps CPU de soumission, intervalle entre images et requêtes GPU. Quatre passages par condition et version, 36 images de chauffe et 120 échantillons par passage. La série `gb300` compare C en studio à D dans la salle. Les autres cas conservent le studio. Tablette et téléphone utilisent le GPU du Mac.

```sh
for pair in desktop-ensemble desktop-clavier desktop-cordes desktop-cuivre desktop-chevilles desktop-spires desktop-fonte desktop-gb300 tablet-ensemble mobile-ensemble
do
  GRAND_LAYOUT="${pair%-*}" GRAND_VIEW="${pair#*-}" node "$S/measure.mjs" "$OUT/measures/$pair"
done
GRAND_FRAMES=32 GRAND_SHOTS="ensemble ferme clavier touches cordes cuivre chevilles spires attaches feutre fonte" node "$S/shimmer.mjs" "$OUT/shimmer"
node "$S/rotate.mjs" "$OUT/films"
node "$S/films.mjs" "$OUT"
GRAND_FILMS=1 node "$S/verify-review.mjs" "$OUT/boardchecks"
```

`GRAND_FFMPEG` peut désigner un exécutable FFmpeg avec VP9. Les vidéos sont échantillonnées à 30 images/s et compressées. Elles illustrent le mouvement sans mesurer la cadence interactive. Le dernier contrôle vérifie les sept lectures chez Toyo, les états indisponibles simulés et les fichiers locaux. Il n’enregistre aucune photo tierce.

Le contrôle de non-régression se fait à part, serveur applicatif de test sur le port 3100 libre. Les tests de l’étude ne demandent aucune modification du laboratoire.

```sh
npx --no-install tsc --noEmit -p studies/grand-d/tsconfig.json
npx --no-install biome check studies/grand-d
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e -- --output "$OUT/e2e"
```

Les résultats de référence, transferts Timeline, fichiers de vérification et rapports sont conservés dans le dossier privé `~/.local/share/sourceae-timeline/piano-d-77bf`. Utiliser `REPRISE.md` pour retrouver le binaire et les chiffres exacts de la passe D55. Aucun original photographique n’est requis pour lancer le modèle ou relire les comparaisons entre versions.
