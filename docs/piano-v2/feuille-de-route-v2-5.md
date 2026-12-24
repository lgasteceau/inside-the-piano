# Du grave à l’aigu · Feuille de route proposée

[Décision à revoir](cadrage-v2-5.md) · [Données et limites](sources-v2-5.md) · [Comparaison de la pédale existante](http://127.0.0.1:5686/?mode=comprendre&parcours=pedale)

Cette feuille de route prépare une réalisation ultérieure. Aucun changement de l’application, du sélecteur, du modèle ou du son dans ce jalon.

## Ordre de réalisation

| Lot | Travail proposé | Effort relatif | Condition de passage |
|---|---|---|---|
| 0 · Revue | Choisir le trio et la place de l’écoute. Revoir les trois lignes du tableau 1 et les limites du dessin D avec Loïc. | Faible | Une référence nommée, une légende de provenance et une décision explicite sur le son. |
| 1 · Comparaison statique | Produire la règle commune, les positions de clavier et les coupes, d’abord sur PC. Garder la géométrie D intacte. | Moyen | Sans animation, compter 1/2/3 et distinguer âme, filage et longueur parlante. Vérifier la lisibilité à 320 px. |
| 2 · Exploration | Ajouter la sélection libre, la note épinglée, le retour arrière, le calcul idéal et la table accessible. | Moyen | Changer une seule grandeur à la fois, retrouver la référence, tout parcourir au clavier. |
| 3 · Intégration | Relier Anatomie et Comprendre après décision sur le sélecteur parallèle. Réutiliser la représentation graphique uniquement là où les données le permettent. | Moyen à élevé | Préserver les trois parcours existants et retrouver caméra, masques et phase. Aucune note bloquée, aucune attaque induite. |
| 4 · Recette | Tester PC, tablette paysage et mobile, puis un appareil tactile réel. Comparer les coûts à V2.4.1. | Moyen | Relecture des unités, des sources, des états, du rendu au repos et du protocole utilisateur ci-dessous. |

**Premier périmètre recommandé** · Une seule planche comparative 2D manipulable intégrée à Comprendre. Trois positions, deux colonnes comparables, une macro et une seule expérience de masse linéique. Pas d’obligation de charger la 3D pendant la comparaison. L’écoute partielle et le spectre restent des options séparées. La priorité est de pouvoir expliquer le rôle du cuivre.

## Navigation et transitions

- **Observer** garde son piano et ses configurations. Aucun nouvel élément permanent.
- **Anatomie → Cordes** propose « Comparer les registres ». La pièce Clavier peut proposer « Situer les trois notes ». Le chevalet de table renvoie au trajet du Do4. Le chevalet de mécanique reste dans Le geste. Les pédales renvoient à Pédale forte.
- **Comprendre** accueille « Du grave à l’aigu » à côté des trois parcours après arbitrage du sélecteur. Ce cadrage ne choisit ni son apparence ni sa structure. Un lien direct devrait accepter uniquement les notes documentées. Une sélection absente ou invalide revient à la comparaison initiale La0 et La5, sans lecture.
- **Continuité** · Conserver séparément le cadrage de D, la pièce sélectionnée et les masques, la phase du Do4, les deux notes comparées et le zoom de la macro. L’entrée arrête proprement toute voix active et annule une démonstration de pédale. La phase pédagogique peut être restaurée à l’arrêt. Ne jamais rétablir une touche physique maintenue ou une pédale enfoncée après interruption.
- **Repère spatial** · Partir de la touche sélectionnée sur une bande de clavier. Passer par un fondu court vers une planche portant le nom de l’Estonia. Éviter un morphing suggérant une continuité métrique entre D et cette planche. En mouvement réduit, basculer instantanément et rendre le focus à la commande d’origine au retour.
- **Paire** · La note épinglée reste à sa place. L’autre change librement. Si les deux coïncident, montrer une fiche unique et proposer de choisir une autre note. Le bouton « Permuter » échange les colonnes. « Réinitialiser » annule l’essai et conserve la paire. Aucune action sur la caméra, le zoom ou le choix de note ne doit jouer du son.

## Graphiques et accessibilité

| Question | Représentation | Statut à afficher |
|---|---|---|
| Quelle longueur vibre ? | Segments alignés sur une règle de 0 à 1 300 mm. Appuis marqués, longueur exacte en texte. | Plan publié, Estonia-Minion |
| Que voit-on en coupe ? | Vue perpendiculaire au groupe. Même grossissement entre notes, barre de 1 mm sur les dimensions connues. Dessin éclaté distinct pour les couches et les espacements inconnus. | Cotes publiées et détails schématiques identifiés séparément |
| Que change la masse ? | Axe horizontal μ de 5 à 20 g/m, axe vertical fréquence de 0 à 1 000 Hz. L = 208,3 mm et T = 672 N restent fixes. | Calcul de corde idéale, hors instrument |
| Pourquoi le son persiste-t-il ? | Dans la leçon existante, temps de 0 à 2,8 s et niveau du mixage en dB relatifs, plancher −60 dB. | Mesure préalable du Do4, deux prises par condition |
| Comment vibrerait une corde idéale ? | Option ultérieure, temps en ms et déplacement relatif de −1 à +1 sans unité, même fenêtre temporelle entre notes. Afficher la période en ms. | Simulation normalisée. Aucune amplitude mesurée. |

**Expérience minimale.** Partir de la valeur de La5 puis faire varier uniquement μ. À 5 g/m, on calcule environ 880 Hz. À 10 g/m, 622 Hz. À 20 g/m, 440 Hz. La dernière valeur n’est pas le réglage de la corde La4 du piano. Le changement de masse est hypothétique. Donner des boutons 5, 10 et 20 g/m, accessibles sans glissement, et un retour à 5. Conserver les valeurs publiées en lecture seule. La tension ne sert jamais de consigne de réglage.

**Mutualiser avec prudence.** Dans [Compare](../../studies/piano-v2/Sustain.tsx#L145), les abscisses sont des milieux de fenêtres et la transformation verticale suppose les dB. Isoler à terme le cadre SVG, les graduations, les styles de courbes, la légende, les repères, la description et une table HTML. Chaque série fournit ses couples x/y, ses unités, son domaine, sa provenance, son mode d’arrondi et sa référence. La mesure de [l’enveloppe](../../studies/piano-v2/envelope.mjs) conserve sa sonde et son origine temporelle. Le calcul de fréquence reste indépendant. Aucune conversion visuelle d’une décroissance en oscillation. Deux grandeurs de dimensions différentes exigent deux graphiques. Le curseur ne doit pas réveiller la scène 3D.

**Lecture sans son et sans couleur.** Afficher la question, les notes et les résultats avant les explications longues. Combiner trait, pointillé, symbole et nom. Donner les valeurs exactes dans un tableau lisible par lecteur d’écran, un résumé de l’écart et une annonce courte après validation de la valeur. Éviter les annonces à chaque image. Maintenir un focus visible, un ordre clavier logique et des cibles de 44 px au moins comme objectif de conception. Pas de survol obligatoire, de déplacement continu imposé ou d’information dépendant du timbre.

**Formats.** PC 1 440 × 900 puis 1 280 × 720, deux colonnes et axe commun. Tablette 1 024 × 768, mêmes contrôles au toucher. Mobile 390 × 844 et 320 px, notes et action principale en tête, segments superposés verticalement sur la même échelle, macro et table ensuite. À 200 % de zoom, permettre le défilement vertical et conserver les unités à côté des nombres.

## Recette proposée

1. **Données** · Vérifier numéros MIDI, effectifs, diamètres et longueurs contre la publication. Contrôler les conversions en m et kg/m. Vérifier les fréquences de référence au centième de Hz et les trois résultats idéaux à 1 Hz près. Les valeurs inconnues restent explicitement absentes.
2. **Perception** · Vérifier les trois paires dans les deux sens. Aucun redimensionnement automatique ne doit faire paraître deux longueurs égales. Distinguer une note de trois cordes et trois notes. Cinq personnes novices essaient le parcours sans son. Objectif proposé, au moins quatre expliquent le rôle du cuivre et prédisent le sens du changement de fréquence à tension et longueur fixes. Ce test reste à réaliser.
3. **Régression** · Vérifier accès directs, précédent, masques et isolation, clavier, tactile, mouvement réduit, perte de focus, onglet masqué et repli sans WebGL. Rejouer les huit phases, les cinq étapes, les quatre états et les deux ordres de relâchement. Vérifier que les valeurs de la courbe de pédale restent identiques. Aucun MP3 additionnel chargé par la planche silencieuse.
4. **Rendu** · Comparer V2.4.1 et candidate sur matériel commun en AB puis BA, puis sans plafond. Distinguer les caméras calibrées des vues pédagogiques. Mesurer médiane et p95 CPU/GPU, cadence, passes, copies de vignette, activité hors vue et après stabilisation. Sur planche statique, viser zéro nouvelle image WebGL pendant deux secondes sans entrée. Conserver un contrôle A/A. [Mesures de référence](http://127.0.0.1:5686/review/perf.html).

## Travaux distincts à programmer

- **Suivi GPU** · Reprendre le diagnostic variable à 60 Hz au prochain jalon technique de rendu, avec contrôle sur machine moins puissante avant toute nouvelle scène lourde. Ne pas réduire les matériaux, les reflets ou la résolution sur cette seule base.
- **Levée collective** · Réserver au prochain jalon consacré à Pédale forte. Identifier la dernière touche munie d’un étouffoir sur un instrument précis et documenter la barre de levée. Comparer Do4, une autre note amortie et une note sans feutre, sans nouvelle attaque.
- **Résonance sympathique** · Étude acoustique ultérieure après la levée collective, avec protocole et sources sonores autorisées capables de distinguer corde excitée et simple prolongation. Les neuf fichiers et l’enveloppe actuelle ne démontrent pas ce phénomène.
