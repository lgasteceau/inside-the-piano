# V2.13 · 88 touches sonores

[Ouvrir dans Chrome](../../build/clavier88/jouer.html) · [Aperçu](../../build/clavier88/studio.jpg) · [Accord en mécanique](../../build/clavier88/accord.jpg) · [Carte des 88 touches](zones.md) · [Manifeste](prises.json) · [Témoin V2.12](../convergence/README.md)

**Revue locale du 27 décembre 2026.** Garder jouer.html et le sous-dossier notes ensemble, dans build/clavier88 hors Git. Aucun serveur requis pour jouer. La page démarre sans son. À faible volume, choisir AAC, attendre la préparation puis utiliser les touches 3D ou le clavier tactile. Les quatre boutons sont des repères. La miniature indique les 30 prises par un trait cuivré. La barre d’écoute indique la source et le décalage après chaque frappe.

Pour comparer, activer Maintien, former un accord, enclencher Forte et passer en Mécanique puis Piano entier. Retirer Maintien, puis Forte. Tout arrêter coupe aussi les attaques en attente. Changer de format arrête le jeu et vide le cache. Comparer à gain identique avec FLAC, en particulier le grave et le passage La♯7, Si7, Do8. L’écoute humaine reste à faire.

## Sources et accord

[Salamander Grand Piano V3](https://github.com/sfzinstruments/SalamanderGrandPiano/tree/3382bf9496bba2486f5ab0de55a264d1dfc38404), Yamaha C5, Alexander Holm, édition de kinwie chez sfzinstruments, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Les quatre paires V2.12 sont inchangées. Seuls les 26 FLAC isolés manquants de la couche v8 ont été récupérés. Objets Git vérifiés, empreintes SHA-256 et conversion Apple afconvert AAC-LC stéréo 112 kbit/s à 48 kHz consignées. La géométrie du modèle de concert reste celle du studio. Le son provient du C5.

La [carte originale](https://github.com/sfzinstruments/SalamanderGrandPiano/blob/3382bf9496bba2486f5ab0de55a264d1dfc38404/Data/region.txt) distribue les 30 racines par tierces mineures. Chaque touche se trouve au plus à un demi-ton du nom de la prise. La vitesse modifie aussi la décroissance et le timbre. Aucun fondu entre zones, aucune nouvelle nuance, résonance ou prise de pédale. La forte laisse courir les prises et le relâchement amortit en 90 ms les notes équipées.

**Décision locale sur l’aigu.** Le pic du Do8 v8 brut est près de 4 435 Hz, à +100 cents du tempérament égal avec La4 à 440 Hz. Le La7 est à +38 cents. La lecture corrige la dernière zone de −62 cents, indépendamment des modes SFZ. Sur le Si7, la transposition totale atteint donc −162 cents. Sur le Do8 elle vaut −62 cents. Après rendu hors ligne avec les vitesses relevées, les pics de La♯7, Si7 et Do8 sont à +38 cents dans les deux formats, soit environ 3 812, 4 039 et 4 279 Hz. Les autres zones conservent l’accord enregistré. La0 et Do1 sont proches de −25 cents. Cette convention privilégie la continuité locale. Elle reste à écouter.

## Coût et comportement

| Mesure locale | AAC | FLAC |
|---|---:|---:|
| 30 prises avant emballage | 6 142 193 octets | 46 453 374 octets |
| Quatre repères à l’activation | 980 156 octets | 7 311 153 octets |
| Activation observée, une passe | 77 ms | 76 ms |
| Geste → sortie à froid, médiane / p95 | 44,37 / 52,72 ms | 52,76 / 61,90 ms |
| Geste → sortie à chaud, médiane / p95 | 34,93 / 39,56 ms | 35,27 / 40,68 ms |
| Attente du tampon à froid, p95 | 18,40 ms | 25,90 ms |

La réduction AAC atteint 86,8 % sur les données audio. Les paquets locaux en base64 ajoutent environ un tiers pour permettre une ouverture directe depuis le disque. Environ 69 Mio au total avec les deux formats, la page et les résultats. Le HTML seul pèse 1,16 Mo. Le chargement sur réseau réel reste à mesurer.

- Deux décodages concurrents au plus, demandes identiques regroupées. Le cache PCM priorise les prises récentes et évince d’abord celles sans voix active. Les 30 tampons représenteraient 154,73 Mio par format. Pic mesuré de 63,69 Mio pour 64 Mio autorisés, 33 lectures dont 15 évictions par parcours. Ce compteur additionne les échantillons flottants conservés, hors décodages en cours, scripts, mémoire GPU et allocations internes de Chrome.
- 16 voix audio au maximum contre 32 dans la V2.12. Si nécessaire, couper une voix en fin de vie, puis une touche relâchée, puis la plus ancienne. Si toutes les prises sont occupées et que le cache est plein, une éviction peut interrompre des voix. Les compteurs de la mécanique restent indépendants. Les coupures forcées peuvent être audibles.
- À froid, la touche descend immédiatement. Le marteau attend le tampon pour rejoindre le son. Plusieurs hauteurs froides peuvent donc s’échelonner dans un accord. Une frappe déjà relâchée sans forte est abandonnée après 180 ms d’attente et une répétition remplace une attaque encore en attente sur la même touche. Les 29 accès froids par format comprennent les relectures après éviction. Les 59 autres frappes trouvent le tampon en cache. Une passe exploratoire a atteint 188 ms sur une frappe FLAC froide.

## Synchronisation du marteau

Écart absolu au p95 en millisecondes sur les quatre repères chauds. Même protocole que la [V2.12](../convergence/README.md), 20 frappes par condition, Chrome isolé sans fenêtre, Metal, 1 280 × 840. Intervalles médians observés de 16,7 et 33,3 ms. Le mode 30 images/s saute une trame sur deux.

| Cadence | V2.12 AAC | V2.13 AAC | V2.12 FLAC | V2.13 FLAC |
|---|---:|---:|---:|---:|
| 60 images/s | 6,58 | 9,69 | 8,84 | 6,58 |
| 30 images/s simulées | 17,59 | 17,96 | 17,19 | 16,71 |

À 30 images/s, la pose arrive en médiane environ 13 ms après la sortie estimée. Les passes courtes varient. Sur la précédente passe V2.13 à 60 images/s, l’AAC donnait 7,46 ms. L’avantage le plus net de l’AAC est son poids. Le banc mesure le geste après détection 3D, le premier échantillon dépassant ou égalant 0,001 en valeur absolue avant le bus muet, puis la soumission CPU du contact. getOutputTimestamp estime le temps de sortie. L’affichage réel et la latence des haut-parleurs restent inconnus.

## Vérification N2

[Zones et latences](../../build/clavier88/zones.json) · [Contacts et signaux](../../build/clavier88/mesures.json) · [Rayons et spectres](../../build/clavier88/extremes.json)

Les 88 clics 3D sont vérifiés en silence. Séparément, le contrôleur a émis 88 signaux par format avec contrôle de la vitesse, des 29 changements de source et du contact. Les estimations spectrales courtes des racines sont indicatives. Le contrôle complémentaire des extrêmes utilise les deux canaux avec fenêtre de Hann de 4 s dans le grave et 625 ms dans l’aigu. La vérification des 88 correspondances ne constitue pas un accordage individuel.

Accord et forte conservés entre les trois vues, aucun redéclenchement. Rafale de 36 frappes plafonnée à 16 voix. Zéro voix après amortissement, fin naturelle du Do8 sans étouffoir et arrêt. Annulation d’une frappe froide et changement de format contrôlés. TypeScript, Biome et 13 tests Vitest réussis. Environ 60 s de contrôles finaux. Restent l’écoute, les autres moteurs, le téléphone physique et le réseau contraint.

Depuis la racine avec les paquets privés présents, les commandes suivantes ne téléchargent rien. Seul check.mjs ouvre une boucle locale éphémère pour la sonde, fermée à la sortie. geometry.mjs utilise les vitesses relevées par --zones.

```sh
node studies/clavier88/build.mjs
node studies/clavier88/check.mjs --zones
node studies/clavier88/check.mjs
node studies/clavier88/geometry.mjs
node_modules/.bin/tsc -p studies/clavier88/tsconfig.json
node_modules/.bin/biome lint studies/clavier88
node_modules/.bin/vitest run studies/clavier88/bank.test.ts studies/jouer/piano.test.ts studies/jouer-d/model.test.ts studies/jouer-studio/contact.test.ts
```

Le script prepare.py documente la préparation initiale sur macOS avec accès à la révision distante et à la copie locale V2.12. Il conserve les FLAC entiers dans leurs paquets, sans copie brute permanente supplémentaire. Les paquets privés ne sont pas inclus dans le dépôt.
