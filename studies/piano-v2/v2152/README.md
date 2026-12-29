# V2.15.2 · Lecteur mécanique de Jouer

Prototype local pour revue. Depuis la racine, lancer `node studies/piano-v2/v2152/preview.mjs`, puis ouvrir [Jouer](http://127.0.0.1:5752/). Arrêter le serveur avec Ctrl+C. Le serveur ne répond que sur la boucle locale et uniquement à la racine. Vite assemble en mémoire les sources TS, CSS et HTML du studio lues par `git show` dans `07ebc67`, avec les dépendances et polices disponibles localement. Les raccords propres au prototype se font dans [preview.mjs](preview.mjs). Aucun moteur sonore, fichier de notes, catalogue ou service distant.

## Revue en deux minutes

- Dans **Répertoire**, rester sur **Mécanique**, sélectionner **Accords et forte**, puis **Lire**. Le curseur fige la pose. À 0,45 s quatre marteaux arrivent ensemble. À 1,30 s les touches sont libres et les 68 étouffoirs restent levés.
- Dans **Passage**, choisir 2 à 2 puis **Répéter**. À 2,00 s deux touches restent enfoncées depuis la première section, deux autres arrivent au contact. La forte remonte à 2,35 s. La frontière de 4,00 s est exclue. Essayer les trois vitesses puis **Pause** et changer de vue. **Scénario entier** revient au début en pause.
- **Répétitions** fait varier l’intervalle entre frappes de 280 à 140 ms. Pour **88 touches** et **Limites des étouffoirs**, choisir **Piano entier** pour voir les extrêmes. La caméra ne suit pas les notes. Les noms restent disponibles sous la scène.
- **Tout arrêter** libère touches et forte, efface le passage et rend le jeu libre. Le changement de mode garde la vue. L’accès direct aux deux modes reste visible dans Jouer. Le démarrage sur Répertoire est propre à la revue.

[Accord sur ordinateur](1366.jpg) · [Entrée de boucle en portrait](390.jpg) · [Paysage en mouvement réduit](844.jpg)

## Décisions et preuves

Selon le cadrage de `677c209`, [transport.mjs](transport.mjs) ancre la position sur `performance.now()`. La vitesse change la pente à position constante. Le modulo de la durée du passage détermine chaque tour. Les sections synthétiques de deux secondes remplacent les mesures pour cet essai. [reader.mjs](reader.mjs) reprojette les tenues, dates de contact et la forte avant de demander les 88 poses de Piano à la même date. Aucun appel à down pendant cette projection. Les entrées manuelles sont bloquées à la source pendant la lecture et la pause.

La montée dure 60 ms de référence, choix visuel du prototype. La touche et l’étouffoir basculent dès son début. Contact de 28 ms, retour de 92 ms raccourci si nécessaire pour la prochaine montée. Les doublons simultanés sur une touche fusionnent jusqu’au dernier relâchement. Les répétitions impossibles sont refusées. Seule la forte binaire est commandée. Les pédales douce et centrale restent au repos. Deux groupes à 4,000 et 4,008 s restent distincts dans le modèle, même si une seule image peut les montrer ensemble.

### N2 · 29 décembre 2026

Depuis la racine, serveur lancé pour le second contrôle.

```sh
node_modules/.bin/vitest run --no-cache studies/piano-v2/v2152/transport.test.mjs studies/jouer-d/model.test.ts studies/jouer-studio/contact.test.ts
node studies/piano-v2/v2152/smoke.mjs
```

- 15 tests réussis en 1,63 s. Les modules mécaniques du répertoire de travail utilisés par Vitest ont été comparés à la référence. Vérification des 88 contacts, de la séparation 68/20, du maillage de la pédale droite, des accords, des répétitions et de la reconstruction à chaque section. À chacune des trois vitesses, 20 contacts distincts sur la note témoin en 20 tours simulés, sans émission de voix. Les tests de rattrapage de contact concernent le jeu libre.
- Chrome 154.0.8037.99 sans fenêtre, contextes isolés, 12,23 s. Parcours réussi à 1 366 × 880, 390 × 844 et 844 × 390, mouvement réduit en paysage. Contrôles de pause, reprise, perte de focus simulée, passage, arrêt, clavier physique simulé, forte, fin et trois caméras, commande plein écran incluse. Aucune requête autre que la page et aucune erreur console. Le script actualise les trois captures.
- Temps cumulé des contrôles locaux d’environ 45 s, premières passes comprises. La première assertion de plein écran attendait un corps visible alors que le navigateur extrait le laboratoire du flux. La vérification corrigée porte sur la classe de mode et la sortie effective du mode.

## Intégration à étudier après revue

Remplacer les raccords textuels par une interface explicite du studio pour la source des poses, le verrouillage des entrées, la commande d’arrêt et la destruction de session. Rapprocher les commandes du bandeau V2.14.2 après sa validation. Conserver le chemin manuel distinct. Pour des données plus longues, indexer les événements par section et conserver des instantanés au lieu de reparcourir le début à chaque image.

La projection absolue saute les contacts entièrement écoulés entre deux images. Aucun chiffre de synchronisation physique ne se déduit des tests logiques. Restent à évaluer la cadence sur appareils réels, la visibilité des attaques hors cadre sur mobile, les lecteurs d’écran, la traduction et les interruptions WebGL réelles. Toute évolution sonore, toute source musicale et toute intégration au produit sont hors de cet essai.
