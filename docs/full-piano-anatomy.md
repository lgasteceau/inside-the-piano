# Anatomie des pianos à queue et droit

Spécification des lots 1 à 3.

## Objectif et périmètre

Reconnaître les deux pianos à la même échelle, repérer une pièce et son équivalent, puis suivre le trajet de la vibration. Les pianos entiers représentent des instruments acoustiques types. Le laboratoire de mécanique fournit le gros plan articulé d’une note. Le Lot 1 livre la comparaison, les systèmes et leurs fiches, trois notes repères et le passage au chapitre 01. Le Lot 2 détaille la facture des deux instruments et ajoute un éclatement continu et l’Observatoire plein écran. Les coupes mobiles, le clavier intégral jouable et la simulation acoustique restent des pistes pour un lot ultérieur.

## Parcours et intégration

- Afficher **Anatomie · Mécanique** dans l’en-tête du labo sur les entrées FR et EN existantes. Ouvrir Mécanique par défaut pour préserver l’accès direct aux chapitres. Le passage par Anatomie conserve le chapitre, la note, la phase, les pédales et la sélection de mécanique. Une lecture en cours peut être interrompue en conservant la pose. La navigation générale et les réglages partagés restent accessibles. Les raccourcis et entrées MIDI des leçons agissent dans Mécanique.
- En Anatomie, commencer à **0 % · Fermé**, avec les cinq familles visibles et aucune pièce sélectionnée. L’état d’anatomie dure pendant la session du labo. Le conserver en changeant de mode, d’instrument ou de largeur d’écran. Le sélecteur d’instrument utilise le même choix que le labo. Le registre d’écoute de l’Anatomie a son propre état jusqu’au passage explicite vers une leçon.
- Sur grand écran, placer les deux modèles côte à côte avec la même échelle orthographique, les mêmes commandes de caméra et un plan de sol commun à la comparaison. Sur écran étroit, montrer un seul panneau et placer **Piano à queue · Piano droit** près de la scène. Garder l’échelle et le cadrage de comparaison au changement d’instrument, avec un ancrage adapté à la silhouette.
- Les commandes de vue proposent **3/4**, **Profil** et **Dessus**, indépendamment de la présentation. Le profil suit l’axe latéral et la vue de dessus permet de comparer le plan des cordes. Le cadrage orthographique tient compte de l’angle et de la présentation pour les deux instruments. La bascule mobile conserve la caméra. **Réinitialiser la vue** rétablit le trois-quarts et **T** alterne entre le dessus et le trois-quarts.
- Proposer **Voir la mécanique** en Anatomie. Ce bouton ouvre le chapitre 01 et positionne la note repère sélectionnée, ou la note courante du labo si aucune note repère n’a été choisie. Pour rester cohérent avec le changement de chapitre existant, ce passage explicite commence à la phase de repos. Cette action ouvre l’expérience de lecture sans déclencher le son. Réutiliser la correspondance d’une pièce lorsqu’elle appartient au chapitre 01, par exemple clavier vers touche et marteau vers marteau.

## Enveloppes et présentations

Employer un repère en mètres, X le long du clavier, Y vertical et Z en profondeur. Prendre comme enveloppes fermées les dimensions indicatives ci-dessous. Les silhouettes, les positions des pièces et les ouvertures sont des interprétations pédagogiques. Les dimensions affichées sont celles des enveloppes fermées.

| Instrument | Largeur | Hauteur | Profondeur |
| --- | ---: | ---: | ---: |
| Piano à queue compact | 1,46 m | 0,99 m | 1,51 m |
| Piano droit | 1,53 m | 1,21 m | 0,62 m |

