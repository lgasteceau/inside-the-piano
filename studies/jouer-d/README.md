# Jouer · V2.11-B

**Pour la revue, ouvrir la [planche des cinq propositions](planche.html).** Choisir ordinateur ou mobile simulé, puis alterner entre accord tenu et relâchement sous forte. Chaque image donne accès à la capture entière. Les cinq liens « Essayer » ouvrent les prototypes autonomes après compilation.

**Proposition de parcours.** Commencer par C pour jouer à la place du pianiste. Basculer vers D pour comprendre où va le geste, puis vers E pour retrouver les pièces dans l’ensemble. Conserver A comme schéma de secours et B comme témoin 3D léger. Le rendu E demande environ quatre fois plus de triangles que C et donne moins de place aux touches. La petite différence de réponse mesurée sur cet ordinateur ne suffit pas pour départager les vues sur un téléphone réel.

| Vue locale                                                | Geste à essayer                                                                 | Limite de représentation                                                                                                                                    |
| --------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [A · Coupe SVG](../../build/jouer/svg.html)               | Repérer les feutres levés après relâchement                                     | Schéma frontal, 820 rectangles                                                                                                                              |
| [B · Coupe 3D](../../build/jouer/3d.html)                 | Observer le rebond sur une rangée simplifiée                                    | Caméra fixe, pièces extrudées                                                                                                                               |
| [C · Depuis le siège](../../build/jouer-d/c-3d.html)      | Jouer et glisser sur le clavier laqué, observer le reflet des touches           | Les pièces occultées derrière la façade sont masquées. Le cadre mobile suit le registre                                                                     |
| [D · Mécanique découverte](../../build/jouer-d/d-3d.html) | Appuyer directement sur le clavier et regarder les têtes monter sous les cordes | Façade, traverse, couvercle, pupitre, cadre métallique et chevilles retirés. Les segments de corde vers les chevilles sont masqués pour dégager les feutres |
| [E · Piano entier](../../build/jouer-d/e-3d.html)         | Jouer sur le clavier inférieur, tourner, zoomer et regarder la pédale droite    | Le piano sert à l’observation. Le clavier HTML garde les gestes précis pendant les changements de caméra                                                    |

### Repères pour la revue

En C, activer **Maintien par touche** et appuyer sur Do4, Mi4 et Sol4. Passer en D sans quitter la page. Les trois touches restent enfoncées et les marteaux sont revenus. Activer **Forte** et libérer les trois touches. Les feutres restent levés. En E, faire tourner la caméra puis désactiver la forte. **Tout arrêter** ou Échap coupe les états de jeu. Ouvrir un autre fichier initialise une nouvelle session.

Le clavier HTML reste disponible dans chaque vue. Tab entre dans le groupe, les flèches changent de note, Début et Fin rejoignent les extrêmes, Espace et Entrée jouent. Les raccourcis physiques AZERTY et QWERTY sont désactivables. Maj gauche agit sur la forte avec le focus dans le clavier. **Lire l’état** restitue les tenues. Mouvement réduit et schéma SVG sont conservés. Sur mobile, privilégier les grandes touches HTML pour les accords. Les touches directement pointables de la scène restent étroites.

En E, glisser pour tourner, pincer ou utiliser la molette pour zoomer, déplacer avec deux doigts ou le bouton droit. Quand la caméra reçoit le focus, les flèches tournent, Maj avec les flèches déplace le cadre, + et − changent la distance, Début recentre. La rotation reste au-dessus du sol. Le bouton **Recentrer** retrouve la vue initiale.

### Partage du modèle et simplifications

Le [build isolé](build.mjs) branche le [rendu](scene.ts) sur le [contrôleur A](../jouer/app.ts) uniquement en mémoire pendant la compilation. Il réutilise le HTML, les styles, les événements, les 32 voix simulées, la pédale et l’horloge du [modèle de jeu](../jouer/piano.ts). L’adaptateur dépend des noms de fonctions et de l’import de rendu du témoin au commit `7e8a3e86`. Les sources A/B et le [modèle D](../grand-d/instrument.ts) restent inchangés.

Le [pilotage](rig.ts) associe les instances du clavier aux positions physiques du D. Les têtes et manches tournent autour des axes de la rangée existante suivant les hauteurs du plan de cordage. Les 68 étouffoirs se déplacent de 10 mm. Les 20 aigus à partir de Fa6 restent libres. Les deux revêtements d’extrémité, les patins et la pédale droite proviennent de géométries fusionnées, regroupées par triangles. Les disques turquoise indiquent les touches tenues. La course de touche, la rotation de la pédale et le contact avec la corde sont des approximations visuelles. Les biellettes, le bâton d’échappement et la répétition ne sont pas simulés pour chaque note. Le délai ajouté est nul comme en A. Le premier dessin montre directement le contact, prolongé à 28 ms, puis le retour du marteau.

