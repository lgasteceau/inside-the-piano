# Jouer · V2.11-A

Prototype local silencieux pour revue, issu du [cadrage](../../docs/piano-v2/cadrage-clavier-88.md) au commit `14fc326a`. La [planche](planche.html) compare les mêmes gestes en SVG et en 3D. Ses captures restent consultables sans compilation.

## Ouvrir le prototype

Depuis la racine du dépôt avec les dépendances du projet installées, exécuter `node studies/jouer/build.mjs`, puis ouvrir [A · Coupe SVG](../../build/jouer/svg.html) ou [B · Vue 3D](../../build/jouer/3d.html) dans un navigateur. Les deux fichiers HTML autonomes contiennent le même code. Le nom du fichier choisit la vue initiale. Aucun serveur requis. La compilation écrit dans le répertoire local ignoré `build/jouer`.

1. Cocher **Maintien par touche** pour essayer l’accord avec une souris. Appuyer sur Do4, Mi4 et Sol4. Les marteaux reviennent, trois étouffoirs restent levés.
2. Changer de coupe. Activer **Forte**. Libérer les trois touches par un nouvel appui sur chacune. Tous les feutres restent levés. Désactiver la forte pour les reposer.
3. Déplacer la fenêtre depuis la miniature. Comparer Mi6 et Fa6. Le dernier étouffoir équipe Mi6. **Tout arrêter** ou Échap libère les touches, la pédale et les voix simulées.
4. Sans maintien, poser plusieurs doigts ou glisser entre les touches. Au clavier, Tab entre dans le groupe. Flèches, Début et Fin déplacent le focus. Espace et Entrée jouent la touche ciblée. Les raccourcis physiques suivent les lettres affichées, selon le profil AZERTY ou QWERTY choisi. Maj gauche tient la forte lorsque le clavier a le focus. Les raccourcis peuvent être désactivés. **Lire l’état** annonce les notes tenues et la dernière touche manipulée.

## Périmètre et compromis

- [Modèle](piano.ts) partagé pour 88 hauteurs et 68 feutres, selon les noms et la limite du modèle V1. La miniature représente toute l’étendue. La fenêtre active montre de 6 blanches à 320 px à 21 sur grand écran. Les noires situées exactement sur un bord se découvrent en déplaçant la fenêtre d’une blanche. Le cadre et le compteur signalent les tenues hors champ.
- [Entrées et horloge](app.ts) communes aux deux rendus. Les propriétaires distincts d’une même touche partagent une frappe. Un glissé libère l’ancienne touche. La dernière libération déclenche l’amortissement si le feutre est présent et la forte inactive. Les 32 voix ne sont que des identifiants avec une échéance de fin simulée de 6 s au maximum et une extinction de 90 ms. Ces durées ne décrivent aucune prise acoustique.
- [Coupe](render.ts) frontale du queue. Le trait or repère le contact avec les cordes horizontales. La touche descend, la tête monte puis revient et le feutre rouge se soulève. Le contact est volontairement prolongé à 28 ms pour être lisible. Le retour se termine 120 ms après l’impact. Le mouvement réduit conserve les positions de touche et de feutre en supprimant la course rapide du marteau.
- A utilise des rectangles SVG. B utilise une caméra orthographique, un éclairage et une géométrie extrudée instanciée avec biseaux. La vue reste fixe pour comparer les rendus. Les 820 pièces simplifiées restent allouées. Seules les rangées visibles sont repositionnées. La 3D envoie le lot entier, y compris les instances réduites hors fenêtre. Les deux solutions utilisent les mêmes boutons HTML. Une indisponibilité ou perte de WebGL revient à A.
- La coupe est un schéma de positions. Elle ne modélise ni les pivots complets, ni la géométrie des cordes par registre, ni l’échappement ou le réarmement partiel. Aucune intégration à la visite, aucune banque, sortie sonore, connexion MIDI, lecture de morceau ou opération Timeline. L’entrée V1, la visite V2 et les documents acoustiques sont inchangés.

