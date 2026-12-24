# Du grave à l’aigu · Prototype isolé V2.5

[Longueurs](http://127.0.0.1:5690/?vue=longueurs) · [Macro](http://127.0.0.1:5690/?vue=macro&note=C3) · [Corde idéale](http://127.0.0.1:5690/?vue=experience) · [Comparateur](http://127.0.0.1:5690/review/index.html) · [Timeline privée](http://127.0.0.1:5469/?page=history&id=pianov25proto)

Branche locale `codex/piano-v2-5-prototype` issue du [cadrage bfeae5f](https://github.com/lgasteceau/inside-the-piano/commit/bfeae5f3c4b81fbde090efa9da2666aa46456b54). Loïc a retenu La0, Do3 et La5. Cette expérience indépendante est silencieuse. Aucun échantillon, moteur sonore, sélecteur D2, piano D ou nouvelle mécanique n’est chargé. Les polices et la palette reprennent le langage visuel du projet. Les témoins 5686 et 5688 restent indépendants.

## Essai de revue

1. Dans Longueurs, cliquer sur La0, l’épingler sous le dessin puis choisir Do3 sur le clavier ou sur sa ligne. Comparer les masses par mètre. Les colonnes se permutent. Libérer puis épingler une autre note pour changer de paire.
2. Lancer la vibration. Mettre en pause, comparer les trois positions et reprendre. Le retour au repos se fait à huit secondes ou par la flèche circulaire. La perte de focus suspend la lecture. En mouvement réduit, une commande alterne repos et instant figé.
3. Passer en Macro. Tourner de 0° à 90° au curseur, aux flèches du clavier ou avec « En bout ». Les trois groupes partagent le grossissement. Les extrémités dégagées exposent la construction interne. La sélection des notes et la paire sont conservées.
4. Dans Corde idéale choisir 5, 10 puis 20 g/m. La longueur de La5 et sa tension restent fixes. La fréquence passe approximativement de 880 à 622 puis 440 Hz. La dernière valeur n’est pas une reconstitution de la corde de La4.
5. Le comparateur réunit cinq états par format. Utiliser les sélecteurs puis déplacer le séparateur. Comparer repos et vibration pour contrôler les appuis. Macro et Longueurs utilisent volontairement deux échelles différentes.

## Données et choix de représentation

[A. Stulov, *Physical modelling of the piano string scale*, Applied Acoustics 69, 2008, p. 981, tableau 1](https://homes.ioc.ee/stulov/appl08.pdf#page=5) · [Audit et sources](../../docs/piano-v2/sources-v2-5.md) · [Feuille de route](../../docs/piano-v2/feuille-de-route-v2-5.md)

Plan de cordage proposé pour le petit piano à queue Estonia-Minion. Les cotes sont données par corde. La longueur vibrante L se distingue de la distance de frappe l.

| Note · touche | Cordes | L en mm | Diamètre acier en mm | Filage cuivre en mm | g/m | N |
|---|---:|---:|---:|---|---:|---:|
| La0 · 1 | 1 | 1 239,2 | 1,500 | Deux fils, somme 3,70 | 290,6 | 1 350 |
| Do3 · 28 | 2 | 1 007,4 | 0,975 | Un fil de 0,20 | 10,8 | 747 |
| La5 · 61 | 3 | 208,3 | 0,900 | Aucun | 5,0 | 672 |

- En vue commune, les points d’appui sont alignés sur une règle de 0 à 1 300 mm. Le diamètre, les espacements, les supports et l’amplitude sont graphiques. Le trait de cuivre en vue générale résume le filage. Les segments de 36 mm en macro utilisent des cylindres et des tubes hélicoïdaux procéduraux. Pour La0, deux diamètres illustratifs de 1,65 et 2,05 mm respectent la somme publiée. Leur répartition, les pas, les arrêts du filage et l’espacement des brins ne sont pas connus. La vue en bout est une projection, sans prétention de coupe métallographique.
- La convention La4 = 440 Hz donne 27,50, 130,81 et 880 Hz. Seul le mode fondamental sinusoïdal est illustré. Les appuis sont fixes, les fils d’un même groupe ont le même mouvement, la fréquence affichée est divisée par 220 pour l’animation. La0 effectue un cycle en huit secondes. L’entrée et la sortie progressives sont graphiques. L’accord réel, la rigidité, l’inharmonicité, les battements, les étouffoirs et le rayonnement ne sont pas simulés.
- La courbe donne le calcul idéal f = √(T/μ)/(2L). Elle n’utilise aucune mesure audio. L’exemple de La0 à 9,45 m suppose une corde idéale de 5 g/m sous 1 350 N à 27,5 Hz. Il ne valide pas la résistance de ce fil.
- Le plan D diffère notamment pour Do3. La comparaison reste hors de l’application et de sa navigation. En l’absence de WebGL, le tableau et les segments de longueur persistent. La macro nécessite WebGL.

## Reproduire localement

Après installation à la racine, depuis `studies/registers`, lancer `node build.mjs`, puis `node serve.mjs` dans un terminal réservé. Le service utilise le serveur statique du projet, en lecture seule sur 127.0.0.1, avec son propre dossier de sortie. Aucun profil navigateur personnel n’intervient.

```sh
npx tsc --noEmit -p tsconfig.json
npx biome lint --diagnostic-level=warn .
out=$(mktemp -d)
node check.mjs "$out/captures"
node review.mjs "$out/captures"
node measure.mjs
```

À la racine, `npx vitest run` vérifie également les dix nouveaux cas. Le dossier de captures doit être inédit. La revue générée et les images restent hors du dépôt. Les diagnostics de rendu ne sont exposés qu’avec `?inspect`.

## Recette du 24 décembre 2026

181 tests réussis, TypeScript, lint et compilation Vite. Les 25 captures confrontent les états à format égal, sans tenter de comparer les dimensions de l’Estonia à une autre caisse. Chrome 154 en contexte jetable, Metal sur Apple M5, DPR 1. Aucun appel audio ou réseau externe observé. Les profils tablette et mobile simulent les dimensions et le toucher sur le même ordinateur.

| Format | Cadence d’affichage | Intervalle médian / p95 |
|---|---:|---:|
| PC 1 440 × 900 | 60,0 i/s | 16,7 / 16,7 ms |
| PC 1 280 × 720 | 60,0 i/s | 16,7 / 16,7 ms |
| Tablette 1 024 × 768 | 60,0 i/s | 16,7 / 16,7 ms |
| Mobile 390 × 844 | 60,0 i/s | 16,7 / 16,8 ms |
| Mobile 320 × 650 | 60,0 i/s | 16,7 / 16,7 ms |

Chaque mesure retient 84 intervalles après 12 de chauffe. Un second passage compte les rendus pendant trois secondes de mouvement sur PC, tablette et mobile 390 px, environ 60 par seconde. La vue commune mobilise 24 appels de dessin et 35 928 triangles, la macro 18 et 139 712. Lors d’un balayage de 90 angles sur ces trois formats, la prise en compte de la seule variation effective de taille réduit les rendus de 179 à 90. Aucun nouveau rendu dans les 1,5 s suivant la stabilisation. Ces intervalles ne mesurent pas le temps GPU. Vérifier la lisibilité du filage et la fluidité sur une tablette physique moins puissante.

Les essais couvrent sélection, épinglage, permutation, clavier, tactile, angle, pause, reprise, perte de focus, mouvement réduit, valeurs de la courbe, retour au repos et perte puis restauration WebGL sur PC. À 320 × 650, le bas de la planche nécessite environ 20 px de défilement. Les explications et le tableau se lisent plus bas.
