# V2.15.5 · Synchronisation audio et mécanique

[Ouvrir le lecteur local](http://127.0.0.1:5755/) · [Comparaison](comparison.json) · [Mesure des cinq minutes](drift-final.json) · [Bureau](desktop.jpg) · [Portrait simulé](mobile.jpg)

Étude isolée pour revue. Depuis la racine, lancer `node studies/piano-v2/v2155/preview.mjs` si le serveur est arrêté. Ctrl+C le ferme. Les trois exercices techniques sont ceux de V2.15.4-B. Le scénario **Endurance** utilise les trente racines et change de groupe toutes les dix secondes. Pour reproduire le plus grand écart du témoin, se placer à 1 min 20 s puis choisir Lire. Pour observer les frappes rapprochées, essayer **Accords · 12 voix** puis le passage 2–2 de **Levée et liaisons**.

Aucune œuvre chargée. Le lecteur lit les seules prises locales autorisées, avec vérification d’intégrité par playSample. Salamander Grand Piano V3, Alexander Holm, édition de kinwie, CC BY 3.0. [Carte des prises](../../clavier88/zones.md). Les 19 fichiers du [témoin](../v2154b/README.md) ont été comparés octet par octet à `2a36f42`. Aucun changement.

## Résultats avant et après

Chrome 154.0.8037.99 sans fenêtre, profils isolés, Web Audio à 48 kHz. Les relevés d’endurance et d’accords denses de V2.15.4-B proviennent de son exécution sauvegardée. Les dix groupes distincts ont aussi été rejoués dans cette session sur les deux moteurs. La sonde de seuil et les scénarios sont communs. Les comparaisons visuelles dépendent de la cadence de chaque passe.

| Contrôle | V2.15.4-B | V2.15.5 |
|---|---:|---:|
| Groupes dépassant 5 ms, seuil 0,001 | 61 / 151 | 0 / 151 |
| Écart maximal des cibles de contact d’un accord | 0 ms | 0 ms |
| Écart maximal entre départs bruts des sources | 0 ms | 8,250 ms |
| Dispersion maximale du signal détecté | 8,250 ms | 0 ms |
| Signaux et contacts de groupe retrouvés | 453 et 151 | 453 et 151 |
| Huit accords de douze voix, dispersion maximale | 2,229 ms | 0 ms |
| Écart absolu image estimée et signal, 95e centile | 11,181 ms | 12,073 ms |
| Variation de la médiane visuelle, dix derniers moins dix premiers groupes | −9,825 ms | +0,475 ms |
| Retour du signal témoin, durée attendue de 300,060 s | 300,060 s | 300,060 s |
| Cache PCM maximal retenu | 63,93 Mio | 63,93 Mio |

Les 60 ms supplémentaires correspondent à la préparation mécanique initiale incluse dans le tour. Dérive audio numérique mesurée de 0 ms. Le 95e centile visuel augmente de 0,892 ms sur cette passe. Neuf lectures de l’horloge ont utilisé le repli par latences déclarées. Le résultat de 0 ms signifie un franchissement dans la même trame de sortie au seuil choisi.

**N3 ciblé** · 37 tests Vitest réussis en 1,93 s. Réarmement, 18 répétitions jusqu’à 140 ms entre frappes et 20 tours aux trois vitesses du modèle. 88 rapports de zone vérifiés sur impulsions synthétiques. Le [parcours navigateur](checks.json) de 20,97 s vérifie aussi le retour sous forte, les changements de vitesse, le saut tardif, une prise absente et le silence après arrêt. Endurance en 5 min 04 s. Environ six minutes de vérifications avec sondes en parallèle, pour sept minutes de travail au total.

## Origine des 61 écarts

L’AudioWorklet du témoin date le premier échantillon dont la valeur absolue atteint 0,001 sur l’un des canaux, avant le gain de la voix. Le lecteur V2.15.4-B démarrait les lecteurs de tampons à la même date. Les prises ont des délais différents entre leur premier échantillon et ce seuil.

| Groupe de hauteurs MIDI | Dispersion du témoin | Occurrences au-dessus de 5 ms |
|---|---:|---:|
| 33, 63, 93 | 5,250 ms | 15 |
| 39, 69, 99 | 6,708 ms | 15 |
| 42, 72, 102 | 6,125 ms | 15 |
| 45, 75, 105 | 8,250 ms | 15 |
| 48, 78, 108 | 3,604 ms habituellement, 6,271 ms une fois | 1 |

Sur le quatrième groupe, les délais de 1,396, 8,875 et 9,646 ms dans le PCM décodé reproduisent la dispersion de 8,250 ms sur le chemin audio réel, à froid et à chaud. Les quatre groupes récurrents expliquent 60 dépassements. Le dernier écart de la passe archivée concerne le groupe 48, 78, 108 à 298,56 s de référence. L’excédent de 2,667 ms équivaut à 128 échantillons à 48 kHz. Cette coïncidence ne prouve pas une cause. Sur [30 paires de sondes alternées](boundary.json), l’exception n’est pas reproduite. Les départs communs donnent 3,604 ms, les départs compensés 0 ms.

## Correction

[onset.mjs](onset.mjs) examine au plus les 25 premières millisecondes de sortie par tampon et rapport de lecture. Il estime le premier franchissement avec interpolation linéaire et garde ce délai dans une WeakMap. Le rapport reste celui de la zone, y compris pour la correction de hauteur du registre supérieur. La vitesse de transport n’entre pas dans le calcul du délai propre à la prise.

[acoustic.mjs](acoustic.mjs) conserve la cible mécanique commune, avance chaque départ du délai estimé et arrondit le départ à la trame audio la plus proche. Les débuts bruts sont donc volontairement décalés. Toute nouvelle attaque lit le tampon depuis zéro. Aucun échantillon rogné, réécrit ou normalisé. Les gains, enveloppes, dates de relâchement et rapports de lecture restent ceux du témoin. Une voix reconstituée repart à la date de reprise, en ajoutant l’avance initiale à son âge réel avant conversion vers la position dans le tampon. Les voix terminées sont ignorées.

Le groupe est validé avant programmation. Une prise manquante, un seuil introuvable, une capacité insuffisante ou un pré-départ trop proche suspend la lecture. Le jeu libre conserve son traitement manuel. Aucune modification du produit partagé.

## Reproduire les mesures

Depuis ce dossier, avec le lecteur sur 5755, les commandes suivantes exécutent les exercices et actualisent leurs relevés locaux. La dernière analyse utilise aussi les résultats archivés dans Git.

```sh
node repro.mjs
node diagnose.mjs
node boundary.mjs
node check.mjs
node drift.mjs
node compare.mjs
```

Pour isoler l’ancien moteur en lecture seule, lancer `PIANO_V2155_PORT=5757 node preview.mjs --witness` dans un second terminal. La commande `PIANO_V2155_PORT=5757 node repro.mjs` doit échouer à 8,25 ms. Ajouter `--diagnose` pour relever les deux essais sans assertion. `PIANO_V2155_PORT=5757 node diagnose.mjs --baseline` relève les trente prises dans [before.json](before.json). Le lecteur corrigé produit [after.json](after.json).

Depuis la racine, vérifier le modèle avec la commande suivante.

```sh
node_modules/.bin/vitest run --no-cache studies/piano-v2/v2155/onset.test.mjs studies/piano-v2/v2154b/score.test.mjs studies/piano-v2/v2152/transport.test.mjs studies/jouer-d/model.test.ts
```

## Limites

L’alignement est défini au seuil numérique historique, avant gain. Sur les dix groupes distincts, l’estimation PCM à 0,0005 et à 0,002 donne encore respectivement un groupe au-dessus de 5 ms après correction. Le maximum estimé à 0,002 atteint 8,396 ms. Ces seuils alternatifs sont des diagnostics de sensibilité, distincts des mesures AudioWorklet. La perception de l’attaque dépend aussi de l’énergie et du registre. Le décalage temporel de prises entières conserve leur contenu individuel mais peut modifier la perception du mélange.

La datation visuelle correspond à la soumission de la première image de contact dans le temps de sortie estimé. Aucune mesure optique, écoute humaine ni validation sur appareil mobile physique, Bluetooth ou autre moteur de décodage. La correction est réservée à cette étude. Contrôler notamment au casque le début des groupes extrêmes et les reprises sous forte avant toute intégration.