## Reproduire les contrôles

Depuis la racine, après compilation, lancer séparément les commandes suivantes. Chrome local est requis pour les essais Playwright sans interface et en profil temporaire. Sur Mac, le lanceur du projet utilise Metal. Le mode logiciel se demande séparément avec `GRAND_SOFTWARE=1`.

```sh
node_modules/.bin/vitest run studies/jouer/piano.test.ts
node_modules/.bin/tsc --ignoreConfig --noEmit --target es2022 --module esnext --moduleResolution bundler --strict --skipLibCheck --types vite/client studies/jouer/*.ts
node_modules/.bin/biome lint studies/jouer
node_modules/.bin/biome format studies/jouer
node studies/jouer/check.mjs
node studies/jouer/bench.mjs
node studies/jouer/bench.mjs 390-svg-12
node studies/jouer/drift.mjs
```

Le contrôle fonctionnel crée ses captures dans `build/jouer/preuves`. L’option `--capture` actualise celles de cette étude. Les mesures locales sont écrites dans `build/jouer`. L’option d’URL `?measure` expose la sonde uniquement sur demande. Le paramètre `delay` accepte 0, 12 ou 24 ms.

## Méthode de comparaison

Chrome sans interface, profil temporaire, écran simulé de 1440 × 900 ou 390 × 844 avec tactile activé sur le second format. Même densité de 1 pour isoler l’effet du format, plafond de rendu de 1,5 en usage courant. Référence de cadence de 60 Hz. Chaque couple format/rendu reçoit trois passes avec une valeur de délai différente par passe. Une chauffe de 42 appuis précède 250 appuis de 68 ms espacés de 120 ms sur quatre positions physiques. L’ordre A/B est inversé pour 0 ms. Le banc injecte des événements clavier sur les deux formats. Le multipoint est vérifié séparément par émulation tactile.

Les délais sont mesurés avec `performance.now()`. La réponse part de la réception par le gestionnaire et s’arrête à la fin de la première soumission de dessin. L’écart d’impact part de l’échéance et s’arrête à la soumission de la première image calculée à partir de cette échéance. Un contact manqué indique que cette image arrive hors de la pose de contact. L’intervalle entre images exclut le repos. Le coût de dessin mesure la mise à jour des éléments SVG ou la soumission WebGL côté processeur. Il exclut la fin du calcul GPU, la composition de la page et la latence physique de l’écran. La durée d’une frappe matérielle ne se déduit pas de ces chiffres.

Le contrôle complémentaire de 60 s affiche les deux vues côte à côte dans deux cadres de même largeur. Il compare les médianes de la première et de la dernière tranche de 40 appuis espacés de 250 ms. C’est une mesure de stabilité interne sous charge partagée. Les deux cadres ne servent pas à classer les coûts de rendu.

## Résultats de la revue locale

**Retenir A pour l’ouverture et B pour comparer les reliefs.** Le SVG restitue les mêmes états sans dépendance au contexte WebGL. La 3D tient les budgets sur cette machine. Sa projection frontale révèle surtout le biseau et l’éclairage. Les écarts de temps sont trop petits pour conclure à une différence de réactivité perceptible. Les deux fichiers embarquent les deux rendus et pèsent chacun environ 960 Kio.

**Délai ajouté retenu de 0 ms.** Les quatre passes correspondantes rendent les 1 000 contacts attendus. La première image montre directement le contact puis le rebond. Pour distinguer la montée avant impact, essayer `?delay=24` dans l’adresse du fichier. Le mouvement reste schématique et dépend de la cadence de l’écran.

[Douze passes détaillées](preuves/mesures.json) sur Apple M5, ANGLE Metal, Chrome 154.0.8037.99. Chaque cellule temporelle donne le pire p95 des trois passes, en millisecondes. La colonne « hors contact » compte les frappes dont la première pose après l’échéance n’affichait plus le contact, sur 750 par ligne.

