# V2.6.0 · Rejouer Do4 sans tout relâcher

**Version actuelle validée** · [V2.6.1, manipulation directe et superposition](V261.md). Les mesures ci-dessous concernent le témoin V2.6.0.

[Essai libre](http://127.0.0.1:5694/) · [Planche annotée](http://127.0.0.1:5694/?planche) · [Témoin V2.5.3](http://127.0.0.1:5693/?mode=comprendre&phase=retour) · [Cadrage et sources](../../docs/piano-v2/sources-v2-6.md)

Prototype isolé validé, sur la base validée 8d024147dc4499803bffa8d825ebfa05771e8a8b. Do4 du piano à queue D, pédales relevées. Aucun son, aucune connexion MIDI, aucun ajout à la galerie.

## À essayer

1. Choisir **Frapper et tenir**. Le bâton pousse le rouleau puis s’échappe. Le marteau termine son trajet librement, touche les cordes et rebondit. L’attrape reçoit sa queue.
2. En **Loupe**, comparer les trois positions ou glisser le curseur. La tige bordeaux suit le bâton. Son sommet doit revenir sous le rouleau cerclé. Le levier de répétition soutient le rouleau pendant ce retour. À 0 %, l’attrape retient encore le marteau.
3. **Réappuyer**, même très tôt. En profil, compter les contacts avec les cordes. Revoir la seconde tentative avec le retour choisi. Le compteur conserve le total de l’essai. Modifier la remontée ramène au point de préparation après la première frappe. Recommencer revient au repos.
4. Le clavier permet la navigation par Tab, activation par Entrée ou Espace et réglage par flèches, Début et Fin. Pas à pas, actif d’emblée si les mouvements sont réduits, avance d’une pose nommée à la fois. Une perte de focus suspend la lecture. Glisser sur la vue pour tourner ou utiliser les boutons Profil et Oblique.

## Trois observations à cadrage fixe

La planche montre deux vues **avant** la seconde pression. Les résultats proviennent du parcours calculé ensuite. Les liens préparent la position sans lancer de lecture. Les pourcentages désignent la remontée depuis le fond, rapportée aux 10,1 mm de course du modèle. La phase temporelle du Geste suit une autre échelle.

| Exemple | Enfoncement restant | Décalage de la pointe par rapport au centre du rouleau sur z | Distance minimale tête–cordes pendant la deuxième tentative | Total |
|---|---:|---:|---:|---:|
| [À peine, 10 %](http://127.0.0.1:5694/?retour=10) | 9,09 mm | 4,98 mm | 14,10 mm | 1 frappe |
| [En partie, 45 %](http://127.0.0.1:5694/?retour=45) | 5,56 mm | 0,89 mm | 0 mm | 2 frappes |
| [Entièrement, 100 %](http://127.0.0.1:5694/?retour=100) | 0 mm | 0,45 mm | 0 mm | 2 frappes |

## Ce qui est calculé et ce qui reste illustratif

- Le maillage, les pivots, la course et les poses du premier coup sont ceux du Do4 V2.5.3. La corde reste un plan de contact fixe. Le curseur parcourt réversiblement la branche de relâchement. Réappuyer fixe le point d’inversion et engage la seconde pression. La vitesse de glissement ne détermine pas l’issue.
- À l’inversion, vérifier la séparation de l’attrape et de la queue du marteau, l’appui du levier, la liberté du talon sous le bouton, le retour de l’angle du bâton à celui du chevalet et le recouvrement en projection. La tolérance de calcul est de 10⁻⁶ dans l’unité concernée. Le rayon du sommet sert de proxy géométrique de recouvrement. Le jeu radial seul ne suffit pas.
- Si le bâton est replacé, inverser la loi d’enfoncement de la branche montante du marteau. Garder le marteau porté pendant la reprise du jeu et recalculer l’appui du levier. Dès la reprise de charge, suivre la frappe validée avec une impulsion supposée suffisante. Sinon, retracer en sens inverse les poses de relâchement jusqu’à la tenue, sans nouveau vol. C’est une approximation du trajet manqué.
- Les trajectoires sont échantillonnées tous les 4 ms d’animation au maximum. Le compteur exige le passage d’un jeu positif au contact tête–cordes. Les poses intermédiaires sont examinées même entre deux images. La vue s’arrête environ 420 ms sur une frappe en lecture continue. Ces durées sont pédagogiques.
- Les trois essais ne donnent aucun seuil universel. Le modèle ignore forces, énergie, frottements, délai du ressort et déformation du feutre. La seconde pression se déroule selon une consigne prédéfinie, sans inversion libre en plein vol. Une répétition lente ou très rapide peut différer sur instrument réel. Avant calibration, relever les contacts et les trajectoires avec un technicien sur une mécanique identifiée. [Askenfelt et Jansson, fig. 2](https://www.speech.kth.se/music/5_lectures/askenflt/timing.html) · [Kawai, §§8–9](https://ericjohnsonpianos.com/wp-content/uploads/2016/08/kawaigrandregulation.pdf#page=12).

## Recette du 25 décembre 2026

203 tests Vitest réussis dont neuf propres à la reprise. Balayage de 201 points d’inversion, soit 54 694 poses de seconde tentative. Jeu minimal des contraintes testées supérieur à −10⁻⁶ mm. Déplacements maximaux entre échantillons de 0,251 mm pour le sommet du marteau et 0,171 mm pour la pointe du bâton, arrondis par excès. Même comptage par pas de 8, 16, 33, 90 et 3 000 ms. Vérifications TypeScript et Biome réussies. Compilation Vite réussie avec avertissement de taille du module JavaScript unique, 687 ko avant compression et 190 ko gzip.

Chrome sans fenêtre, contextes temporaires, DPR 1, tactile simulé hors PC. Deux relectures du retour complet par format. Intervalles mesurés entre rappels requestAnimationFrame, arrêt pédagogique inclus. Les résultats décrivent la cadence de présentation sous plafond, sans mesure directe du GPU ni extrapolation aux appareils physiques.

| Fenêtre | Intervalles | Médiane / p95 | Cadence |
|---|---:|---:|---:|
| PC 1 440 × 900 | 364 | 16,7 / 16,7 ms | 60 i/s |
| Tablette paysage 1 024 × 768 | 363 | 16,7 / 16,7 ms | 60 i/s |
| Mobile 390 × 844 | 364 | 16,7 / 16,7 ms | 60 i/s |
| Compact 320 × 650 | 363 | 16,7 / 16,7 ms | 60 i/s |

Les quatre formats permettent la manipulation sans débordement horizontal. À 320 × 650, les commandes tiennent dans la fenêtre, les dernières lignes du pied de page demandent un léger défilement. La planche passe en colonne sur mobile. Les contrôles couvrent les trois résultats, les boutons tactiles, le curseur au clavier, le pas à pas, la pause, la perte de focus, la relecture et le lien de retour depuis la planche. WebGL est requis.

### Reproduire V2.6.0 depuis la racine du témoin b5c3e7f

```sh
node studies/reprise/build.mjs
PIANO_DIST="$PWD/build/reprise" node studies/piano-v2/serve.mjs 5694
```

Dans un autre terminal, avec le serveur en cours de fonctionnement, lancer les vérifications. La variable facultative REPRISE_SHOTS désigne le répertoire des captures.

```sh
node_modules/.bin/vitest run
node_modules/.bin/tsc -p studies/reprise
node_modules/.bin/biome lint studies/reprise
node studies/reprise/check.mjs
```
