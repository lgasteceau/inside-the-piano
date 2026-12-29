# Inside the Piano V2.16-A — Trois pistes pour le répertoire

Étude locale du 29 décembre 2026 pour l’onglet **Jouer** de la V2.14.2. Les trois propositions contiennent **Jeu libre** et **Répertoire**. Elles présentent la même œuvre, le même piano à queue 3D et les mêmes commandes. Toutes sont silencieuses.

[Comparatif interactif hors ligne](comparatif.html) · [Ordinateur](review/ordinateur.jpg) · [Téléphone](review/mobile.jpg) · [Paysage](review/paysage.jpg)

## Décision proposée

Retenir **la scène en Contemplation** et **la table de lecture en Analyse**. Garder du **programme** le titre, la présentation de l’œuvre et l’accès à sa fiche. Le sélecteur A/B/C est un outil de revue. Les deux modes suffiraient dans Jouer.

| Piste | Ce qu’on peut juger | Compromis |
| --- | --- | --- |
| [A · Le programme](http://127.0.0.1:5761/?variant=programme) | Le titre introduit l’œuvre à gauche du piano. Le geste isolé rejoint cette colonne en Analyse. La règle des mesures suit toute la largeur. | La présentation occupe de la place sur ordinateur pendant l’observation. Sur téléphone, elle devient un en-tête court. |
| [B · La scène](http://127.0.0.1:5761/?variant=scene) | Le cadre sombre met le piano au premier plan. Le titre et la règle se superposent à ses marges. Un geste masque tout sauf le bouton de retour. | Les commandes occupent une partie du rendu. En paysage, les indications mécaniques se décalent sur le côté pour dégager le marteau. |
| [C · La table de lecture](http://127.0.0.1:5761/?variant=table&vue=analyse&mesure=16&debut=16&fin=18&boucle=1&vitesse=0.75&geste=frappe) | La levée et les 25 mesures sont directement sélectionnables. L’index signale le passage actif et, sur ordinateur, quelques indications de l’édition. | L’index réduit la largeur du piano sur ordinateur. Sur téléphone, il se parcourt horizontalement. La mesure active revient dans le champ. |

Le choix est fondé sur les vues et les manipulations testées. Une observation avec des pianistes reste à faire. Pour la revue, vérifier en priorité si l’on retrouve la mesure 16 sur téléphone et si l’on repère l’étouffoir sans ouvrir la fiche.

## Ouvrir les prototypes

Depuis la racine du dépôt, avec les dépendances existantes et le témoin local V2.14.2 disponible, lancer

```sh
node studies/piano-v2/v216a/preview.mjs
```

Ouvrir [le comparatif local](http://127.0.0.1:5761/comparatif.html), une piste ci-dessus ou [Jeu libre](http://127.0.0.1:5761/?jeu=libre). **Ctrl+C** ferme le serveur. Hors ligne, ouvrir directement `comparatif.html` pour changer de format et de mode ou agrandir les captures. Les liens **Essayer** nécessitent le serveur local et reproduisent les réglages de la capture. L’affichage s’ajuste à l’écran courant.

1. **Comparer.** Les flèches du sélecteur de revue changent de piste. Son titre ouvre la liste. La vue, le passage, la vitesse, la répétition et la pose sont conservés. Les flèches du clavier restent disponibles pour le piano et les contrôles qui ont le focus. Ajouter `&revue=0` aux liens d’essai pour retirer ce sélecteur.
2. **Contempler.** L’œil masque les commandes et le bandeau. L’œil ou Échap les restaure. Le plein écran est indépendant. Dans **Piano entier**, glisser ou utiliser les flèches sur le piano, pincer ou utiliser + et − pour zoomer, et appuyer sur Début pour recadrer. Les vues **Au clavier** et **Mécanique** sont aussi disponibles.
3. **Analyser.** Passer à **Analyse**, puis choisir **Repos**, **Frappe** ou **Tenue**. Les trois poses manuelles du do central montrent le rapport entre touche, marteau et étouffoir. Le viseur masque ou rétablit les repères. Le livre ouvre la fiche et les crédits.
4. **Parcourir.** Utiliser les flèches de mesure, la règle de A/B ou l’index de C. Ouvrir **Passage** ou le pictogramme de répétition sur mobile. Choisir le début et la fin inclus, puis cocher la répétition si souhaité. Une mesure seule est possible. Sélectionner une mesure extérieure rétablit le parcours entier et coupe la boucle.
5. **Revenir au jeu libre.** Les 88 touches du studio restent manipulables sans son. Le départ du répertoire suspend le parcours. Le retour depuis Jeu libre libère les touches et la pédale. Un lien rouvert reprend le repère à l’arrêt, au premier tour.

## Ce que simule le parcours

Le triangle déplace un **repère visuel** à intervalles réguliers. Il faut une action explicite pour démarrer. Les vitesses 0,5×, 0,75× et 1× règlent ce défilement. À 1×, chaque repère dure 1,4 seconde, y compris la levée. Ce choix facilite la comparaison des interfaces et ne représente aucune durée musicale.

Le do central est une illustration mécanique indépendante. Il ne correspond pas nécessairement à la mesure sélectionnée. L’index C reprend quelques termes de la première lecture, dont *Stretto* à 16, *forte* à 17 et *diminuendo* à 18. Aucun geste automatique du piano, fichier de notes, son, MIDI ou moteur de lecture n’est utilisé. Les imports et synchronisations Timeline restent suspendus.

## Comparaison à conditions égales

Les captures ont été produites sans sélecteur de revue, avec mouvement réduit. En Contemplation, le piano est entier et le repère sur la levée. En Analyse, la mécanique est découverte, le do central en position de frappe, les repères visibles, la boucle 16–18 réglée sur 0,75× et le parcours en pause à 16.

| Écran simulé | Contemplation A / B / C | Analyse A / B / C |
| --- | ---: | ---: |
| 1 366 × 880 | 582 / 632 / 583 px | 570 / 680 / 476 px |
| 390 × 844 | 472 / 479 / 459 px | 366 / 359 / 356 px |
| 844 × 390 | 247 / 247 / 293 px | 247 / 245 / 293 px |

Les valeurs indiquent la hauteur CSS du canevas 3D, superpositions comprises. Elles ne mesurent ni la surface dégagée ni la lisibilité. Sur téléphone en portrait, les trois hauteurs diffèrent de 20 px au plus en Contemplation. En paysage, C donne plus de hauteur au prix d’une vue plus étroite. Le [comparatif](comparatif.html) permet d’observer ces compromis à taille réelle.

## Sources et isolement

- **V2.14.2** · `69ceb1e`. `preview.mjs` lit le studio silencieux, le modèle D, les caméras, le registre et les styles de Jouer via `git show`. Il raccorde le prototype en mémoire avec Vite. Le bandeau et les onglets proviennent du témoin `build/piano-v2142`, manifeste `5ba00ad60f5d7b9a`. Les empreintes des fichiers retenus sont vérifiées. Le serveur écoute uniquement sur `127.0.0.1` et sert une liste fermée de ressources. La banque privée reste hors de ce périmètre.
- **[Fiche V2.15.3-A](../../../docs/piano-v2/v2153a/README.md)** · `1395603`. Frédéric Chopin, *Vingt-quatre préludes pour le piano*, op. 28 nº 4, Prélude en mi mineur, Largo. Leipzig, Breitkopf & Härtel, [1839], cotage 6088, p. 7, exemplaire 1, M25.C54P8 c.1, LCCN 92770994. University of Chicago Library, Hanna Holborn Gray Special Collections Research Center, document 112, vue CHOP112.7. Les informations bibliographiques et repères textuels sont repris de la fiche et des [conventions de lecture](../../../docs/piano-v2/v2153a/interpretation.md). La première lecture reste en revue.
- **[Contrat V2.15.3-B](../v2153b/CONTRAT.md)** · `337d7d5`. Consulté en lecture seule. La levée et les bornes musicales restent à traiter avec le lecteur dans une étape ultérieure. Aucun raccord réalisé.

Le montage dépend de signatures précises du studio témoin. Il s’arrête si elles changent. Pour une intégration éventuelle, remplacer ces substitutions de source par une interface explicite entre le piano, l’état de navigation et le lecteur, après validation des choix graphiques.

## Vérifications locales

```sh
node --test studies/piano-v2/v216a/check-cursor.mjs
node studies/piano-v2/v216a/check.mjs
node studies/piano-v2/v216a/review.mjs
```

Le dernier script régénère les 18 captures WebP et les trois planches JPEG dans `review/`, environ 1,8 Mo. Les contrôles utilisent Chrome sans interface et des profils isolés. Les serveurs d’essai se ferment en fin de commande.

| Niveau N2 · dernière passe | Résultat | Durée |
| --- | --- | ---: |
| Repère visuel | 5 tests réussis, avec vitesse, pause, bornes, tours manqués, liens et mesure seule | 0,27 s |
| Interactions et comparaison | Chrome 154, 32 états contrôlés, dont 3 pistes × 2 modes × 5 formats et 2 ouvertures. Aucun débordement constaté. Le comparatif local et hors ligne ouvre ses 18 images. | 30,20 s |
| Captures | 3 formats, 2 modes, 3 pistes. Les 18 fichiers WebP sont identiques avant et après réorganisation des styles. | 20,70 s |
| Complément galerie | Survol des commandes, vérification du contraste et largeur de 320 à 844 px | 2,37 s |

Les essais couvrent clavier, pointeur, toucher simulé, trois caméras, mouvement réduit, masquage, plein écran, fiche, passage invalide, répétition, sortie et retour via Jeu libre et Comprendre. Les vues à 320 × 650 et 568 × 320 complètent les trois formats illustrés. Aucun contexte audio ni requête audio ou externe détecté dans ces parcours. Les chemins d’échantillons, de CSV, du manifeste et du serveur sont refusés.

Les **54 s** ci-dessus correspondent aux vérifications finales, hors conception et essais intermédiaires. Le budget N2 reste indicatif. Aucun essai sur appareil physique, Safari, VoiceOver ou TalkBack, ni recette de diffusion. Étude arrêtée pour revue avant intégration.
