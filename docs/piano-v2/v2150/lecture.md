# Lecture · Du temps musical au contact du marteau

[Retour au cadrage](README.md) · Hypothèses à éprouver après revue. Aucun résultat de performance V2.15.0 n’est acquis.

## Ce que fournit la V2.14.1

Le [studio Jouer](../../../studies/piano-v2/V2141.md) s’exécute dans un cadre isolé. Le [moteur Web Audio](../../../studies/piano-v2/play-engine.ts) estime la sortie et regroupe les gestes via [Chords](../../../studies/piano-v2/play-chords.ts) sur 10 ms. Cette attente aide le jeu humain mais rapprocherait à tort deux événements écrits distincts. Garder ce chemin intact pour le jeu libre. Dans le cadre, ajouter à terme une lecture à dates connues partageant la banque, le bus, la géométrie et les règles de pose. Inutile d’introduire le lecteur Tone de la V1.

Le [modèle Piano](../../../studies/jouer/piano.ts) accepte 32 voix logiques. La [banque](../../../studies/clavier88/bank.ts) limite les sources audio à 16 et les tampons décodés à 64 Mio, avec deux files de décodage. La [carte](../../../studies/clavier88/zones.md) dessert 88 touches depuis 30 racines. Ces limites ne garantissent ni 88 voix simultanées ni une mémoire totale de 64 Mio.

## Une chronologie commune