Le studio réemploie le vernis, les bois, les cordes, l’environnement et l’occlusion ambiante du D. La lumière ambiante est recalculée aux changements de vue. C ajoute le reflet plan du clavier. Le fond, l’ombre au sol et les autres réflexions sont simplifiés. Le modèle garde ses proportions existantes. Aucune nouvelle mesure d’un piano de concert n’a été introduite.

### Comparatif local

[Mesures des dix passes](preuves/mesures.json) sur Chrome 154.0.8037.99 sans interface, profil temporaire, Apple M5 et Metal. Même densité de 1 et même délai de 0 ms pour 1440 × 900 et 390 × 844 avec tactile simulé. Le tableau donne les p95 en millisecondes, ordinateur puis mobile. La dernière colonne indique le coût géométrique de la dernière image au repos sur ordinateur.

| Vue | Réception → dessin | Intervalle entre images actives | Dessin CPU | Appels / triangles |
| --- | -----------------: | ------------------------------: | ---------: | -----------------: |
| A   |        16,5 / 16,4 |                     17,7 / 17,6 |  0,1 / 0,2 |                SVG |
| B   |        16,4 / 16,5 |                     17,5 / 17,3 |  0,3 / 0,2 |         1 / 49 200 |
| C   |        16,7 / 16,7 |                     17,3 / 17,5 |  2,0 / 1,9 |       88 / 192 308 |
| D   |        16,7 / 16,7 |                     17,0 / 17,5 |  1,7 / 1,5 |       75 / 450 354 |
| E   |        16,9 / 16,7 |                     17,1 / 17,4 |  2,7 / 3,0 |      144 / 759 212 |

Chaque passe comprend 16 appuis de chauffe puis 100 événements de 68 ms, espacés de 120 ms sur les mêmes quatre positions physiques du clavier. Les 1 000 échéances ont été traitées sans pose de contact manquée par la sonde, avec zéro dessin supplémentaire pendant le contrôle au repos. La mesure porte sur la première soumission de dessin côté processeur, sans mesure de présentation physique ni de fin GPU. Une frappe logique peut avoir lieu derrière la façade ou hors champ. Les vues C à E dépassent le budget géométrique initial fixé pour la seule coupe légère B. Leur préparation initiale et la compilation des shaders peuvent prendre plusieurs secondes. La mesure de réponse commence après chauffe. Le champ `timeToView` couvre une ouverture de fichier pour A, B et C et un changement de vue à chaud pour D et E.

[Rotation en E](preuves/orbite.json) sur la version finale avec 20 images de chauffe et 180 pas au clavier, médiane de 16,7 ms aux deux largeurs et p95 de 16,8 / 16,7 ms. Le déplacement latéral et le recentrage sont vérifiés dans cette passe. Les panoramiques ont été activés après la campagne à caméra fixe.

### Validation N3 ciblée

Les 10 tests Vitest couvrent le clavier A et les correspondances du modèle D, dont le déplacement de chaque marteau et le retour des feutres. Le parcours navigateur vérifie notamment les accès directs C/D/E, les glissés sur les modèles, trois contacts avec annulation, les accords, la forte, les changements de vue, les bornes du clavier à 320 px, la caméra et le repli sans WebGL. Les 20 captures utilisent les mêmes gestes à la souris ou au toucher simulé. Les quatre états de la planche et leurs liens locaux ont été contrôlés.

Environ 3 min 30 s de contrôles ciblés, dont 2 min 40 s pour les dix passes et les captures, sur environ 11 minutes de travail avec rédaction en parallèle. Pas d’essai sur téléphone physique, clavier matériel, lecteur d’écran ni GPU d’entrée de gamme. La suite de livraison générale reste hors périmètre.

### Reproduire depuis la racine

Les fichiers HTML de revue fonctionnent sans serveur. La première commande est utile uniquement si les deux témoins locaux manquent. Les captures de la campagne sont écrites par défaut sous `build/jouer-d/preuves`. L’option `--capture` de `compare.mjs` actualise les preuves de cette étude.

```sh
node studies/jouer/build.mjs
node studies/jouer-d/build.mjs
node_modules/.bin/tsc -p studies/jouer-d/tsconfig.json
node_modules/.bin/vitest run studies/jouer/piano.test.ts studies/jouer-d/model.test.ts
node_modules/.bin/biome lint studies/jouer-d
node_modules/.bin/biome format studies/jouer-d
node studies/jouer-d/compare.mjs
node studies/jouer-d/check.mjs
node studies/jouer-d/orbit.mjs
```

Étude locale sans son, MIDI externe, morceau, import ou synchronisation Timeline. Aucune intégration à la production.
