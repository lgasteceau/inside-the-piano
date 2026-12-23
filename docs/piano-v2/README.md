# Inside the Piano V2 · Ivoire & Papier

Loïc a validé la deuxième itération de la direction artistique. Le fond ivoire, le bordeaux, le laiton et les caractères de la piste A accompagnent les annotations et la coupe technique de la piste C. Les vues du piano proviennent des rendus de la variante D. Les liens privés de revue ont été remplacés par des liens vers ce document.

## Essayer la maquette

Depuis la racine du dépôt, exécuter `python3 -m http.server 5645 --bind 127.0.0.1 --directory docs/piano-v2`. Ouvrir [Observer](http://127.0.0.1:5645/) ou [Comprendre](http://127.0.0.1:5645/?mode=comprendre&phase=37&plan=detail).

Choisir une configuration, puis passer dans Comprendre. Sur les huit phases du geste, alterner Coupe, Détail et Comparer sans perdre la phase. Les vues du piano sont fixes. La mécanique reste schématique. Seuls le premier parcours et le Do4 sont interactifs.

## Feuille de route

**Intégration en attente.** Terminer et examiner le prototype mécanique d’une touche avant de lancer la V2.0. Vérifier la frappe, le rebond, la tenue, le retour de l’étouffoir, la synchronisation sonore et la distinction entre pression et rotation. Ajuster le découpage après cette revue. La V1 reste indépendante.

| Étape envisagée | Résultat attendu |
| --- | --- |
| V2.0 | Intégrer le modèle D en 3D continue dans la DA validée et tester un cadrage plus généreux sur ordinateur et mobile. |
| V2.1 | Rotation, zoom, loupe, repères et configurations Fermé, Ouvert, Démonté, Éclaté. Essayer les vues 3/4, Profil et Dessus en accès direct. Privilégier les noms aux pourcentages de progression. |
| V2.2 | Reprendre l’anatomie de la V1, l’isolation des familles et les états visible, fantôme et masqué. |
| V2.3 | Raccorder la mécanique d’une touche et son Do4. |
| V2.4 | Synchroniser la coupe et la mécanique réelle du premier parcours. Conserver note, phase, calques et cadrage compatible. Employer « Échappement » sur tous les formats. |
| V2.5 | Généraliser le clavier, le son, les pédales, le MIDI et les parcours sur la vibration, la résonance et la répétition. |
| V2.6 | Ajouter le piano droit photoréaliste et comparer les mécanismes au même instant. |

Pour chaque jalon, vérifier la navigation clavier, le tactile simulé, la lisibilité et la continuité entre modes. Conserver les captures appariées, décisions et limites dans Timeline privée. Avant remplacement de la V1, contrôler la parité des fonctions et des langues ainsi que les solutions de repli.

## Crédits

[Do4 Salamander Grand Piano d’Alexander Holm](assets/audio/credits.txt), [Lucide](assets/lucide.txt), [Source Serif 4](fonts/sourceserif4-OFL.txt), [Inter](fonts/Inter-LICENSE.txt) et [Geist](fonts/Geist-OFL.txt).
