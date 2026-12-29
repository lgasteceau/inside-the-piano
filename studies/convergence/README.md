# Jouer · V2.12 locale

[Ouvrir le prototype privé](../../build/convergence/jouer.html) · [Clavier](../../build/convergence/studio.jpg) · [Accord en mécanique](../../build/convergence/accord.jpg) · [Reprise et conservation](REPRISE.md) · [Mesures brutes](../../build/convergence/mesures.json)

Le fichier HTML autonome contient les huit fichiers privés. Le garder hors Git et hors diffusion. Ouvrir dans Chrome, commencer à faible volume. Le chargement de la page ne crée aucun contexte audio. Les deux formats sont inclus, seul le lot choisi est décodé à la demande. Attendre « Quatre notes sonores » avant de jouer.

1. Choisir FLAC puis enfoncer La0, Do3, Do4 ou La5 sur le piano ou avec les quatre boutons. Les traits cuivrés dans la miniature repèrent les hauteurs disponibles.
2. Cocher Maintien, former un accord, activer Forte et parcourir les trois vues. Décocher Maintien. Les touches remontent et les prises continuent. Relâcher Forte pour les amortir en 90 ms. Tout arrêter coupe aussi la pédale.
3. Rejouer chaque note en AAC au même volume, puis inverser l’ordre. Le changement de format arrête le jeu. Comparer le grave de La0, le départ de La5 et les fins de notes en tenant la touche. Garder le jugement de timbre pour la revue humaine.

[Salamander Grand Piano V3](https://github.com/sfzinstruments/SalamanderGrandPiano/tree/3382bf9496bba2486f5ab0de55a264d1dfc38404), Yamaha C5, Alexander Holm, édition FLAC de kinwie, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Couche v8 et copies locales AAC-LC à 48 kHz, 112 kbit/s de V2.10.1. Vitesse 1 et gain fixe 0,18. [Notice conservée](../../build/convergence/sources/2101/build/acoustique-v2101/prives/NOTICE.md). La forte prolonge chaque prise jusqu’à sa fin naturelle, indépendamment du compteur de voix fictif de six secondes du studio. Le modèle de concert représente le geste avec ses propres dimensions.

## Synchronisation à chaud · 27 décembre 2026

Chrome sans fenêtre, profil temporaire, 1 280 × 840, WebGL Metal. Cinq pressions par hauteur et par condition à la souris sur les touches du modèle dans Au clavier. Une frappe de chauffe exclue par lot. Les 80 frappes ont identifié la bonne hauteur et fourni les deux dates. À 30 images/s simulées, une image sur deux est demandée. Médianes des intervalles observés de 16,6 et 33,3 ms.

| Images/s | Format | Geste → son p95 | Geste → pose p95 | Écart absolu médian | Écart absolu p95 | Maximum |
|---|---|---:|---:|---:|---:|---:|
| 60 | FLAC | 38,60 | 45,10 | 2,82 | 8,84 | 9,07 |
| 60 | AAC | 37,56 | 37,90 | 4,35 | 6,58 | 6,81 |
| 30 | FLAC | 37,93 | 51,50 | 13,50 | 17,19 | 17,70 |
| 30 | AAC | 37,76 | 51,50 | 14,95 | 17,59 | 17,73 |

Toutes les durées sont en ms. L’écart est calculé par frappe avant classement. Les résultats décrivent cette passe courte. À 30 images/s, la pose arrive en médiane 13,5 à 14,4 ms après le son estimé. Une première passe exploratoire atteignait 20,66 ms au p95 en AAC à 30 images/s. La cadence est le point à surveiller. Ce banc ne départage pas les codecs à l’oreille.

- Le geste commence à l’entrée dans le gestionnaire commun de jeu, après détection 3D. Le son part dès que possible. Pour viser la trame la plus proche, le marteau utilise la sortie estimée, plus 4 ms d’attaque forfaitaire, moins une demi-trame estimée. Si l’horodatage manque, le calcul suppose 32 ms de sortie. Le déplacement reste borné entre 1 et 60 ms.
- Une sonde AudioWorklet par voix relève à 48 kHz le premier échantillon de valeur absolue au moins égale à 0,001 sur un canal avant le bus muet. getOutputTimestamp convertit ce temps audio vers l’horloge de performance. La sonde ajoute un coût propre au banc. Le seuil ne représente pas une perception auditive.
- L’image est datée à la fin de la soumission CPU de la première pose avec marteau au contact. La mécanique peut être masquée par le meuble. Ni composition de l’écran, ni délai du périphérique d’entrée, ni sortie physique mesurés. Les autres vues ont été testées en interaction. Pas de chronométrage sous rotation, sur téléphone ou autre moteur.

## Refaire le contrôle N2

Depuis la racine avec les deux dossiers locaux présents, lancer les commandes suivantes. Le bundler adapte en mémoire quatre points de raccord du studio. La copie du test du témoin porte le suffixe .snapshot pour rester hors de la découverte Vitest. Le banc ouvre uniquement une boucle locale éphémère pour la sonde, puis la ferme. Les captures et mesures de travail sont régénérées sous build/convergence.

```sh
python3 studies/convergence/conserver.py
node studies/convergence/build.mjs
node studies/convergence/check.mjs
node_modules/.bin/tsc -p studies/convergence/tsconfig.json
node_modules/.bin/biome lint studies/convergence
node_modules/.bin/vitest run studies/jouer/piano.test.ts studies/jouer-d/model.test.ts studies/jouer-studio/contact.test.ts
```

Passe finale de 28 s environ, dont 26,7 s de construction et banc. Décodage des deux lots depuis le fichier local, accord sans redéclenchement, pédale, trois vues, Échap, coupure au changement de format et silence des 84 autres hauteurs vérifiés. TypeScript et Biome passent, 12 tests unitaires réussis. Écoute humaine et validation physique ouvertes.

## Décision de revue V2.12

Version validée. AAC retenu pour les essais Web, FLAC conservé comme référence. La latence physique et l’équivalence perceptive restent à évaluer. Prochaine étape V2.13, couverture des 88 touches, chargement progressif, cache plafonné et polyphonie. Imports Timeline suspendus.

Le dépôt conserve les sources du studio et de l’atelier acoustique. La reconstruction locale nécessite aussi les prises privées et la copie de travail décrite dans REPRISE.md. Le HTML autonome contenant les sons reste hors Git.
