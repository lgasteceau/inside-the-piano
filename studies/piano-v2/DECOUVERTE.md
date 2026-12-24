# Découvrir puis reprendre un parcours

[Comparateur de 96 captures](http://127.0.0.1:5688/review/decouverte.html) · [Étude A/B/C](http://127.0.0.1:5687/review/selecteurs.html) · [Témoin V2.4](http://127.0.0.1:5685/?mode=comprendre)

Branche locale `codex/piano-selector-2` issue de V2.4 validée (`f05cf40`). Étude indépendante de V2.4.1. Variante D2 retenue pour la V2.4.2.

| Prototype | Trois parcours | Simulation à six | Accès |
| --- | --- | --- | --- |
| D1 · Compacte | [Essayer](http://127.0.0.1:5688/?mode=comprendre&selecteur=d1) | [Simuler](http://127.0.0.1:5688/?mode=comprendre&selecteur=d1&simulation=6) | Menu de titres, « Tous les parcours » et galerie depuis le pied de page. |
| D2 · Immersive | [Découvrir](http://127.0.0.1:5688/?mode=comprendre&selecteur=d2&visite=premiere) | [Simuler](http://127.0.0.1:5688/?mode=comprendre&selecteur=d2&visite=premiere&simulation=6) | Première visite dans la page, puis mêmes commandes que D1. |
| D3 · Illustrée | [Essayer](http://127.0.0.1:5688/?mode=comprendre&selecteur=d3) | [Simuler](http://127.0.0.1:5688/?mode=comprendre&selecteur=d3&simulation=6) | Menu illustré non modal dans la leçon et en pied de page. |

**Recommandation pour la revue.** D1 conserve l’accès immédiat au piano et donne les questions sur demande. Son menu tient aussi à six sur 320 px. D2 est la meilleure piste à tester pour une première découverte guidée, au prix d’un écran avant la scène. D3 facilite la lecture des questions à chaque choix, mais occupe davantage de place et demande du défilement. Ce jugement se fonde sur la disposition et les interactions mesurées. Aucune observation d’élèves.

## Parcours de revue

1. Dans D2, choisir Après la frappe, puis Cordes. Avancer d’une phase. Ouvrir [la reprise à trois](http://127.0.0.1:5688/?mode=comprendre&selecteur=d2) ou [la reprise à six](http://127.0.0.1:5688/?mode=comprendre&selecteur=d2&simulation=6) dans le même navigateur. Le stockage local distingue les deux catalogues. Sans choix mémorisé, l’accueil revient. « Revoir l’accueil » permet de répéter la découverte.
2. Essayer le [lien direct](http://127.0.0.1:5688/?mode=comprendre&selecteur=d2&parcours=apres&etape=cordes&phase=transmission) et la [passerelle depuis Anatomie](http://127.0.0.1:5688/?selecteur=d2&mode=anatomie&piece=strings). Ils conduisent au contenu demandé sans passer par l’accueil. Les commandes de pédale reviennent au repos. Aucun son ne reprend automatiquement.
3. Dans les trois prototypes, activer la pédale et tenir Do4. Ouvrir le menu puis revenir à Cordes. La leçon retrouve la phase précédant l’essai de pédale. Le geste et Après la frappe partagent leur phase. Échap ferme le choix et rend le focus. Les flèches, Début et Fin naviguent parmi les leçons, Entrée sélectionne. Le pied de page ouvre directement la galerie ou le menu D3.
4. Comparer les tailles dans le comparateur. Les vues de découverte D1 et D3 sont prises après ouverture du premier menu. D2 montre la page d’accueil. Les vues de retour utilisent Après la frappe au repère Cordes. Les liens interactifs de retour du comparateur ciblent ce même repère. « Reprendre ma leçon » utilise la mémoire réelle.

Les trois exemples 04 à 06 de la simulation sont fictifs, sans bouton ni route. Ils servent à mesurer la hauteur, sans reproduire le coût de trois images supplémentaires. La commande native a été retirée de la fiche du parcours. Les vignettes viennent des rendus de V2.4 avec repères désactivés. La vue oblique des cordes sépare les trois fils et montre leur contact avec le feutre. La lyre est cadrée sans les commandes HTML.

## Espace et coût

Chrome sans fenêtre, DPR 1. PC 1366 × 768 en premier, puis paysage 1024 × 768 et téléphones simulés 390 × 844 et 320 × 568. Tactile simulé hors PC, mouvement réduit sur les deux téléphones. Dernier passage en parallèle. Dimensions arrondies en pixels CSS, au retour sur Cordes.

| Format | Scène fermée, commune à D1/D2/D3 | Menu D1/D2 à 3 puis 6 | Menu D3 à 3 puis 6 |
| --- | --- | --- | --- |
| PC | 842 × 565 | 316 × 194 puis 363 de haut | 410 × 280 puis 500 de haut |
| Paysage | 631 × 565 | 316 × 194 puis 363 de haut | 338 × 280 puis 545 de haut |
| 390 | 390 × 219 | 316 × 194 puis 363 de haut | 374 × 280 puis 500 de haut |
| 320 | 320 × 176 | 304 × 194 puis 363 de haut | 304 × 282 puis 428 de haut |

Les menus se superposent à la page. Sur PC, les trois tiennent à gauche de la scène. Sur téléphone, ils couvrent temporairement les repères. D3 à six demande encore 134 px de défilement interne à 320 et 14 px sur tablette. La galerie et l’accueil se lisent verticalement sur petit écran. Aucun débordement horizontal constaté. L’accueil D2 ne monte pas de canevas 3D avant le choix.

- Deux gestes pour changer de leçon depuis le menu. Trois en passant par « Tous les parcours », deux depuis le pied de page. Une sélection à l’accueil D2. Aucun choix supplémentaire à la reprise. Ces comptes excluent le défilement.
- Ressources à l’entrée directe dans Le geste, hors HTML, serveur local sans compression HTTP. V2.4 charge 1 736 851 octets, A/B/C 1 743 116 et le paquet commun D 1 749 971. Le poids du code n’est pas isolé par variante.
- Les trois images WebP ajoutent 49 566 octets au premier affichage illustré. D1 ne les demande pas dans le menu simple. D2 les demande sur l’accueil, D3 à l’ouverture du menu. Les trois parcours en plus ne chargent aucune image.
- Quatre transitions à chaud par combinaison, du clic sur le choix à cinq images stables, soit 96 transitions. Médianes par combinaison de 597,5 à 601,5 ms sur PC et tablette, de 99 à 105 ms avec mouvement réduit. Cette durée inclut la caméra et exclut le temps de recherche. Elle ne permet pas de classer les prototypes.

Les 24 combinaisons vérifient la navigation réelle, les commandes clavier, le focus, la fermeture, les états du moteur sonore, la restauration de phase et l’absence de repli WebGL. Un contrôle complémentaire vérifie la sortie d’Observer, les liens, le rechargement et Anatomie sur PC et à 320 px. Le contexte WebGL libéré par l’ancienne scène ne doit pas faire basculer la nouvelle vers le schéma. Les 167 tests du dépôt, TypeScript et le lint des fichiers concernés passent. Restent à contrôler le tactile physique, les lecteurs d’écran, les autres moteurs de navigateur et les performances matérielles. L’arrêt est vérifié sur l’état logiciel, sans mesure acoustique.

La Timeline associe 12 vues à l’étude A/B/C. Pour chaque format historique, les deux menus de D1 correspondent à A, la galerie de D1 à B, et l’accueil D2 à la découverte illustrée de B. Cette dernière paire confronte deux présentations différentes, avec et sans scène derrière le choix.

## Reproduire

Depuis cette copie de travail, lancer le serveur dans un terminal réservé. Le port 5685 appartient au témoin.

```sh
node studies/piano-v2/build.mjs
node studies/piano-v2/serve.mjs 5688
```

Dans un autre terminal, garder les captures hors Git.

```sh
Z=studies/piano-v2
D=$(mktemp -d)/captures
node "$Z/discovery-entry.mjs"
node "$Z/discovery-check.mjs" "$D"
mkdir -p build/piano-v24/review
cp "$Z/decouverte.html" "$D"/*.png build/piano-v24/review/
```

Le contrôle écrit aussi `metrics.json`. La variable `PIANO_LAYOUT` accepte les formats pc, tablet, mobile et small séparés par des virgules.