- **Partition.** Conserver mesure, occurrence après déroulement des reprises, position rationnelle en temps, durée, voix, identifiant stable, hauteur MIDI entière 21–108, intensité, liaison et provenance. Pédales sur pistes séparées. Refuser avant lecture les bornes invalides, durées négatives ou nulles, tempos non positifs, reprises non bornées et événements orphelins.
- **Exécution.** Convertir une fois les positions en secondes de référence par intégration de la carte de tempo. Expliciter points d’orgue et ornements lors de la relecture. Distinguer début de course, impact sonore, libération de touche et fin de son. Une liaison de prolongation fusionne les durées. Un unisson simultané partage une frappe physique jusqu’au dernier relâchement. Identifier chaque nouvelle frappe pour qu’une ancienne fin ne la coupe pas.
- **Horloge.** Avec son, pour une position de référence s, programmer à `a₀ + (s − s₀) / vitesse`, où a₀ est l’ancre dans AudioContext.currentTime et s₀ la position de départ. Prévoir avant le premier impact le temps de montée du marteau et la marge de programmation. Tester un réveil toutes les 25 ms et un horizon de 150 ms. Ces réveils alimentent la file, ils ne déclenchent pas directement les sons. Programmer aussi les amortissements. Conserver la vitesse de lecture des échantillons définie par la zone pour préserver la hauteur.
- **Image.** À chaque image, convertir le temps prévu d’affichage en temps audio à partir du couple contextTime et performanceTime de getOutputTimestamp. Appliquer la conversion inverse de l’ancre. Si le couple est absent, nul ou périmé, estimer depuis currentTime et les latences disponibles, sans double compensation. Journaliser ce repli et mesurer son erreur. En silence seul, utiliser une ancre monotone performance.now. Voir la [spécification Web Audio](https://www.w3.org/TR/webaudio/).
- **Rendu.** Calculer la pose depuis cette position absolue, jamais par accumulation des images. Distinguer événements déjà programmés et état actuellement visible. Après une image perdue, rejoindre la bonne phase sans rejouer les impacts passés. Garder le calcul par image dans le studio, limiter les mises à jour du bandeau aux changements utiles.

## Mécanique et accords

La touche pivote, l’étouffoir équipé se dégage avant la frappe, le marteau monte vers les cordes horizontales puis rebondit même si la touche reste basse. Prendre comme point de comparaison les 28 ms de contact visuel et 92 ms de retour du modèle existant à 1×. Ce sont des conventions d’affichage. Étendre les phases au ralenti, raccourcir la course de retour lors d’une répétition rapprochée et signaler pour relecture une nouvelle frappe sans réarmement possible.

| Commande | État attendu |
|---|---|
| Touche seule | Selon [noteHasDamper](../../../src/types/piano.ts), 21–88 équipées, 89–108 sans étouffoir. Une note aiguë non équipée décroît naturellement. |
| Forte, droite | Lève tous les étouffoirs présents sans enfoncer les touches. Au retour, amortir sur 90 ms réelles les voix libres équipées, sauf autre cause de levée. |
| Sostenuto, centre | Si activée dans un lot validé, capturer au front descendant de la pédale les étouffoirs des touches alors tenues, sans capturer les frappes suivantes. Libérer cette sélection à la remontée. |
| Douce, gauche | Sur le queue, décaler latéralement clavier et mécanique. Ne pas simuler un changement de timbre par une simple baisse de volume. |

Pour le pilote, synchroniser la pédale droite avec sa commande visible et les étouffoirs. Garder centre et gauche au repos, sans leur inventer de gestes. Si la source retenue exige leur action, rouvrir le périmètre avant validation. La couche unique v8 autorise une approximation des nuances par le gain. Elle ne modélise ni les différentes duretés de frappe ni les résonances induites.

**Même instant.** Respecter tout ordre explicitement documenté. À défaut, traiter remontées de pédales, relâchements, enfoncements de pédales puis nouvelles attaques, et calculer l’amortissement sur l’état final du groupe. Faire arbitrer les changements de pédale ambigus, notamment une reprise de forte au même instant. Donner à toutes les attaques simultanées une même date audio et un même contact visuel. Garder les arpèges séparés. Distinguer date programmée et début du signal mesuré dans les prises.

## Chargement et interruptions

**Avant départ.** Dédupliquer les racines requises et estimer leur poids PCM décodé, les voix concurrentes sous pédale et les fins naturelles à chaque vitesse. Précharger toute la pièce si elle tient avec marge. Sinon charger par fenêtres de mesures, en commençant par le départ et le début de boucle. Protéger les racines en cours, programmées et nécessaires au prochain accord. Le cache actuel peut retirer une source utilisée sous pression. Vérifier ce cas avant réemploi.

**En lecture.** Anticiper les transferts de plusieurs secondes selon le débit mesuré. Les quatre prises froides du test V2.14.1 demandaient environ trois secondes à 2 Mbit/s. Une file audio de 150 ms ne couvre pas ce délai. Si un groupe est incomplet, suspendre avant sa course, afficher la préparation et repartir ensemble. En cas d’échéance déjà manquée, couper et reconstruire au dernier point sûr, sans rafale de rattrapage. Après expiration ou échec, offrir Réessayer, Continuer sans son ou Tout arrêter. Ne jamais supprimer discrètement une note tenue pour faire place à une attaque future. Si 16 voix ne suffisent pas, mesurer le coût d’une hausse et soumettre la décision avant livraison.

**Pause et reprise.** Capturer la position audible, figer les gestes, invalider la génération de programmation et couper le bus de lecture par une rampe brève. Arrêter aussi les sources futures. Garder les tampons utiles. À chaque début de mesure, prévoir un état mémorisé des touches, gestes en cours, pédales, voix résonnantes, enveloppes et positions de lecture des prises. Rejouer les transitions logiques jusqu’à la cible sans émettre d’attaque. Recréer les voix encore audibles avec décalage dans le tampon, gain courant et fondu bref. Une prise terminée reste silencieuse. Préserver le temps réel consommé par chaque prise à travers les changements de vitesse. Le résultat ne garantit pas la continuité exacte de la forme d’onde.

**Passage et vitesse.** Utiliser l’intervalle fermé au départ et ouvert au début de la mesure suivant la dernière choisie. Reconstituer à l’entrée les tenues antérieures selon une lecture depuis le début à la vitesse choisie. À la jonction, couper les queues sortantes en fondu court et préparer la nouvelle génération avant la frontière. Aucun double impact au départ. Dater chaque tour depuis l’ancre initiale. Un changement de vitesse conserve la position et les voix, reconstruit les échéances et ne transpose rien. En fin d’œuvre hors boucle, libérer les pédales et attendre les fins naturelles.

**Cycle de vie.** Onglet masqué, contexte audio interrompu ou perte du rendu pendant la lecture entraînent une pause avec reprise explicite. Arrêt, annulation et sortie invalident requêtes, décodages tardifs, rappels et états de pédales. Distinguer cache chaud après arrêt et fermeture complète à la sortie. Une nouvelle session ne peut recevoir un événement de l’ancienne.

## Validation proposée

Seuils de départ à confirmer sur matériel. Consigner version, navigateur, fréquence, sortie audio, réseau, taille d’écran, vitesse et nombre d’essais.

| Contrôle futur | Critère de passage |
|---|---|
| N2 · Modèle | Parcourir 88 touches, dont bornes 21, 88, 89, 108. Aucune erreur d’index, 68 étouffoirs et 20 aigus libres. Vérifier liaison, unisson, répétition, forte croisée avec tenue et absence d’action des autres pédales. |
| N2 · Transport | Comparer lecture continue et reconstruction à chaque mesure, aux trois vitesses. Même état logique. Tester pause avant impact, sous forte et pendant amortissement, changement de vitesse et 20 tours. Zéro attaque perdue, doublée ou tardive après arrêt. |
| N3 · Synchronisation | Journaliser date programmée, début de signal et image de contact. Écart de programmation nul par accord. Cible de dispersion du signal ≤ 5 ms sur les accords témoins. Sur au moins 100 impacts, viser un écart absolu image/son au 95e centile ≤ 35 ms à 60 Hz et ≤ 55 ms à 30 Hz. Comparer début et fin sur 5 min de boucles, dérive médiane ≤ une image. Distinguer estimation logicielle et mesure physique synchronisée. |
| N3 · Coût et pannes | Cache froid puis chaud, 2 Mbit/s et 80 ms, prise manquante, décodage refusé, arrêt en préparation, perte de focus et retour. Aucun accord partiel, aucune voix tenue évincée. Suivre pic PCM, mémoire totale et sources actives. Après six sorties, aucune source ni requête active, aucune croissance persistante. |
| N3 · Régression | Reprendre les contrôles V2.14.1 des accords manuels, du bandeau, des 88 cibles et des interruptions. Vérifier les trois vues, plein écran, clavier seul, mouvement réduit, portrait 390 × 844 et paysage inversé, bureau 1 366 × 880. Navigateur sans fenêtre et profils isolés. Conserver des captures représentatives. |
| N4 · Diffusion éventuelle | Relecture musicale intégrale, contrôle des crédits et du paquet, écoute au casque et sur haut-parleurs, essais physiques iOS et Android, latence Bluetooth rapportée séparément. Énumérer les matériels indisponibles. Aucune publication automatique. |

La simulation ne mesure pas la latence réelle entre haut-parleur et écran. Les tests de réalisation, l’écoute et les mesures de la pièce restent différés jusqu’à validation de ce cadrage.
