# Inside the Piano V2 · Ivoire & Papier

Loïc a validé la deuxième itération de la direction artistique. Le fond ivoire, le bordeaux, le laiton et les caractères de la piste A accompagnent les annotations et la coupe technique de la piste C. Les vues du piano proviennent des rendus de la variante D. Les liens privés de revue ont été remplacés par des liens vers ce document.

## Essayer la maquette

Depuis la racine du dépôt, exécuter `python3 -m http.server 5645 --bind 127.0.0.1 --directory docs/piano-v2`. Ouvrir [Observer](http://127.0.0.1:5645/) ou [Comprendre](http://127.0.0.1:5645/?mode=comprendre&phase=37&plan=detail).

Choisir une configuration, puis passer dans Comprendre. Sur les huit phases du geste, alterner Coupe, Détail et Comparer sans perdre la phase. Les vues du piano sont fixes. La mécanique reste schématique. Seuls le premier parcours et le Do4 sont interactifs.

## V2.0 fonctionnelle · validée

Le 23 décembre 2026, Loïc a validé [la mécanique du Do4](../../studies/grand-key/README.md). La [V2.0 manipulable](../../studies/piano-v2/README.md) réunit la direction validée, la variante D et le premier parcours. Elle se développe sur `codex/piano-v2-0`, depuis [dbbe5a2](https://github.com/lgasteceau/inside-the-piano/commit/dbbe5a26ed6c860837f300b0966bfbc9e684ff9a). Cette maquette reste le témoin graphique du [commit 4080d82](https://github.com/lgasteceau/inside-the-piano/commit/4080d825eab26dcb8e2ca93c28656d38a87c0d67). La copie locale explicite les types de boutons, les titres, le groupe de commandes et les familles de polices de repli.

## Feuille de route

| Étape | Résultat et critère de passage |
| --- | --- |
| V2.0 · validée | Observer le piano à queue D, le tourner et choisir directement trois quarts, profil ou dessus. Passer du clavier à sa mécanique isolée. Suivre le Do4 dans Comprendre avec la coupe, le son et huit phases nommées. Vérifier la frappe, le rebond, le retour de l’étouffoir, la restitution du cadrage et la distinction entre pression et rotation. |
| V2.1 | Approfondir les configurations, l’inspection des matériaux et les vues de détail. Vérifier les réglages mécaniques sur un instrument de référence, en particulier le départ de l’étouffoir. Mesurer les appareils physiques. |
| V2.2 | Étendre l’anatomie aux familles complètes et aux correspondances de la V1. Tester chaque visibilité et chaque isolation dans toutes les configurations. |
| V2.3 | Après validation de la note médium, étudier les registres et leurs variantes de cordes, de marteaux et d’étouffoirs. |
| V2.4 | Étendre les parcours à la vibration, à la résonance et à la répétition. Contrôler les gestes et l’écoute avec les pédales. |
| V2.5 | Généraliser le clavier, les nuances, la polyphonie et le MIDI après validation des registres. |
| V2.6 | Ajouter le piano droit photoréaliste et comparer les mécanismes au même instant. |

La mécanique d’une touche et la synchronisation du premier parcours, auparavant prévues en V2.3 et V2.4, passent en V2.0. Les étapes suivantes restent des propositions. La V1 et les études précédentes gardent leurs propres points d’entrée.

Pour chaque jalon, vérifier la navigation clavier, le tactile simulé, la lisibilité et la continuité entre modes. Conserver les captures appariées, décisions et limites dans Timeline privée. Avant remplacement de la V1, contrôler la parité des fonctions et des langues ainsi que les solutions de repli.

## Crédits

[Do4 Salamander Grand Piano d’Alexander Holm](assets/audio/credits.txt), [Lucide](assets/lucide.txt), [Source Serif 4](fonts/sourceserif4-OFL.txt), [Inter](fonts/Inter-LICENSE.txt) et [Geist](fonts/Geist-OFL.txt).
