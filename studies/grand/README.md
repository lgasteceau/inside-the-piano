# Étude du piano à queue compact

Étude privée de rendu, indépendante des routes Next et des leçons. Le modèle est construit en millimètres et inséré à l’échelle du laboratoire (mètres). Le clavier regarde +Z, les basses sont à gauche du pianiste. La caméra, le ratio de pixels, le fond et l’état du couvercle sont communs aux trois rendus. La projection orthographique est la référence.

## Repères visuels

Consultation le 23 décembre 2026. Images conservées chez leurs ayants droit. Aucune licence de redistribution présumée, aucune photo téléchargée dans les livrables, texturée sur le modèle ou incluse dans les prises. Pas de modèle AR repris, ni de logo de fabricant.

- [Yamaha Europe, GB1K Polished Ebony](https://europe.yamaha.com/en/musical-instruments/pianos/products/grand-pianos/gb1k/) et [fiche technique](https://europe.yamaha.com/en/musical-instruments/pianos/products/grand-pianos/gb1k/specs.html). Enveloppe fermée L × H × P de 1 460 × 990 × 1 510 mm, identique à celle du laboratoire. Finition brillante, moulage du cadre et appui de la béquille.
- [Yamaha, collection Innovation Road, GB1K de 2011](https://www.yamaha.com/en/about/experience/innovation-road/collection/detail/1026/). Vue ouverte, épaisseur de caisse, volute de joue, implantation des pieds et roulettes.
- [Thompson Pianos, GB1K J3679432](https://thompsonpianos.co.uk/products/yamaha-gb1k-baby-grand-piano). Même exemplaire ouvert de face et de haut, avec et sans pupitre. Les deux dernières vues montrent le reflet inversé des touches, les fronts inclinés des dièses et les contours évasés des pédales avec bagues de feutre.
- [Brock Family Music, GB1K J3573266](https://brockfamilymusic.com/product/yamaha-gb1k/). Tracé des nervures, trous de fonte cerclés, chevilles, cordes croisées et table. [Alamo Piano Galleries, GB1K KJ3366057](https://alamopianogalleries.com/products/yamaha-gb1k-grand-piano-polished-ebony-sn-kj3366057-used) pour les reflets latéraux et la ceinture.
- [Belfast Pianos, GB1-K Silent vers 2011](https://belfastpianos.com/product/yamaha-silent-gb1k-serial-no-j284-c-2011-polished-ebony-finish-belfast-pianos/). Cette variante donne un repère secondaire de 1 750 mm ouvert, avec les mêmes trois dimensions fermées. La rotation du couvercle est déduite du coin arrondi du volet replié. Avec 30,8° on obtient 1 750 mm, à moins de 0,1 mm de la cote nominale. Cette précision est celle de la construction numérique. La référence du modèle standard ne garantit pas cette hauteur ouverte.
- [Piano Technician Tuner, essai GB1K](https://pianotechniciantuner.com/blog/yamaha-gb1k-baby-grand-piano-review). Indice secondaire pour le couvercle abaissé, sans identification indépendante de l’exemplaire. Pas de couple ouvert/fermé certifié du même exemplaire. Les cotes intérieures et les profils sont des interprétations, pas des plans d’atelier.

## Critères retenus avant rendu

La cible 9/10 suppose que chaque famille reste crédible en plan rapproché et en rotation. À 7, l’ensemble se lit mais des simplifications sont visibles. À 5, on reconnaît surtout un schéma. L’évaluation est celle de l’agent et ne vaut pas validation.

1. Silhouette ouverte et fermée, continuité du galbe, chants, coupes et appuis réels du couvercle.
2. Clavier de 88 notes ajouré autour des dièses, jour entre les touches, feutre, reflet sur le cylindre et pupitre.
3. Trois pieds, contacts des roulettes, lyre soutenue et tiges reliées aux pédales.
4. Cadre percé, disposition des cordes, chevalets, chevilles, étouffoirs et continuité acoustique.
5. Lecture des matières en macro, sens et échelle du fil, différence entre laiton, acier, fonte et cuivre.
6. Laque, relief et lumière en mouvement, ombres de contact sans flottement ni hautes lumières envahissantes.

## Rejouer l’étude sur le poste de travail

Depuis la racine du dépôt avec les dépendances du verrou installées (`npm ci`) et Chrome disponible, utiliser deux terminaux. Vite est déjà fourni par l’installation de Vitest. Le montage n’installe aucune dépendance supplémentaire.

```sh
node studies/grand/build.mjs
node studies/grand/serve.mjs 5610
```

Le dossier de sortie par défaut est `build/grand` ignoré par Git. `GRAND_DIST` permet d’en choisir un autre pour les deux commandes. Le serveur lit uniquement les ressources compilées et les médias de revue sur la boucle locale. Il n’expose aucun catalogue privé. Le bouton Planche et le lien Timeline du dialogue sont réservés au montage de revue (`VITE_REVIEW=1` à la compilation et `GRAND_REVIEW` pointant vers la planche au lancement). Les preuves et le registre restent hors du dépôt.

- **A** reprend la scène anatomique du laboratoire sur la base `5f70e06` avec Three.js r188.
- **B** reprend la première étude. Le montage lit `Studio.tsx` et `finish.tsx` dans le dossier `src/components/anatomy` du POC existant. `PIANO_POC` peut remplacer le chemin par défaut `~/Projects/inside-the-piano-photo-poc`. Sans ces fichiers, la comparaison doit échouer explicitement.
- **C** est le piano procédural de cette étude. Le modèle respecte l’enveloppe du laboratoire, son orientation et les règles de nombre de cordes et d’étouffoirs. La signature Sourceae est tracée localement.

Le chargeur de `build.mjs` extrait le contenu des scènes A et B avant leur caméra et partage un seul canevas. En mode Atelier, il dépose aussi le couvercle, la béquille et le pupitre des deux témoins. Les vues ouvertes gardent les angles d’origine de chaque modèle. Les contrôles, le fond et le rapport de pixels sont communs. Les matériaux et l’éclairage restent propres à chaque version. Les poses sont discrètes. Le clavier et les pédales sont présentés au repos. Les leçons, l’audio et le piano droit restent dans l’application d’origine.

## Examiner le candidat

[Ensemble ouvert](http://127.0.0.1:5610/?v=C&vue=ensemble&etat=ouvert&optique=plan) · [Fermé](http://127.0.0.1:5610/?v=C&vue=ensemble&etat=ferme&optique=plan) · [Clavier en perspective](http://127.0.0.1:5610/?v=C&vue=clavier&etat=ouvert&optique=photo) · [Plan de cordes](http://127.0.0.1:5610/?v=C&vue=cordes&etat=atelier&optique=plan) · [Cuivre](http://127.0.0.1:5610/?v=C&vue=cuivre&etat=atelier&optique=plan)

- Glisser pour tourner. Utiliser la molette ou le pincement pour zoomer, le clic droit ou deux doigts pour déplacer. Les flèches et les touches `+`, `-`, `R` commandent la rotation, le zoom et le retour au cadrage.
- Passer de A à B ou C avec les boutons ou les lettres correspondantes. Le cadrage manuel reste en place. Le diaphragme bascule entre projection orthographique et perspective. Le bouton de lecture lance une rotation continue.
- Essayer les dix cadrages. Cordes, Chevilles, Cuivre et Dessus ouvert donnent directement accès à l’intérieur. Atelier retire les pièces supérieures sans déplacer les cordes. Le lien dans la barre d’adresse conserve le cadrage prédéfini, le couvercle et l’optique. Un déplacement manuel reste local à la session.

## Fabrication

| Fichiers                       | Choix et contrôles                                                                                                                                                                                                                                                                                                                              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cabinet.ts`, `hardware.ts`    | Courbes de Bézier décalées selon leur normale, joues profilées, chants arrondis, volets, charnières alternées, logement de béquille, pupitre et lyre. Chaque roulette pivote avec sa fourche. Les pédales suivent des sections évasées.                                                                                                         |
| `keyboard.ts`                  | 52 touches blanches découpées et 36 dièses décalés selon leur place dans l’octave, avec un front incliné et un filet de feutre.                                                                                                                                                                                                                 |
| `strings.ts`, `ribs.ts`        | 88 notes et 212 cordes d’après le laboratoire. Deux plans de cordes, âme nue en appui sur le chevalet, contacts calculés par intersection avec les courbes, deux pointes par corde, agrafes percées et départs tangents aux chevilles. La fonte a cinq ouvertures traversantes. Les nervures passent entre les groupes et au-dessus des cordes. |
| `surfaces.ts`, `contact.ts`    | Environnement HDR synthétique, parallaxe dans le volume du studio, grain et rugosité aux dimensions du bois, fil de cuivre calculé dans l’axe des cordes. Les ombres fines suivent les emplacements des dièses, des chevilles et des cordes.                                                                                                    |
| `Studio.tsx`, `visibility.ts`  | Trois caméras virtuelles pour les reflets du cylindre, de la lyre et du dessous du couvercle. Seuls les objets pertinents entrent dans chaque reflet. La visibilité du ciel utilise seize cartes de profondeur recalculées au changement de pose. Deux portées d’ombre assurent le contact au sol.                                              |
| `workshop.ts`, `instrument.ts` | Instanciation des pièces répétées et fusion des géométries restantes par matière et par assemblage. Les scènes visitées sont conservées pour comparer les rendus. À l’arrêt, le rendu se fait à la demande.                                                                                                                                     |

## Vérifier et mesurer

Dans le second terminal, choisir un dossier neuf hors Git pour chaque essai. Les scripts refusent les dossiers de destination existants. Les profils Chrome créés par Playwright sont temporaires. Sur macOS, la demande explicite de Metal est contrôlée par le nom du moteur et les informations WebGL enregistrées avec les prises.

```sh
umask 077
RESULTS="$(mktemp -d)"
node_modules/.bin/tsc -p studies/grand --noEmit
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e -- --reporter=line
node studies/grand/verify.mjs "$RESULTS/interface"
node studies/grand/capture.mjs "$RESULTS/captures"
node studies/grand/measure.mjs "$RESULTS/ensemble"
GRAND_VIEW=cuivre node studies/grand/measure.mjs "$RESULTS/cuivre"
GRAND_LAYOUT=tablet node studies/grand/measure.mjs "$RESULTS/tablette"
GRAND_LAYOUT=mobile node studies/grand/measure.mjs "$RESULTS/telephone"
```

Le port des vérifications se règle avec `GRAND_PORT`. La variable `GRAND_SOFTWARE=1` force SwiftShader pour un contrôle de compatibilité indépendant des mesures Metal. Un chronomètre GPU indisponible donne une mesure absente. Une requête invalide interrompt la mesure.

### Protocole

- `verify.mjs` contrôle les six tailles d’écran, les gestes tactiles, les boutons, les raccourcis, le changement de rendu sans déplacement de caméra et l’arrêt de la boucle d’animation. Sur trois cycles supplémentaires, les compteurs WebGL se stabilisent à 188 géométries et 38 textures après visite des cadrages. Ce sont des comptes de ressources du comparateur complet, sans estimation en octets.
- `capture.mjs` produit 19 triplets et un manifeste. Pour chaque triplet, la cible, la position, la projection, le zoom, le rectangle du canevas et le tampon de rendu sont comparés à neuf décimales. L’état du couvercle est vérifié séparément. Les 16 vues de C sans interface sont rouvertes par leur lien direct pour comparer les PNG octet par octet. Ce test a permis de corriger un reflet qui conservait la caméra initiale en perspective.
- `measure.mjs` rejoue une oscillation de ±0,11 radian autour de chaque vue sur les trois scènes déjà chargées. L’ordre est ABC, BCA, CAB. Chaque série comporte 36 images de chauffe et 120 mesurées. Les centiles sont pris par rang supérieur sur 360 images par version. Le CPU mesure la soumission des commandes de rendu. Le GPU est chronométré par `EXT_disjoint_timer_query_webgl2`, reflets inclus. La cadence est l’inverse de la moyenne des intervalles entre deux fins de rendu. Ces durées ne s’additionnent pas.
- Les mesures excluent l’initialisation, la compilation des shaders, le calcul au changement de couvercle et le coût de capture. Les vidéos de revue à 30 images/s sont calculées image par image. Elles servent à examiner les reflets en rotation.

### Résultats du 23 décembre 2026

Apple M5, 16 Gio, macOS 27.0.1. Chrome 154.0.8037.99 sans interface, WebGL 2 avec ANGLE Metal vérifié et quatre échantillons par pixel. Vue ouverte en projection orthographique sans interface, 1 440 × 900 pixels à densité 1. Les passes de réflexion sont incluses dans les appels et les triangles.

| Rendu        | Images/s | Intervalle p95 (ms) | GPU médian (ms) | GPU p95 (ms) | CPU médian (ms) | Appels | Triangles |
| ------------ | -------- | ------------------- | --------------- | ------------ | --------------- | ------ | --------- |
| A · r188     | 60,00    | 16,8                | 1,26            | 1,67         | 0,30            | 45     | 43 114    |
| B · POC      | 60,01    | 16,9                | 2,09            | 2,96         | 0,30            | 49     | 167 416   |
| C · candidat | 59,99    | 17,0                | 3,74            | 7,27         | 1,70            | 195    | 833 152   |

Le temps GPU médian de C représente environ 1,8 fois celui de B et 3 fois celui de A. La fréquence observée est proche du rythme de rafraîchissement du navigateur. Les fluctuations du GPU et de la charge du poste rendent les décimales propres à cette session.

| Scénario complémentaire   | Rendu en pixels | GPU médian A / B / C (ms) | GPU p95 de C (ms) |
| ------------------------- | --------------- | ------------------------- | ----------------- |
| Clavier                   | 1 440 × 900     | 1,91 / 3,19 / 3,88        | 7,44              |
| Cordes                    | 1 440 × 900     | 3,77 / 5,61 / 6,24        | 8,16              |
| Cuivre                    | 1 440 × 900     | 2,45 / 3,37 / 4,58        | 5,63              |
| Tablette paysage simulée  | 1 536 × 1 152   | 2,10 / 3,42 / 6,14        | 9,09              |
| Téléphone portrait simulé | 585 × 1 266     | 0,97 / 1,59 / 3,75        | 9,95              |

Deux intervalles sur 6 480 ont dépassé 25 ms, une fois sur le clavier de C et une fois sur le cuivre de B. Les simulations tactiles en 1 024 × 768 et 390 × 844 réutilisent le GPU du Mac. La densité du canevas est limitée à 1,5. Aucune conclusion de fluidité sur un téléphone physique, Windows ou Safari.

Les 52 tests Vitest dont 11 sur l’étude, les 30 parcours Playwright, les builds Next et Vite, les deux vérifications TypeScript et le lint sont passés. La perte ou l’indisponibilité de WebGL donne accès à la planche dans le montage privé. SwiftShader a été vérifié séparément sur une rotation de C. Le fichier JavaScript commun aux trois scènes représente environ 379 ko compressé en gzip. Le serveur local envoie les fichiers sans compression HTTP.

## Lecture critique

Avis de l’agent sur C, en attente de la revue de Loïc. Moyenne à poids égaux de **8,5/10**.

| Critère                       | Note sur 10 | Réserve                                                                                       |
| ----------------------------- | ----------- | --------------------------------------------------------------------------------------------- |
| Silhouette et couvercle       | 8,8         | Hauteur ouverte issue d’une variante et profils des volets interprétés.                       |
| Clavier et pupitre            | 8,5         | Le dos du pupitre et les raccords du placage restent réguliers.                               |
| Pieds, roulettes et lyre      | 8,6         | Le dessous de la lyre et la patine du laiton restent simplifiés.                              |
| Cadre, cordes et chevilles    | 8,4         | Nervures et boucles d’accroche sans plan de facture coté.                                     |
| Matières en gros plan         | 8,2         | Spires et fonte trop régulières, feutres peu fibreux.                                         |
| Laque et lumière en mouvement | 8,5         | Scintillement résiduel des lignes fines et reflet du studio simplifié sur la ceinture courbe. |

## Revue privée

La [planche](http://127.0.0.1:5610/review/planche.html) rassemble les prises, deux vidéos, les mesures et les références. Le [comparateur A et C](http://127.0.0.1:5611/?a=photoa&b=photoc&vue=photoopen&part=50), le [clavier B et C](http://127.0.0.1:5611/?a=photob&b=photoc&vue=photokeys&part=50) et la [fiche du candidat](http://127.0.0.1:5611/?page=history&id=photoc) appartiennent à une copie de travail privée de la campagne du piano. Les liens ne sont accessibles que sur le poste de revue.

Les jalons `photoa`, `photob` et `photoc` ont leur propre lignée `photorealisme` et leur propre protocole. Les 19 vues communes ne certifient aucun ancien cadrage. L’export complet a été vérifié et réimporté dans un espace neuf. Une sélection visuelle compatible avec le script officiel des études est prête séparément. L’installation sur le port des études actives impose un arrêt et un remplacement de génération. Le serveur historique et la campagne r188 sont donc restés en place.
