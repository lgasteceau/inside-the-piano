# Jouer · V2.11-C

[Prototype unique](../../build/jouer-studio/jouer.html) · [Planche V2.11-B et V2.11-C](planche.html) · [Témoins de V2.11-B](../jouer-d/README.md)

Sur ordinateur, commencer par **Au clavier**. Passer sur une touche pour lire sa hauteur puis cliquer ou glisser. Pour former un accord à la souris, activer **Maintien** et choisir les touches l’une après l’autre. Activer **Forte**. Passer à **Mécanique**, puis à **Piano entier**, sans recharger le fichier. Les notes tenues et la pédale restent actives. Relâcher les touches, observer le retour des marteaux puis désactiver la forte. **Tout arrêter** vide les appuis, les frappes en cours et les pédales.

| Vue          | Ce qui se voit                                                                                                                                       | Manipulation                                                                                                                                                         |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Au clavier   | Les touches du modèle occupent la scène. Les disques turquoise indiquent les appuis.                                                                 | Le clavier HTML peut être affiché à la demande sur ordinateur. Le menu en haut à droite permet d’afficher les noms des notes et les raccourcis physiques séparément. |
| Mécanique    | Les trois repères suivent la touche, le marteau et le feutre dans la perspective de la caméra. Le survol ou le focus devance la dernière note jouée. | Comparer Mi6 et Fa6 à la frontière des 68 étouffoirs. Ouvrir **Pièces retirées** pour lire la convention de coupe. Le trait est un repère de correspondance.         |
| Piano entier | Trois quarts rapproché et caméra libre. Le clavier complémentaire revient par défaut si aucun choix explicite ne l’a masqué.                         | Tourner, zoomer et déplacer le cadre. Le bouton œil masque les commandes de jeu. Le bouton de plein écran reste accessible. Les deux modes conservent le cadrage.    |

Le clavier de navigation représente les 88 touches. Les boutons − et + changent d’octave. Le curseur décale le registre par touche blanche. Sur écran tactile, les boutons de jeu restent disponibles en portrait et paysage. Le menu regroupe les raccourcis physiques, le nom des notes, l’état à lire et le schéma de secours. Tab entre dans le clavier même si sa bande est repliée. Flèches, Début et Fin naviguent sans frapper. Entrée et Espace actionnent la touche. Les positions physiques AZERTY et QWERTY se désactivent. La touche Maj gauche maintient la forte. Échap ferme les options, rétablit les commandes masquées ou arrête le jeu selon le contexte.

### Périmètre

La branche part de `9cc0d6d`. Cette étude conserve les sources et captures des témoins. Elle adapte le [contrôleur de V2.11-A](../jouer/app.ts) et la [scène de V2.11-B](../jouer-d/scene.ts) dans une entrée distincte, sans transformation du code des témoins à la compilation. Elle partage le [modèle de jeu](../jouer/piano.ts), le [pilotage du D](../jouer-d/rig.ts) et les [reflets et marqueurs](../jouer-d/details.ts). Le [schéma SVG](../jouer/render.ts) reste disponible sans WebGL. La [coupe 3D légère](../../build/jouer/3d.html) demeure un témoin indépendant.

Le clavier et les marteaux pivotent selon les approximations de la version précédente. La vue de coupe retire façade, traverse, couvercle, béquille, pupitre, cadre et chevilles, et masque les guides et segments de corde vers les chevilles. La correspondance n’implique aucune simulation de 88 échappements. Le repère se retire si sa cible sort du cadre. La projection utilise le plan de cordage et la course du marteau. Les noms sont facultatifs, et les notes actives laissent la place au repère de jeu. Le rendu réduit conserve les positions stables. La scène est silencieuse. Aucun paramètre d’URL ne charge de données musicales.

### Suite proposée après revue

1. **Transitions.** Les trois cadrages sont instantanés. Interpoler ensuite la position et la cible, puis basculer les pièces de la coupe à une étape identifiée. Conserver les propriétaires de touches et les échéances en cours. Tester une transition interrompue sous forte et revenir à la coupe directe si le mouvement réduit est demandé.
2. **Raccord acoustique.** Une seule décision de frappe par hauteur et par nouvel appui accepté. Conserver l’identité de voix lors des réattaques. L’adaptateur sonore devra exposer disponibilité par hauteur, début, amortissement et annulation de session. Caler la projection sur le temps de sortie validé, sans déclencher le son depuis le rendu. Le rattrapage visuel d’un contact ne doit jamais provoquer de nouvelle attaque. Aucune banque sélectionnée ici.
3. **Futur onglet Jouer.** Charger la scène à la demande. Sauvegarder la note, la phase et la caméra de la visite avant de suspendre la leçon. Réserver les raccourcis au périmètre de l’onglet. À la sortie, retirer les écouteurs, interrompre les voix et restaurer la pose précédente en pause. L’onglet et le raccord sonore restent à intégrer après validation distincte. Imports et synchronisations Timeline restent suspendus.

