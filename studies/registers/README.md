# Du grave à l’aigu · Prototype isolé V2.5.1

[Longueurs](http://127.0.0.1:5691/?vue=longueurs) · [Macro](http://127.0.0.1:5691/?vue=macro&note=C3) · [Corde idéale](http://127.0.0.1:5691/?vue=experience) · [Piano](http://127.0.0.1:5691/?vue=piano&note=C3) · [Comparateur](http://127.0.0.1:5691/review/index.html) · [Timeline privée](http://127.0.0.1:5469/?page=history&id=pianov251)

Branche locale `codex/piano-v2-5-1` issue du [prototype validé b483a9c](https://github.com/lgasteceau/inside-the-piano/commit/b483a9c081206b31f4b3357789014f5d7eda43c4). Loïc a retenu La0, Do3 et La5. Cette expérience indépendante est silencieuse. Aucun échantillon, moteur sonore, sélecteur D2, maillage du modèle D ou nouvelle mécanique n’est chargé. Les polices et la palette reprennent le langage visuel du projet. Les témoins [V2.4.2](http://127.0.0.1:5689/) et [V2.5](http://127.0.0.1:5690/) restent indépendants.

## Essai de revue

1. Dans Longueurs, cliquer sur La0, l’épingler sous le dessin puis choisir Do3 sur le clavier ou sur sa ligne. Comparer les masses par mètre. Les colonnes se permutent. Libérer puis épingler une autre note pour changer de paire.
2. Lancer la vibration. Mettre en pause, comparer les trois positions et reprendre. Le retour au repos se fait à huit secondes ou par la flèche circulaire. La perte de focus suspend la lecture. En mouvement réduit, une commande alterne repos et instant figé. Déplacer le curseur pour parcourir les huit secondes. Le point rouge suit le milieu du groupe, y compris entre les deux cordes de Do3. Les compteurs donnent 1, 4,76 et 32 cycles sur la fenêtre entière.
3. Passer en Macro. Tourner de 0° à 90° au curseur, aux flèches du clavier ou avec « En bout ». Les trois groupes partagent le grossissement. Les extrémités dégagées exposent la construction interne. Activer la loupe puis choisir la note au clavier. Le grossissement s’adapte, les extrémités hors champ sont volontaires. La sélection des notes et la paire sont conservées.
4. Dans Corde idéale choisir 5, 10 puis 20 g/m. La longueur de La5 et sa tension restent fixes. La fréquence passe approximativement de 880 à 622 puis 440 Hz. La dernière valeur n’est pas une reconstitution de la corde de La4.
   Faire vibrer et modifier la masse en cours de lecture. Le point de la courbe, la durée d’un cycle à l’écran et le profil de la corde partagent le même calcul. Chaque changement repart de la déformation maximale. En mouvement réduit, avancer par pas de 0,05 s.
5. Ouvrir Piano puis choisir Do3. Les pointillés relient les touches aux cordes. Les traits pleins repèrent les groupes jusqu’au chevalet. Revenir aux longueurs avec la même note.
6. Le comparateur réunit cinq états communs par format et deux vues nouvelles côté V2.5.1. Utiliser les sélecteurs puis déplacer le séparateur. Comparer repos et vibration pour contrôler les appuis. Macro et Longueurs utilisent volontairement deux échelles différentes.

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

## Références de rendu

- [Galerie Piano Strings](https://piano-strings.com/gallery) · [double filage conique](https://piano-strings.com/gallerypics/CIMG0095.JPG), [arrêt du fil simple](https://piano-strings.com/gallerypics/CIMG0096.JPG), [extrémité coupée](https://piano-strings.com/gallerypics/CIMG0111.JPG). Plusieurs finitions existent. L’étude retient la coupe franche et décale les deux arrêts pour exposer le raccord. Les photos ne renseignent pas la terminaison de l’Estonia-Minion.
- [Jema Pianos, détail de corde de basse](https://jemapianos.com.au/articles/piano-strings/) · contraste entre acier clair et cuivre ambré, reflets discontinus et creux sombres. Le rendu utilise des hélices, des disques de coupe et un matériau métallique procédural. Le grain et les stries modulent normale, couleur et rugosité. Le relief microscopique est optique, sans relevé de surface. Aucune photo externe embarquée.
- La vue Piano superpose trois tracés indicatifs au [rendu orthographique local](../../docs/piano-v2/assets/D/photod-top.png) selon les repères du [modèle D](../grand-d/strings.ts). La vue fixe évite de charger la scène complète. Do3 y est représenté en acier nu. Le dessin ne permet ni de mesurer un instrument ni de déduire le plan de l’autre.

## Reproduire localement

Après installation à la racine, depuis `studies/registers`, lancer `node build.mjs`, puis `node serve.mjs` dans un terminal réservé. Le service utilise le serveur statique du projet, en lecture seule sur 127.0.0.1, avec son propre dossier de sortie. Aucun profil navigateur personnel n’intervient.

```sh
npx tsc --noEmit -p tsconfig.json
npx biome lint --diagnostic-level=warn .
out=$(mktemp -d)
node check.mjs "$out/captures"
node review.mjs "$out/captures" "$captures_v25"
node measure.mjs
```

À la racine, `npx vitest run` vérifie également les douze cas de cette étude. Le dossier de captures doit être inédit. Définir captures_v25 comme le dossier témoin produit par check.mjs du commit b483a9c sur 5690. La revue générée et les images restent hors du dépôt. Les diagnostics de rendu ne sont exposés qu’avec `?inspect`.

## Recette du 24 décembre 2026

183 tests réussis, TypeScript, lint et compilation Vite. Les 35 captures couvrent 25 paires avec V2.5 et dix vues nouvelles. Chrome 154 en contexte jetable, Metal sur Apple M5, DPR 1. Aucun appel audio ou réseau externe observé. Les profils tablette et mobile simulent les dimensions et le toucher sur le même ordinateur.

| Format | Affichage V2.5.1 | Médiane / p95 | p95 V2.5 archivé |
|---|---:|---:|---:|
| PC 1 440 × 900 | 60,0 i/s | 16,7 / 16,8 ms | 16,7 ms |
| PC 1 280 × 720 | 60,0 i/s | 16,7 / 16,7 ms | 16,7 ms |
| Tablette 1 024 × 768 | 60,0 i/s | 16,7 / 16,7 ms | 16,7 ms |
| Mobile 390 × 844 | 60,0 i/s | 16,7 / 16,7 ms | 16,8 ms |
| Mobile 320 × 650 | 60,0 i/s | 16,7 / 16,8 ms | 16,7 ms |

Chaque mesure retient 84 intervalles après 12 de chauffe en vibration. Le témoin est historique. Ces mesures plafonnées ne quantifient ni le temps GPU ni la marge restante. Le second passage compte les rendus sur trois secondes de mouvement, respectivement 59,97, 60,00 et 60,00 i/s sur PC 1 440, tablette et mobile 390. Même résultat au balayage sur les trois formats, 90 rendus pour 90 angles en 1,50 s puis zéro rendu supplémentaire en 1,5 s de repos. La macro passe de 139 712 à 233 472 triangles à 18 appels de dessin pour arrondir les spires de La0. Les longueurs au repos restent à 24 appels et 35 928 triangles. Vérifier la lisibilité du filage de Do3 et le coût de la macro sur tablette physique avant intégration.

Les essais couvrent sélection, épinglage, permutation, clavier, tactile, angle, loupe, pause, reprise, perte de focus, mouvement réduit, déplacement du curseur, compteurs, valeurs de la courbe, animation et pas manuel, retour depuis le modèle D, retour au repos et restauration WebGL sur PC. À 320 × 650, la planche tient dans le premier écran. Explications et tableau se lisent plus bas. Le comparateur a été contrôlé à 1 440, 390 et 320 px sur les cinq formats avec décodage des deux images et contrôle des dimensions.
