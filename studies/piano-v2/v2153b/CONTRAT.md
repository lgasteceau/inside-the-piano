# Entrée proposée pour V2.15.4

[compile et examples](score.mjs) sont exécutables. Ce contrat décrit le lecteur B. La correspondance avec le format de l’étude A reste à vérifier avant toute intégration. Le lecteur ne lit aucun catalogue.

## Temps musical

| Champ | Sens |
|---|---|
| label | Libellé de l’essai |
| measures | Nombre entier de mesures après déroulement, de 1 à 1 000 |
| beats | Nombre constant de noires par mesure, entier positif |
| ppq | Nombre entier de subdivisions par noire. Choisir une résolution commune exacte pour les divisions nécessaires |
| tempo | Liste distincte de points de tempo, ordonnée strictement, commençant en mesure 1 à la position 0 |
| notes | Frappes physiques, chacune avec id unique, measure, position, duration et midi entier 21–108 |
| pedals | Intervalles ayant chacun id unique, measure, position, duration et type égal à forte |

La mesure commence à 1. La position entière commence à 0 dans chaque mesure et reste strictement inférieure à beats × ppq. La durée entière positive utilise les mêmes subdivisions et peut traverser une barre. Les identifiants sont des chaînes non vides et uniques sur les deux pistes. Le tempo est exprimé en noires par minute, strictement positif, constant jusqu’au point suivant. Chaque changement peut tomber en cours de mesure. Le lecteur intègre le tempo entre chaque paire de points et calcule les deux extrémités de chaque intervalle séparément.

Exemple synthétique minimal accepté par compile

```json
{
  "label": "Tenue à travers un changement de tempo",
  "measures": 2, "beats": 4, "ppq": 960,
  "tempo": [
    {"measure": 1, "position": 0, "bpm": 120},
    {"measure": 2, "position": 0, "bpm": 80}
  ],
  "notes": [
    {"id": "test-1", "measure": 1, "position": 2880, "duration": 1920, "midi": 60}
  ],
  "pedals": [
    {"id": "forte-1", "measure": 1, "position": 3360, "duration": 1920, "type": "forte"}
  ]
}
```

Le contact tombe à 1 500 ms. La seconde mesure commence à 2 000 ms, la touche remonte à 2 750 ms, la forte à 3 125 ms. L’amortissement dure ensuite 90 ms réelles. La vitesse modifie les dates des événements et conserve le rapport de transposition de la zone AAC.

## Règles pour l’adaptateur

- La position date l’impact. Le geste commence 60 ms de référence avant. Le modèle V2.15.2 exige cet espace au départ et 120 ms pour le contact et le rebond avant la fin. Prévoir un pré-défilement distinct si une attaque ouvre la première mesure. Les exemples livrés laissent cette marge. Une répétition sans réarmement est rejetée.
- La plage de lecture inclut le début et exclut la fin. L’unisson de même date et même hauteur fusionne jusqu’au dernier relâchement. Une liaison doit être résolue en amont. L’étouffoir reste levé tant que la touche ou la forte le commande. Les notes 89–108 ne sont pas amorties. La douce et le sostenuto restent au repos.
- Le résultat de compilation contient bounds en millisecondes, events avec n, at, end, release et éventuellement returnMs, et les intervalles forte. Une absence d’étouffoir donne une libération infinie dans le modèle interne. Échanger les entrées musicales, sans sérialiser ce résultat.
- Conserver dans l’adaptateur les références de source, occurrences, voix, nuances et identifiants d’origine pour la relecture. Le prototype ne restitue pas ces métadonnées après fusion. Il ne gère ni nuance variable, ni mesure irrégulière, ni reprise implicite. Ne pas arrondir des positions incompatibles ni inventer de pédalisation.
- Avant une entrée longue, mesurer le nombre de racines, le pic PCM et les voix simultanées incluant la forte et les transitions de boucle. Remplacer le chargement intégral par fenêtres si nécessaire. Indexer les intervalles de levée par touche et les états de reprise par mesure. Le calcul actuel reparcourt les événements et vise les courtes séquences de contrôle.
