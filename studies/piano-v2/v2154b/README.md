# V2.15.4-B · Moteur pour œuvres longues

Étude locale du 29 décembre 2026 pour revue. [Contrat et adaptateur A](CONTRAT.md) · [Bureau](desktop.jpg) · [Portrait simulé](mobile.jpg) · [Contrôles courts](checks.json) · [Endurance](drift-final.json).

## Ouvrir le lecteur

Depuis la racine du dépôt, lancer `node studies/piano-v2/v2154b/preview.mjs`, puis ouvrir [Jouer sur le port 5754](http://127.0.0.1:5754/). Ctrl+C ferme le serveur. Les trois scénarios sont techniques, sans partition importée. Aucun son ne démarre au chargement.

1. **Levée et liaisons** commence par la levée, sans les trois temps de décalage technique. Pour comparer, ouvrir Passage puis répéter de 1 à 1. La touche prolongée reste basse, la note libérée sous forte reprend dans sa prise et une seule nouvelle frappe survient à la barre. Essayer Pause, changer de caméra et passer de 0,5× à 0,75×. La rampe de tempo est en mesure 2, l’attente en mesure 3.
2. **Endurance · 5 min** parcourt les 30 racines par groupes de trois. Choisir Piano entier pour les extrêmes. Le curseur fige la pose et permet un départ tardif. Pour observer le retour à l’origine, répéter les 75 mesures. La marge de 60 ms pour la première montée fait partie du tour.
3. **Accords · 12 voix** répète huit fois le même groupe chromatique. Les douze contacts ont une date commune. Tout arrêter rend le jeu libre et garde le cache. Couper le son ferme le contexte.

## Moteur

[preview.mjs](preview.mjs) assemble le studio Jouer à partir de `07ebc67` et du lecteur silencieux `ac501f1`. Le moteur B `337d7d5` a été adapté dans ce dossier. Le serveur lit les AAC autorisés au travers de playSample et du manifeste local. Salamander Grand Piano V3, Alexander Holm, édition de kinwie, CC BY 3.0. [Carte des prises](../../clavier88/zones.md). Aucune prise ni partition dans le prototype. L’étude A a fourni les conventions de temps et de provenance. Son contenu musical reste hors exécution.

[score.mjs](score.mjs) développe les répétitions, fusionne uniquement les liaisons déclarées et les unissons simultanés, conserve les origines et calcule les périodes de levée par hauteur. Les gains sont appliqués par voix. Les touches MIDI 89–108 restent sans étouffoir. La pédale forte est binaire. Les deux autres restent au repos.

[acoustic.mjs](acoustic.mjs) charge les racines demandées sur les quatre prochaines secondes réelles, avec deux files de décodage. La fenêtre avance aussi vers l’entrée de boucle. Les buffers en cours d’utilisation et ceux du prochain groupe sont protégés. L’échéancier se réveille toutes les 25 ms et programme 200 ms à l’avance. Un groupe incomplet ou au-delà du plafond de 16 sources provoque une pause explicite. La version locale du cache refuse de retirer une prise protégée. Une erreur de transfert permet de réessayer.

Chaque tour part de la même ancre AudioContext. Les images utilisent getOutputTimestamp ou une estimation par latence. L’arrêt invalide les traitements asynchrones. Le temps consommé dans une prise tient compte des changements de vitesse. À la jonction, les tenues antérieures sont reconstruites à la vitesse courante, avec décalage et fondu de 6 ms. Les limites de passage coupent les queues sortantes.

## N3 ciblé

Chrome 154.0.8037.99 sans fenêtre, contextes isolés. Bureau 1 366 × 880, endurance 1 200 × 780, portrait tactile simulé 390 × 844. AudioContext à 48 kHz. Pour chaque source, un AudioWorklet cherche le premier échantillon de valeur absolue au moins égale à 0,001, avant gain. Le contact observé correspond à la première soumission de scène montrant les trois marteaux au contact, datée dans le temps de sortie estimé. La comparaison porte sur la première voix du groupe. Ce protocole ne mesure ni les photons de l’écran ni la pression sonore.

- **Modèle** · 40 tests réussis dans cinq fichiers. Grille inventée de 600 têtes, 25 départs de mesure aux trois vitesses, 20 tours par vitesse avec tenue et forte, liaison, nuance, tempo linéaire et attente. Dans le test de capacité, 16 voix acceptées, 17 refusées sans engager la première. Les essais navigateur utilisent au plus 12 voix.
- **Accords** · 96 signaux sur 96 attendus. Pic de 12 sources. Dispersion des dates programmées de 0 ms et écart maximal des débuts de signal de 2,229 ms. Les cinq prises occupent 30 726 896 octets PCM. Préparation mesurée une fois à froid, sonde comprise, en 317,6 ms et à chaud en 0,1 ms. Ces durées excluent la marge de départ de 100 ms et le temps du geste.
- **Reprises** · Deux offsets positifs et une seule attaque à la première barre. Les trois sources reprennent avec décalage après pause et changement de vitesse. La perte d’une prise bloque le groupe et le nouvel essai aboutit. Arrêt pendant le chargement, retour au jeu libre et absence de source résiduelle vérifiés par ended. Un saut immédiatement après changement de scénario a révélé une borne de curseur périmée. Correctif synchrone vérifié à 4 min 16 s, avec trois nouvelles attaques.
- **Endurance** · Voir les mesures ci-dessous. Le premier contrôle comptait aussi deux accords postérieurs à la limite du relevé. La sonde délimite désormais ses calculs aux 150 accords puis au premier accord du tour suivant. Les six voix supplémentaires de la première passe provenaient de la poursuite normale de la boucle.

### Cinq minutes en temps réel

| Mesure finale | Résultat |
|---|---|
| Accords complets et signaux détectés | 151 sur 151 et 453 sur 453, dont le retour du premier accord |
| Pic de sources actives ou programmées | 6 pendant l’endurance, 12 dans l’essai dense |
| Cache PCM et coût de la fenêtre | 63,93 Mio retenus, 72,13 Mio observés avec une prise entrante, 154,73 Mio pour les 30 prises réunies |
| Renouvellement | 93 décodages et 80 évictions, aucune attaque perdue |
| Durée attendue et mesurée du tour | 300,060 s pour les échéances et le retour du signal témoin, erreur de 0 ms à la précision du relevé |
| Contact moins signal | 151 groupes observés, 95e centile absolu de 11,181 ms. Médiane des dix premiers +10,226 ms, des dix derniers +0,401 ms. Variation −9,825 ms |
| Dispersion par accord | 0 ms à la programmation. Au seuil numérique, 61 groupes sur 151 dépassent 5 ms, maximum de 8,25 ms sur les hauteurs MIDI 45, 75 et 105 |

La [passe précédente](drift.json), avant le contrôle préalable du groupe complet, a également détecté les 453 signaux. Son 95e centile était de 15,407 ms et la variation médiane de +6,392 ms. Les deux essais se sont partiellement chevauchés dans des profils isolés. Le changement de signe indique une variabilité du rendu. Il ne faut pas attribuer l’écart entre les deux séries au seul changement logiciel. Aucune dérive audio cumulative observée sur cette durée.

Temps des dernières vérifications par parcours, hors développement et rédaction · Vitest 3,63 s, scénarios navigateur 21,25 s, endurance 5 min 06 s. Trois passages longs avec recouvrement partiel ont occupé environ 12 min au total, dans une itération d’environ 15 min. Les cinq minutes de lecture réelle dépassent à elles seules le budget N3 indicatif.

## Mémoire et interprétation des écarts

La mesure PCM additionne les longueurs décodées multipliées par le nombre de canaux et par quatre octets. Les trente premiers décodages couvrent ici trente racines distinctes. Leur somme permet d’estimer le coût d’un préchargement intégral sans le réaliser. Le pic du cache est relevé après évictions. La sonde de décodage observe aussi le cache plus une prise entrante avant éviction. Cette dernière mesure exclut les autres buffers temporaires, la mémoire du navigateur et le GPU. La limite de 64 Mio est une limite de rétention.

Les trois voix d’un accord partagent exactement la même échéance. L’écart entre les premiers échantillons dépassant le seuil varie avec les prises, leur gain initial intrinsèque et la transposition. La sonde est placée avant le gain de nuance. La cible de 5 ms sur le signal doit être revue pour certains groupes couvrant plusieurs registres. Conserver les attaques d’origine pour la revue au casque. Une éventuelle compensation par prise demanderait une décision musicale et une nouvelle mesure de synchronisation.

## Reproduire les contrôles

Serveur local actif pour les deux commandes navigateur. Les scripts écrivent dans ce dossier les mesures et captures de la dernière exécution.

```sh
node_modules/.bin/vitest run --no-cache studies/piano-v2/v2154b/score.test.mjs studies/piano-v2/v2153b/score.test.mjs studies/piano-v2/v2152/transport.test.mjs studies/jouer-d/model.test.ts studies/piano-v2/play-chords.test.ts
node studies/piano-v2/v2154b/check.mjs
node studies/piano-v2/v2154b/drift.mjs
node studies/piano-v2/v2154b/analysis.mjs
```

## Limites de la revue

Aucune écoute humaine ni mesure matérielle. Restent à vérifier casque, haut-parleurs, Bluetooth, iOS et Android physiques, débit dégradé et comportement sur un appareil peu puissant. Les contacts peuvent tomber entre deux images. Une seule couche d’échantillons sert aux nuances. Une pose précise ne garantit pas la continuité acoustique à une reprise.

La fenêtre borne les prises conservées, tandis que les événements logiques restent en mémoire. Un départ très tardif peut devoir décoder une prise aiguë pour connaître sa durée naturelle. Le plafond de 16 inclut les sources programmées. Un passage trop dense ou trop coûteux se met en pause. Aucune garantie de charge pour une œuvre non mesurée. Avant intégration, revalider séparément l’interprétation et la charge de chaque passage, puis remplacer les raccords textuels de l’étude par une interface du studio partagé.
