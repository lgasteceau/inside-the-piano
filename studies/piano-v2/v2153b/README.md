# V2.15.3-B · Synchronisation acoustique de Jouer

Prototype local pour revue du 29 décembre 2026. [Ouvrir Jouer](http://127.0.0.1:5753/) · [Bureau](desktop.jpg) · [Portrait simulé](mobile.jpg) · [Contrat proposé pour V2.15.4](CONTRAT.md) · [Mesures](measurements.json).

Depuis la racine, lancer `node studies/piano-v2/v2153b/preview.mjs` si le serveur est arrêté. Ctrl+C le ferme. Les sources du studio et du moteur sont lues dans `07ebc67`, le transport et la présentation du lecteur dans `ac501f1`. Les raccords de [preview.mjs](preview.mjs) restent en mémoire. Le serveur local appelle playSample pour vérifier les AAC autorisés par le manifeste et les servir sans les recopier. Aucune ressource musicale de l’étude A n’est utilisée. Prises Salamander Grand Piano V3, Alexander Holm, édition de kinwie, CC BY 3.0. [Carte et limites](../../clavier88/zones.md).

## Parcours de revue

1. Dans **Répertoire**, rester sur **Mécanique**. Choisir **Accords et forte** puis **Lire**. Attendre la préparation à froid. À 1,2 s les quatre touches sont libres sous forte. Mettre en pause, changer de caméra et reprendre. Réécouter à chaud en ramenant le curseur à zéro.
2. Choisir **Passage**, mesures 2 à 2, puis **Répéter**. Deux attaques arrivent ensemble à la jonction. Six voix antérieures reprennent dans leur prise, dont quatre entretenues par la forte. Vérifier au casque la jonction, les changements de vitesse et les relâchements.
3. Essayer **Répétitions**, **Tempo variable** et **Avec et sans étouffoir**. Le bouton **Avec son** suspend la lecture et passe en mode silencieux. **Tout arrêter** restitue le jeu libre. Le moteur conserve le cache chaud après arrêt. Couper le son ferme le contexte.

## Horloge et interruptions

Le lecteur réutilise PlayEngine, son contexte à 48 kHz, sa banque, les rapports de zone et son bus. Les dates écrites passent par [Acoustic](acoustic.mjs) pour éviter le regroupement manuel de 10 ms. Avant le départ, les deux files de décodage chargent toutes les racines du scénario. Une prise manquante bloque le groupe et propose de réessayer. L’ancre est placée 100 ms après préparation. Un réveil de 25 ms programme 200 ms à l’avance. Chaque tour est daté depuis la première ancre. Une échéance trop proche suspend la lecture.

La pose provient du temps de sortie estimé par getOutputTimestamp. À défaut le lecteur utilise les latences déclarées. Sans audio il utilise performance.now. Pause, déplacement du curseur, arrêt et interruption invalident la programmation. Les voix sortantes s’éteignent en 6 ms. La reprise tient compte du temps réel consommé par la prise et de l’amortissement déjà écoulé. Une vitesse différente conserve la hauteur et nécessite un nouveau départ technique. La fin de plage coupe aussi les queues naturelles. Une reprise avec fondu ne garantit pas la continuité de la forme d’onde.

## N3 ciblé · résultats locaux

Chrome 154.0.8037.99 sans fenêtre, contextes isolés, 1 366 × 880 et mobile simulé 390 × 844. Les quatre premières voix sont mesurées à 48 kHz, avant gain, par un AudioWorklet par voix au seuil absolu 0,001. Les valeurs sont celles d’une passe locale par ligne. La préparation inclut l’activation et la sonde au premier départ. Elle exclut la marge de 100 ms et le temps musical avant la frappe.

| État | Préparation | Lectures AAC | Dispersion programmée | Dispersion du signal | Contact calculé moins signal |
|---|---:|---:|---:|---:|---:|
| Froid 1× | 538,3 ms | 4 | 0 ms | 3,54 ms | +2,05 à +5,59 ms |
| Chaud 1× | 0 ms à la résolution disponible | 0 | 0 ms | 3,54 ms | −4,12 à −0,58 ms |
| Chaud 0,75× | 0,1 ms | 0 | 0 ms | 3,54 ms | +6,70 à +10,24 ms |
| Chaud 0,5× | 0,1 ms | 0 | 0 ms | 3,54 ms | +12,41 à +15,95 ms |

- Sur 108 répétitions à 1×, 108 contacts retrouvés. Écart absolu au 95e centile de 13,20 ms et maximum de 14,09 ms. La sonde date la fin de soumission de la première image de contact via l’horloge de sortie estimée. Aucun repli d’horloge observé sur le bureau.
- Trois entrées successives de la mesure 2 à 13,503, 15,503 et 17,503 s de contexte. Deux nouvelles attaques à chaque entrée et six voix recréées avec décalage. Le premier contrôle attendait seulement les deux touches tenues. Il a été corrigé pour compter aussi les quatre voix sous forte. Le modèle vérifie vingt tours par vitesse.
- Pause et reprise sous forte, changement de vitesse, caméra, retour au jeu libre, prise absente suivie d’une nouvelle tentative, fin des répétitions et arrêt en chargement vérifiés. Les sources instrumentées ont toutes reçu ended aux contrôles de silence. Aucune prise jouée sur le groupe incomplet.
- 27 tests Vitest réussis en 8,47 s. Dernier parcours Chrome en 73,29 s. Environ 2 min 30 s de contrôles cumulés avec les premières passes. Le script navigateur actualise les captures et mesures locales.

```sh
node_modules/.bin/vitest run --no-cache studies/piano-v2/v2153b/score.test.mjs studies/piano-v2/v2152/transport.test.mjs studies/jouer-d/model.test.ts studies/piano-v2/play-chords.test.ts
node studies/piano-v2/v2153b/check.mjs
```

**Limites.** Aucune écoute humaine ni mesure physique écran et haut-parleur. Restent à contrôler le casque, le Bluetooth, les appareils mobiles réels, la dérive sur cinq minutes, les très faibles cadences et le réseau contraint. Les quatre prises du premier essai occupent 23 167 872 octets PCM. Les limites de 64 Mio et 16 sources comptées avec les voix programmées restent en place. Ces essais ne valident pas la capacité d’une œuvre complète. Aucune intégration ni publication.