[Dimensions du Yamaha GB1K](https://europe.yamaha.com/en/musical-instruments/pianos/products/grand-pianos/gb1k/specs.html) · [Dimensions du Yamaha U1](https://europe.yamaha.com/en/musical-instruments/pianos/products/upright-pianos/u-series/specs.html) · [Comparaison des mécaniques, Yamaha](https://www.yamaha.com/en/musical_instrument_guide/piano/selection/)

| Présentation | Piano à queue | Piano droit |
| --- | --- | --- |
| **0 % · Fermé** | Silhouette courbe, grand couvercle en place et cylindre entrouvert pour montrer les touches. | Silhouette verticale, panneaux en place, clavier et pédales visibles. |
| **25 % · Ouvert** | Couvercle basculé autour de sa charnière, avec béquille, pupitre et cylindre relevés. Intérieur à sa position assemblée. | Couvercle relevé et panneaux de façade écartés. Intérieur et clavier à leur position assemblée. |
| **100 % · Éclaté** | Sous-ensembles étagés en hauteur et décalés latéralement, couvercle détaché. | Couvercle, panneaux et sous-ensembles écartés autour du plan vertical des cordes. |

Le curseur actionne les ouvertures de 0 à 25 %, puis écarte les cinq familles jusqu’à 100 %. Les commandes rapides rejoignent les trois positions du tableau. Les cordes courent principalement dans le plan horizontal sur le piano à queue et dans le plan vertical sur le piano droit. Les décalages dégagent les silhouettes dans les trois vues prédéfinies tout en gardant les deux instruments à la même échelle. Les modèles procéduraux comprennent les ferrures en laiton, les chevilles d’accord et le barrage. Le grand montre aussi les pieds tournés, le pupitre ajouré, les étouffoirs au-dessus des cordes et les barres en épicéa sous la table. Le droit montre les consoles avant, l’entrée de serrure et les poteaux de barrage arrière. Les répétitions utilisent les géométries partagées et les instances du [système de design 3D](3d-design-system.md).

## Observatoire

Chaque carte ouvre l’**Observatoire** sur son instrument. Le raccourci `F` ouvre l’instrument actif et `Échap` referme le dialogue. La scène occupe le viewport et conserve la caméra, l’éclatement, les systèmes et la note en basculant d’instrument ou en revenant à la comparaison. L’isolation est suspendue pendant le plein écran et rétablie à la fermeture.

Le HUD regroupe les trois angles, la réinitialisation de la caméra, le curseur d’éclatement et les notes repères avec leur trajet. Les icônes de système passent de **Visible** à **Fantôme**, puis à **Masqué** à chaque activation. Le nom et l’état apparaissent dans l’infobulle et dans le libellé accessible. En portrait, les commandes flottantes se placent sous le modèle. Le schéma reste disponible avec les mêmes commandes lorsque le rendu 3D est désactivé.

## Finition studio

L’éclairage studio est commun à l’Anatomie et à l’Observatoire. Les panneaux lumineux, le grain de l’épicéa, le relief de la fonte et le filage cuivre sont générés en mémoire. Les ombres se recalculent lors des changements de présentation, de visibilité, d’isolation ou d’instrument. Les surfaces en Fantôme restent translucides et laissent les pièces derrière elles visibles et sélectionnables.

Le clavier présente 88 touches aux arêtes adoucies et un bandeau de feutre rouge sous le cylindre. Les 88 têtes de marteaux s’amincissent du grave à l’aigu. Chaque rangée d’étouffoirs suit le plan des cordes de l’instrument et s’arrête au registre non amorti. En position assemblée, les cordes s’appuient sur deux chevalets courbes en érable, fixés au plan de la table d’harmonie.

## Systèmes, fiches et homologie

Les identifiants ci-dessous décrivent des rôles stables. Des identifiants locaux distincts peuvent représenter les formes propres à chaque instrument. Les éléments d’une même ligne partagent un rôle comparable sauf indication explicite.

| Famille | Rôles sélectionnables | Piano à queue | Piano droit |
| --- | --- | --- | --- |
| Meuble | Enveloppe, ouverture supérieure, ouverture inférieure, béquille | Ceinture et pieds, couvercle, béquille | Caisse, panneaux supérieur et inférieur. Le panneau supérieur est l’équivalent fonctionnel du couvercle pour l’accès. |
| Structure porteuse | Cadre en fonte, barrage | Cadre horizontal et barrage inférieur | Cadre vertical et barrage arrière |
| Cordes | Plan de cordes, groupe grave, médium et aigu | Plans croisés horizontaux | Plans croisés verticaux |
| Table d’harmonie et chevalets | Table, chevalet grave, chevalet médium/aigu | Table et chevalets horizontaux | Table et chevalets verticaux |
| Clavier, mécanique et pédales | Clavier, bloc mécanique, marteaux, étouffoirs, pédale forte, pédale douce, support de pédales | Frappe vers le haut, ensemble suspendu sous le clavier, lyre | Frappe vers les cordes derrière la mécanique, pédales au bas de la caisse. La lyre et le support bas ont un rôle de support comparable. |

- Sélectionner une pièce visible par clic ou pression brève et exposer chaque rôle dans une liste HTML accessible. À partir de la liste, une pièce couverte peut être présentée par l’ouverture du meuble. Toute famille explicitement masquée conserve son réglage. La fiche donne le rôle et la différence utile, et indique lorsque la pièce sélectionnée est masquée.
- **Systèmes** propose les états **Visible · Fantôme · Masqué**, communs aux deux instruments. Le mode Fantôme laisse voir derrière le groupe. Une surface fantôme ne capture pas le clic sur une pièce visible derrière elle. La liste HTML permet de sélectionner un objet fantôme. Associer l’accent visuel à un nom ou un état accessible.
- **Isoler** est une surcouche temporaire. Montrer la sous-pièce sélectionnée au premier plan et un repère translucide léger du meuble à sa position assemblée. L’isolation fonctionne depuis tout état initial et ne réécrit pas les choix par famille. **Quitter l’isolement** restaure les réglages et la présentation. Une pièce sélectionnée lors de l’isolement devient le nouveau sujet. Un changement de présentation applique ses positions sans perdre les choix des familles.
- La sélection conserve son rôle d’origine quand l’utilisateur bascule d’instrument. Les équivalents fonctionnels reçoivent leur propre nom et géométrie. Pour la béquille sur le droit et le panneau inférieur sur le queue, afficher la famille d’origine et un état « Sans équivalent » sans surligner une pièce arbitraire. En isolation, le côté sans équivalent garde le repère du meuble. Le retour à l’instrument d’origine retrouve la pièce et son isolation. La sélection du chapitre mécanique reste gérée par sa propre table d’homologie.
- Représenter des étouffoirs seulement dans le registre amorti de la scène. Aligner la présence de l’étouffoir de chaque note repère sur `noteHasDamper`. En position aiguë, une fiche d’étouffoir peut expliquer son absence pour la note même si la rangée existe ailleurs.

## Notes et trajet acoustique

| Commande | Note | MIDI | Particularité pédagogique |
| --- | --- | ---: | --- |
| Grave | La1 / A1 | 33 | Corde filée |
| Médium | Do4 / C4 | 60 | Cordes acier du registre médium |
| Aigu | Do7 / C7 | 96 | Registre sans étouffoir selon le modèle du labo |

Chaque bouton joue une seule note de référence via [audioEngine](../src/lib/audio/audioEngine.ts), à partir d’une interaction utilisateur. Utiliser le même timbre de référence pour les deux instruments. Respecter les réglages audio existants. Un clic rapide remplace l’animation et termine proprement la note précédente. Annuler les temporisations et les attaques en attente lorsqu’on quitte Anatomie. Éviter qu’un ancien relâchement coupe une nouvelle attaque de la même note. Un échec audio garde la démonstration visuelle disponible.

Mettre successivement en valeur le groupe de cordes joué, son chevalet, puis la table d’harmonie, sur les deux instruments. Depuis 0 %, ouvrir le meuble à la lecture quand la caisse est visible et que l’isolation est inactive. Conserver un libellé visible du trajet et du registre même si une pièce est masquée ou occultée. Respecter les masques choisis par l’utilisateur. Le réglage de mouvement réduit donne une mise en évidence fixe ou des poses sans interpolation. [Transmission de la vibration, Yamaha](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism002.html)

## Architecture et contraintes

- Brancher le mode Anatomie à côté du board et de l’inspecteur existants. Garder les modèles entiers et la cinématique de leçon indépendants. Extraire seulement les contrôles réellement partagés. Réutiliser les conventions FR/EN, le mécanisme de caméra et le pipeline audio à leurs frontières actuelles. Éviter d’ajouter une dépendance.
- Construire les volumes en Three.js/R3F par familles, avec géométries partagées ou instanciées pour les éléments répétés, cible de sélection élargie pour les cordes fines, et identifiants séparés du rendu. Charger le rendu 3D d’anatomie à la demande. Garder un rendu à la demande lorsqu’il est au repos et une seule scène instrument active en portrait.
- Conserver les entrées locales et métadonnées existantes. Afficher l’inspecteur et les commandes en HTML. Fournir un schéma anatomique de repli quand WebGL manque, est perdu, ou si les réglages du labo imposent le schéma. Les vues de repli donnent accès aux familles, à la sélection, à la comparaison, aux notes et au trajet.
- Utiliser des boutons de groupe correctement nommés, focus visible, commandes clavier et cibles tactiles. Garder les sélecteurs, notes et familles accessibles en portrait étroit, sans débordement horizontal. Une rotation ou un glissement ne sélectionne pas une pièce par erreur. Le mode hors ligne suit la stratégie PWA du labo pour le code, les pages et les échantillons.

## Exécution et vérification du Lot 1

1. **Modèles et contrat d’état**. Construire les deux silhouettes et leurs positions Entier, Ouvert et Éclaté, puis les données de sélection, de visibilité et d’homologie. Vérifier les enveloppes et axes, les ouvertures et les rôles absents.
2. **Intégration au labo**. Ajouter le sélecteur, les commandes de caméra, les deux dispositions et l’inspecteur. Vérifier que la bascule mobile retrouve l’équivalent ou annonce son absence, et que quitter l’isolement restaure les réglages.
3. **Démonstration et parcours**. Relier les trois repères à l’audio et au trajet visuel, puis au chapitre 01. Vérifier notamment les répétitions rapides, les changements de mode, le repli 2D et le mouvement réduit.
4. **Validation**. Couvrir les correspondances et les rôles absents, le rendu des états d’isolation et les données des trois repères en Vitest. Couvrir en Playwright le desktop côte à côte, le portrait et sa bascule, les trois présentations, les réglages par famille, un équivalent et une pièce sans équivalent, les notes et le passage au chapitre 01, ainsi que le repli 2D. Exécuter lint, typecheck, Vitest, build et Playwright. Vérifier visuellement les silhouettes à la même échelle en 3D et l’orientation des cordes. Consigner les contrôles effectués et toute limite de validation.

La première version est prête lorsque les deux pianos restent reconnaissables en vue entière, que leurs pièces principales se retrouvent dans la comparaison, que les trois notes permettent de suivre le même trajet jusqu’à la table et que les quatre chapitres gardent leurs commandes et leurs parcours.
