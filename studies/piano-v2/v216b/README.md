# Inside the Piano V2.16-B — Répertoire hybride

Étude du 29 décembre 2026, arrêtée pour revue. **Jouer** conserve les entrées **Jeu libre** et **Répertoire**. Le programme ouvre une seule œuvre et propose deux modes complémentaires. Tout le prototype est silencieux.

[Comparateur hors ligne](comparatif.html) · [Planche ordinateur](review/ordinateur.jpg) · [Téléphone](review/mobile.jpg) · [Paysage](review/paysage.jpg)

## Accès local

Depuis la racine du dépôt, avec les dépendances existantes et le témoin local V2.14.2, lancer

```sh
node studies/piano-v2/v216b/preview.mjs
```

Le [comparateur local](http://127.0.0.1:5762/comparatif.html) permet d’agrandir les captures et d’essayer chaque version. Les liens **Essayer** ouvrent le vrai piano 3D à la taille de la fenêtre courante. **Ctrl+C** ferme le serveur. Hors ligne, ouvrir directement `comparatif.html` dans ce dossier en laissant `../v216a/review/` à sa place. Les trois planches JPEG se consultent seules.

| Étape | Hybride | Témoin |
| --- | --- | --- |
| Programme | [Entrée du répertoire](http://127.0.0.1:5762/) et [fiche de Chopin](http://127.0.0.1:5762/?rep-detail=fiche) | [A · Le programme](http://127.0.0.1:5762/temoin/?variant=programme&revue=0) |
| Contemplation | [Scène](http://127.0.0.1:5762/?rep-vue=contemplation) et [commandes masquées](http://127.0.0.1:5762/?rep-vue=contemplation&rep-detail=immersion) | [B · La scène](http://127.0.0.1:5762/temoin/?variant=scene&revue=0) |
| Analyse | [Mesure 16, boucle 16–18 à 0,75×](http://127.0.0.1:5762/?rep-vue=analyse&rep-mesure=16&rep-debut=16&rep-fin=18&rep-boucle=1&rep-vitesse=0.75&rep-geste=frappe) | [C · La table de lecture](http://127.0.0.1:5762/temoin/?variant=table&vue=analyse&mesure=16&debut=16&fin=18&boucle=1&vitesse=0.75&geste=frappe&revue=0) |

[Ouvrir directement le jeu libre](http://127.0.0.1:5762/?rep-jeu=libre)

## Ce que la revue permet de décider

**Je recommande de conserver ce parcours à deux modes.** La page d’entrée garde la présentation et la fiche de A. Les deux choix remplacent la règle de progression avant l’entrée dans une vue. Sur ordinateur, le piano dispose ainsi de 634 px de hauteur de rendu sur le programme, contre 582 px dans A. En Contemplation, le fond sombre et les commandes de B laissent l’instrument au premier plan. En Analyse, la table de C permet d’atteindre une mesure précise et d’examiner le mécanisme.

Deux points méritent une observation humaine avant intégration. Sur téléphone, le retour au programme se trouve dans le sélecteur de mode et sur **Répertoire**. Vérifier si le premier geste est évident. Sur petit écran, vérifier aussi si l’index horizontal des mesures est assez facile à parcourir au doigt.

### Parcours de vérification

1. Ouvrir la fiche avec le livre. Fermer puis choisir **Contemplation**. En **Piano entier**, glisser pour tourner, pincer pour zoomer ou donner le focus au piano et utiliser les flèches, +, − et Début. L’œil masque le bandeau et les commandes. Échap ou l’œil les rétablit. Le plein écran reste indépendant.
2. Choisir **Analyse**. Les trois poses du do central montrent la touche, le marteau et l’étouffoir. Le viseur masque ou rétablit leurs repères. La grille comporte la levée et 25 mesures. Sur téléphone, faire glisser la bande des mesures. Au clavier, une tabulation rejoint l’index. Les flèches déplacent le focus. Début et Fin rejoignent les extrémités. Entrée ou Espace valide la sélection.
3. Ouvrir **Passage**, ou le pictogramme de répétition sur mobile. Choisir les mesures 16 et 18 incluses, activer la répétition et choisir 0,75×. Lancer le repère puis basculer entre les deux modes. La mesure, sa progression partielle, la vitesse, les bornes, le tour et l’état marche ou pause suivent le changement. Les caméras d’entrée privilégient le piano entier en Contemplation et la mécanique en Analyse.
4. Retourner au **Programme**. Le repère se met en pause et un rappel décrit le passage. Revenir dans un mode puis ouvrir **Jeu libre**. Le clavier de 88 touches reste manipulable. Un accord maintenu et la pédale sont relâchés au retour dans **Répertoire**. Le repère de l’étude reste en pause.
5. Pour changer de zone, sélectionner une mesure extérieure à l’intervalle. Ce geste rétablit le parcours entier et coupe la boucle. Un lien partagé conserve les réglages et la mesure. À la réouverture, il repart en pause au premier tour.

## Ce qui est simulé

Le titre et les crédits reprennent la [fiche utilisée dans V2.16-A](../v216a/README.md). Le repère est une simulation visuelle à durées fictives. Chaque position, levée incluse, dure 1,4 seconde à 1×. Les trois vitesses proposées sont 0,5×, 0,75× et 1×. La pose du do central se règle manuellement, indépendamment de la mesure. Le prototype ne déduit aucune note ni nuance de l’œuvre.

Frédéric Chopin, *Vingt-quatre préludes pour le piano*, op. 28 nº 4, Prélude en mi mineur, Largo. Leipzig, Breitkopf & Härtel, [1839], cotage 6088, p. 7, exemplaire 1, M25.C54P8 c.1, LCCN 92770994. University of Chicago Library, Hanna Holborn Gray Special Collections Research Center, document 112, vue CHOP112.7.

Aucune lecture musicale, aucun fichier de partition, MIDI, enregistrement ou échantillon chargé. Le moteur parallèle et la banque privée restent à l’écart. Les imports et synchronisations Timeline restent suspendus.

## Montage local

- Le [serveur de revue](preview.mjs) reprend le montage silencieux de V2.16-A. Les deux versions sont assemblées en mémoire. Les ressources du studio et du modèle D proviennent de `69ceb1e`. Le bandeau V2.14.2 utilise les ressources filtrées et vérifiées du témoin `build/piano-v2142`, manifeste `5ba00ad60f5d7b9a`.
- Le serveur lit les composants, styles, repères et captures des témoins à la révision `af41dcb`. La page hybride utilise les trois compositions du témoin avec sa propre [navigation](programme.mjs) et sa [session](session.mjs). Le même canevas WebGL reste en place pendant les changements de mode et d’activité.
- Les réglages de l’hybride sont préfixés par `rep-`. Cette séparation évite que la mesure, la vitesse et le détail choisis dans Jouer ouvrent une leçon à la place de la galerie de Comprendre. Les adresses des témoins restent inchangées.
- Le serveur est limité à `127.0.0.1` et à une liste fermée de ressources. Les modifications restent dans `studies/piano-v2/v216b/`. Le montage dépend des sources locales et des révisions citées. Il reste à l’état d’étude.

## Vérifications ciblées

```sh
node --test studies/piano-v2/v216b/check-session.mjs studies/piano-v2/v216a/check-cursor.mjs
node studies/piano-v2/v216b/check.mjs
node studies/piano-v2/v216b/review.mjs
node studies/piano-v2/v216b/check-comparison.mjs
```

Les scripts de navigateur utilisent Chrome sans interface, des profils isolés et des ports de test temporaires. `review.mjs` régénère uniquement les 15 captures WebP et 3 planches JPEG de `review/`, environ 1,44 Mo. Les neuf images de comparaison des témoins sont réutilisées.

| Dernière passe N2 | Résultat | Durée |
| --- | --- | ---: |
| État de navigation et repère | 12 tests réussis, dont 7 propres à l’hybride et 5 du repère témoin | 0,47 s |
| Interactions | 21 dispositions validées, aucun débordement constaté. Trois contacts simultanés, maintien et pédale, reprise de boucle en mouvement, clavier et plein écran vérifiés. | 29,57 s |
| Captures | 15 captures identiques entre les deux dernières générations. Les vues de la fiche et du piano sans commandes complètent les trois étapes sur chaque format. | 16,17 s |
| Comparateur | Hors ligne et sur serveur, 24 images et 3 planches lues. Huit liens vers les témoins et les vues de l’hybride vérifiés, ainsi que l’accès direct au jeu libre. | 17,87 s |

Total de cette passe **64,08 s**, hors développement et essais intermédiaires. Le contrôle Biome des neuf fichiers JavaScript et CSS est passé. Les 35 fichiers locaux de V2.16-A ont été comparés à leur version sauvegardée sans écart.

Chrome 154 sur ordinateur et en simulation tactile. Les trois étapes sont contrôlées à 1 366 × 880, 390 × 844, 844 × 390, 320 × 650, 568 × 320, 768 × 1 024 et 1 024 × 600. Les simulations tactiles activent la préférence de mouvement réduit. Le contrôle du réseau et des contextes audio n’a relevé aucun appel audio ou externe pendant le parcours. La sortie vers Comprendre et le retour à la mesure 17 ont été vérifiés après rechargement.

Les essais sur appareil physique, Safari, VoiceOver et TalkBack restent à faire. Aucune mesure de synchronisation musicale ou recette de diffusion dans cette étude. Arrêt avant intégration.