### Reproduire localement

Depuis la racine, compiler avec `node studies/jouer-studio/build.mjs`. Le fichier local fonctionne sans serveur. Le comparatif suppose la présence du témoin compilé avec `node studies/jouer-d/build.mjs`. Les scripts de contrôle utilisent des profils temporaires de Chrome sans interface. Par défaut, leurs sorties restent sous `build/jouer-studio/preuves`. L’option `--capture` actualise les preuves de cette étude.

```sh
node_modules/.bin/tsc -p studies/jouer-studio/tsconfig.json
node_modules/.bin/vitest run studies/jouer/piano.test.ts studies/jouer-d/model.test.ts studies/jouer-studio/contact.test.ts
node_modules/.bin/biome lint studies/jouer-studio
node_modules/.bin/biome format studies/jouer-studio
node studies/jouer-studio/compare.mjs
node studies/jouer-studio/check.mjs
```

### Résultats de la revue locale

[Campagne comparative finale](preuves/mesures.json) · [Première campagne avant correction du contact](preuves/avant-contact.json) · [Noms sur le clavier](preuves/noms.jpg) · [Paysage au clavier](preuves/paysage-c.jpg) · [Paysage mécanique](preuves/paysage-d.jpg) · [Paysage piano entier](preuves/paysage-e.jpg)

Le cadrage gagne en hauteur pour les trois vues. La scène au clavier passe de 342 à 681 px sur ordinateur et de 270 à 434 px sur mobile simulé. Le piano entier passe de 396 à 539 px sur ordinateur avec la bande tactile affichée. La planche charge uniquement les deux captures sélectionnées et réutilise les témoins validés. Les captures de paysage montrent la forte active.

Le tableau donne en millisecondes le p95 entre réception de l’appui et fin de soumission du premier dessin. La dernière colonne indique l’intervalle p95 des images actives de la V2.11-C sur ordinateur puis mobile.

| Vue          | Ordinateur V2.11-B → V2.11-C | Mobile simulé V2.11-B → V2.11-C | Intervalle V2.11-C |
| ------------ | ---------------------------: | ------------------------------: | -----------------: |
| Au clavier   |                  33,1 → 31,8 |                     33,3 → 33,1 |        34,5 / 34,6 |
| Mécanique    |                  30,9 → 33,1 |                     31,8 → 32,5 |        34,7 / 34,7 |
| Piano entier |                  33,0 → 30,2 |                     32,7 → 33,7 |        34,3 / 34,4 |

Chrome 154.0.8037.99 sans interface, Metal sur Mac, profils isolés, densité 1. Une passe par version, format et vue, avec 12 appuis de chauffe puis 64 appuis synthétiques de 68 ms espacés de 120 ms. L’ordre des versions est inversé sur mobile. Aucun dessin observé pendant les 200 ms de repos de fin de passe. Ces mesures excluent l’affichage physique et le chargement. Elles concernent les réglages par défaut. Les petites différences de réponse ne permettent pas de classer les versions.

Les deux versions ont tourné près de 30 images par seconde durant cette campagne, avec des intervalles supérieurs à la cible ordinateur de 18 ms. La vue Mécanique dépasse aussi de 0,1 ms la cible de réponse ordinateur de 33 ms. Les résultats mobiles restent sous les seuils de 35 et 50 ms du [cadrage](../../docs/piano-v2/cadrage-clavier-88.md). Les mesures antérieures de la V2.11-B avaient une cadence différente. La cause exacte de cet écart reste à établir.

**Correction du contact.** La durée illustrée de 28 ms laissait 70 contacts sur 384 hors de la première pose dessinée dans chaque version lors du premier passage. La [projection temporelle](contact.ts) de la V2.11-C restitue une fois le maximum si une image arrive entre 28 et 60 ms après un impact encore inédit. La suite du mouvement garde l’heure d’origine. La correction est inactive en mouvement réduit. Après reprise, 384 poses de contact sur 384 pour la V2.11-C, contre 317 sur 384 pour la V2.11-B. Ce compteur observe les poses calculées. Il ne garantit pas la visibilité physique de chaque marteau derrière la façade.

**Validation N3 ciblée.** Douze tests Vitest, TypeScript strict et Biome. Vérifications sur ordinateur 1440 × 900 et tactile simulé 390 × 844 et 844 × 390. Pointage direct, glissé, annulation de trois doigts, extrêmes du clavier, notes maintenues au clavier physique simulé, accord par bascule, forte, changement de vue, noms facultatifs, plein écran, commandes masquées, conservation de la caméra, arrêt, repli SVG et liens de la planche. Environ 6 min de contrôles, dont deux comparatifs de 2 min 10 s environ, sur 11 min de travail au total avec rédaction en parallèle. Téléphone physique, lecteur d’écran et clavier matériel à vérifier avant intégration. La suite de livraison générale reste hors du prototype.