| Format et coupe | Réception → dessin | Écart d’impact | Intervalle actif | Poses | Dessin CPU | Hors contact |
| --------------- | -----------------: | -------------: | ---------------: | ----: | ---------: | -----------: |
| 1440 × 900 · A  |               16,4 |           16,4 |             17,5 |   0,1 |        0,2 |            0 |
| 1440 × 900 · B  |               16,4 |           16,4 |             17,4 |   0,1 |        0,3 |            0 |
| 390 × 844 · A   |               16,1 |           16,1 |             17,5 |   0,1 |        0,2 |            2 |
| 390 × 844 · B   |               16,9 |           16,4 |             17,5 |   0,1 |        0,3 |            0 |

Les 3 000 attaques ont toutes une échéance traitée. L’écart événement synthétique → gestionnaire atteint 0,1 ms au p95. Les deux contacts manqués en SVG mobile surviennent dans la passe à 12 ms. D’autres contrôles locaux étaient en cours pendant une partie de la campagne. On ne peut pas attribuer ces deux retards au seul moteur SVG. La série principale conserve ces observations. La reprise isolée sur la construction finale est consignée à part.

La campagne principale a précédé la finition des groupes de boutons accessibles et le maintien temporaire du feutre pour les appuis plus courts que le contact. Les appuis mesurés durent 68 ms et les fenêtres testées restent de 21 et 8 blanches. Les contrôles fonctionnels, la reprise isolée et la dérive portent sur la version finale.

[Reprise isolée A, 390 × 844, 12 ms](preuves/reprise.json) avec 250 contacts visibles sur 250, 16,1 ms de réponse p95, 15,0 ms d’écart d’impact et 17,0 ms entre images actives au p95.

### Contrôles et limites

- **N3 ciblé sur le prototype autonome.** Huit tests Vitest couvrent la topologie, l’accord de dix propriétaires, le doublon, l’appui de 5 ms, la réattaque sous forte, les aigus sans feutres, la limite de 32 voix, la coupure et les trois délais. TypeScript strict, lint et formatage Biome contrôlés sur le périmètre de l’étude.
- **Rendu.** B utilise un appel de dessin et 49 200 triangles, sous les plafonds de 16 appels et 60 000 triangles. Les 820 rectangles SVG correspondent aux 88 groupes de sept pièces et 68 ensembles de trois pièces d’étouffoir. Les géométries partagées sont disposées de face pour éviter les écarts de perspective entre les coupes.
- **À vérifier sur matériel.** Tenue de plusieurs touches d’un clavier AZERTY et QWERTY réel, glissés et annulation sur écran tactile, annonces VoiceOver ou NVDA, rendu sur téléphone et GPU plus modeste. Les profils de navigateur ne reproduisent pas ces conditions. Pas de mesure acoustique ni de test MIDI dans cette étude. La suite de livraison V1/V2 reste hors de ce prototype isolé.
- **Stabilité à 0 ms.** Les [480 événements sur 60 secondes](preuves/derive.csv) donnent 0,1 ms de variation médiane en A et 0,0 ms en B à la précision du navigateur. Les deux vues affichent les 240 contacts attendus chacune.
- **Parcours navigateur.** Activation et navigation sur les 88 touches à 1440, 390 et 320 px. Contrôles de glissé, annulation de trois contacts simultanés, activation assistée, mouvement réduit, perte de focus, accord maintenu pendant la bascule, coupure complète, repli sans WebGL et clavier visible en paysage 844 × 390. La fenêtre initiale à 320 px a été corrigée pour inclure Do4. Après dix ouvertures de B, une géométrie et une texture par scène. Après cinq cycles supplémentaires et collecte forcée, 226 écouteurs avant et après. Aucune image supplémentaire observée pendant la vérification au repos.
- **Temps.** Environ 10 minutes de contrôles, dont 7 min 10 s pour la série principale, 36 s pour la reprise et 60 s pour la dérive. La rédaction et des essais fonctionnels ont partiellement chevauché la campagne. Environ 14 minutes au total pour cette itération locale.
