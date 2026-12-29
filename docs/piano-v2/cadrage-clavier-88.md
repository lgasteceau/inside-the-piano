# Jouer sur 88 touches · cadrage pour revue

**Proposition.** Ouvrir une vue Jouer autonome sur le piano à queue. Au premier essai, permettre de jouer plusieurs touches, de lever les doigts sous forte et de voir les marteaux retomber tandis que les étouffoirs restent levés. Tester cela en silence avec 88 touches accessibles et une seule rangée de pièces simplifiées. Décider du raccordement sonore après mesure.

Étude parallèle à V2.10.0, sans affectation de version. La sélection des prises et les documents communs restent au fil acoustique. Aucun lecteur, import ou lien avec Timeline dans ce lot.

## Ce que permettent les deux versions

Lecture locale de la V1 `b47a62fb1fa9c822cda6a75748d3dddef5558e09` et de la V2.9.6 `81b1ec08f6c200635967308e64d50e8e64168111`. Aucun écart Git entre ces révisions dans `src`, `public` et `tests`. La visite V2 a sa propre entrée. Voir le [bilan fonctionnel](bilan-v1-v296.md).

| Point de départ | Conséquence pour Jouer |
| --- | --- |
| V1 · [Web MIDI](../../src/lib/audio/useMidi.ts) suit les touches par port et canal, puis remonte la hauteur et la vélocité à l’attaque. Le [moteur](../../src/lib/audio/audioEngine.ts) sait faire coexister plusieurs hauteurs mais libère la précédente à hauteur identique. La leçon suit une pose courante. | Reprendre les cas de connexion et de relâchement. Garder l’identité de chaque entrée jusqu’au calcul des touches, puis identifier chaque frappe séparément. |
| V2 · [Playback](../../studies/piano-v2/clock.ts) pilote un geste pédagogique. La [grille réelle](../../studies/grand-key/playback.ts) place la frappe à 86 ms. Le [chemin audio du geste](../../studies/piano-v2/audio.ts) vérifie Do4 et conserve un seul jeton d’attaque. Les prises de registre ont leur propre contrôle. | Conserver Comprendre intact. Imposer les 86 ms au jeu direct ajouterait un délai à chaque entrée. Dupliquer Playback ferait aussi partager le même jeton aux frappes. |
| V2 · Le [clavier](../../studies/grand-d/keyboard.ts) construit plusieurs surfaces par touche. Le [test de rangée](../../studies/piano-v2/dampers.test.ts) vérifie 67 étouffoirs voisins, le Do4 séparé et 20 aigus libres. La [garniture des marteaux](../../studies/piano-v2/hammer-bank.ts) agit sur des lots de feutres. | Réutiliser la disposition et les dimensions. Créer une table explicite hauteur → pièces et indices locaux. Un indice de feutre ne désigne pas nécessairement la touche du même rang. |

## Expérience proposée

Depuis la visite, ouvrir Jouer en conservant la vue précédente, la note, la phase et la caméra en mémoire. Suspendre le geste et couper sa sortie avant de donner la main au clavier. Au retour, retrouver la pose en pause, sans rejouer les événements. L’inspection suit la dernière attaque ou une note épinglée. Une sélection par navigation seule ne frappe rien. Proposer le détail existant uniquement pour Do4, avec son nom explicite.

En haut, coupe fixe du queue avec touches, marteaux et étouffoirs alignés. En bas, clavier interactif HTML et commandes **Octave − / +**, **Forte**, **Tout arrêter**. Afficher « Simulation silencieuse » dès l’ouverture. Distinguer une touche enfoncée, un marteau revenu et un feutre encore levé par forme, position et texte. Exemple après relâchement sous forte, « Do4 · touche libre · étouffoir levé par la forte ». Pour Fa6, « sans étouffoir ».

- **Étendue.** La0–Do8, MIDI 21–108, 52 blanches et 36 noires. Vue complète de repérage et fenêtre jouable. À 390 px, viser sept blanches de 44 px et des noires d’au moins 24 px de large. Réduire le nombre de touches visibles si nécessaire. Déplacer la fenêtre par boutons, par sélection d’octave ou depuis une bande distincte. Borner aux extrêmes, indiquer les notes tenues hors champ. Aucun déplacement automatique sous les doigts.
- **Souris et tactile.** Un propriétaire par `pointerId`. Capturer dès l’appui. Pendant la glissade, tester les coordonnées dans le plan des touches, priorité aux noires sur leur surface, relâcher l’ancienne avant la nouvelle. Sortie du clavier, annulation et perte de capture libèrent ce doigt une seule fois. Limiter `touch-action: none` aux touches. Garder le défilement et le zoom de page ailleurs.
- **Clavier ordinateur.** Mode de jeu explicite, actif dans la zone focalisée. Mapper les positions physiques `KeyA W S E D F T G Y H U J K` de Do4 à Do5 par demi-tons, afficher les lettres selon le profil AZERTY ou QWERTY. Ignorer la répétition du système. Mémoriser la hauteur par code jusqu’au relâchement même si l’octave change. Respecter les [préférences et exclusions](../../studies/piano-v2/keyboard.ts), neutraliser les conflits caméra et leçon. Réserver Maj gauche à la forte momentanée dans ce mode. Tester les limites d’appuis simultanés du matériel.
- **Accès sans raccourcis.** Groupe de boutons nommés par note et octave, un seul arrêt Tab dans le clavier. Flèches par demi-ton, Début et Fin aux bornes, défilement au focus, Entrée ou Espace pour jouer. Une activation assistée sans événement de relâchement donne une impulsion bornée, sans doublon avec le clic natif. Option de maintien par bascule pour former un accord à une main. Focus contrasté, état de maintien annoncé, résumé à la demande plutôt qu’une annonce par image. En mouvement réduit, afficher des états fixes. Sans WebGL, conserver boutons et coupe schématique.

## Une touche physique, plusieurs entrées et plusieurs voix

Normaliser les entrées en événements ordonnés par temps puis numéro de séquence. Chaque événement porte `session, source, owner, seq, timeMs`. Les commandes sont `down(midi, velocity)`, `up(midi)`, `pedal(kind, value)`, `clear(source)`, `panic`. Vélocité normalisée, réglable et fixe par défaut pour les entrées sans capteur. Un réducteur déterministe produit les changements de pose et les commandes de voix. Les adaptateurs de rendu et de son lisent les mêmes décisions.

1. Chaque touche conserve l’ensemble de ses propriétaires. Le premier appui lance une frappe. Un second doigt sur la même touche la maintient sans second impact. Seul le dernier départ remonte la touche. Une nouvelle attaque après remontée crée un nouvel identifiant de voix, même sous forte. Le prototype suppose le réarmement au relâchement complet logique. Il ne valide pas la répétition partielle.
2. Chaque frappe garde son instant d’impact, sa vélocité et sa fin propre. Une frappe brève déjà acceptée va à l’impact puis s’amortit si nécessaire. Une ancienne fin de voix ne peut jamais annuler une nouvelle frappe. Quand le feutre revient, amortir toutes les voix encore libres de cette hauteur. Prévoir une fin naturelle même sans feutre.
3. Distinguer 88 états de touche, 68 feutres et un plafond initial de 32 voix simulées. À saturation, retirer d’abord la plus ancienne voix en extinction, puis la plus ancienne sans doigt, enfin la plus ancienne tenue. Compter chaque retrait. Pour un futur moteur, prévoir une courte extinction anticlic. Aucune éviction ne remonte une touche.
4. Perte du focus de jeu, libération des commandes locales momentanées. Déconnexion, retrait des seules contributions du port. Page masquée, sortie de vue ou **Tout arrêter**, invalider la session, vider les événements futurs, les pédales et les voix, remettre la pose au repos. Ignorer tout retour asynchrone d’une ancienne session.

### Pédales et mouvement

Pour MIDI 21–88, le feutre est levé si la touche commande le levier, si la forte est active ou si le sostenuto retient cette note. Pour 89–108, aucun feutre. Cette limite appartient au [modèle local](../../src/types/piano.ts). Recalculer les 68 états lors d’un changement global, y compris les notes jamais frappées. Lever un feutre ne crée aucune attaque.

| Commande | Effet et essai discriminant |
| --- | --- |
| Forte · prototype | Agréger les appuis par propriétaire. Relâcher la pédale écran pendant que la pédale externe reste basse conserve la levée. Au dernier relâchement, les doigts encore posés gardent leurs feutres levés. |
| Sostenuto · extension | Au moment où la pédale passe de libre à enfoncée, capturer une fois les touches équipées alors enfoncées, selon la [convention V2](../../studies/piano-v2/sostenuto-state.ts). Exclure les levées dues à la seule forte. Capturer 60 et 64, ajouter 67 puis tout relâcher. Seul 67 est amorti. Refaire avec la pédale en premier et avec 96. |
| Douce · extension | Sur le queue, décaler latéralement clavier et action, garder les cordes fixes. Vérifier la zone du feutre et les contacts par registre avant de généraliser. Sur un futur droit, rapprocher les marteaux des cordes. Ne promettre aucun changement de timbre sans validation acoustique. |

Sur le queue, faire pivoter la touche, lever le feutre, laisser le marteau monter librement après échappement, atteindre les cordes horizontales par-dessous puis rebondir même si le doigt reste posé. Échantillonner une courbe courte par frappe, séparée du retour de touche. Valider le sens et les bornes sur Do4. Le détail du bâton reste réservé à Comprendre. Pour un futur droit, garder note et phase, changer la trajectoire vers les cordes verticales et représenter le retour assisté par ressort et lanière.

## Horloge commune et interfaces

**Jeu direct.** En silence, utiliser une horloge monotone injectable en millisecondes. Dès réception, afficher la touche à la prochaine image et inscrire l’impact à une échéance courte, initialement 12 ms après réception. Cette anticipation est un paramètre à comparer à 0 et 24 ms. Si une image saute, calculer la pose à l’heure courante et conserver la trace de l’impact. Ne jamais déclencher le son depuis la boucle d’affichage.

**Quand une sortie sera disponible.** Après activation volontaire et préparation, choisir le temps du contexte audio en secondes pour programmer les voix. Avec le couple valide `(contextTime, performanceTime)` de [Web Audio](https://www.w3.org/TR/webaudio/#dom-audiocontext-getoutputtimestamp), estimer le temps audible de `t` par `performanceTime + 1000 × (t − contextTime)`. Inverser cette relation pour viser l’échéance, puis borner à `currentTime` plus la marge nécessaire au moteur. L’impact visuel suit l’échéance effectivement retenue. Compter les retards sans décaler les frappes suivantes. Sans couple valide, utiliser un échantillon simultané des deux horloges et signaler que la sortie physique reste inconnue. Recaler après reprise ou changement de sortie. Pendant le chargement, rester en mode visuel et ne jamais rejouer les appuis passés.

Le contrat proposé au fil acoustique expose la disponibilité par hauteur, `start(voiceId, midi, velocity, atSec)`, `damp(voiceId, atSec)`, `cancel(session)`, notification de fin par identifiant. Une couverture manquante reste visible et silencieuse. Aucun choix de banque dans cette étude.

**MIDI entrant.** Adaptateur facultatif après action explicite, en contexte sécurisé, sans sortie ni SysEx. Afficher indisponibilité, refus, attente et port connecté. Conserver les commandes locales dans chaque cas. Prendre l’horodatage de l’événement et tracer aussi sa réception. Étendre le [décodeur V1](../../src/lib/audio/midiMessage.ts) avec identité port, canal et note, Note On à vélocité nulle traité comme Note Off, rejet hors 21–108. Pour les Note On répétés sur un même triplet, empiler les appuis et apparier les fins dans l’ordre d’arrivée. La règle des propriétaires fusionne les chevauchements, compromis à vérifier sur matériel. CC64, CC66 et CC67 deviennent forte, sostenuto et douce, seuil 64, valeur brute conservée pour étude ultérieure. Signaler les pédales non prises en charge. [Web MIDI](https://www.w3.org/TR/webmidi/) · [Table des contrôleurs MIDI](https://midi.org/midi-1-0-control-change-messages)

**Lecture synchronisée future.** Une source séparée fournirait des événements datés et une carte de tempo. Convertir les positions en secondes depuis une origine commune. La date de note représente l’impact, ce qui permet d’anticiper visuellement la course du marteau. Prévoir un bref délai de préparation pour le premier impact. Tester une fenêtre de programmation de 100 ms renouvelée toutes les 25 ms, réservée à cette source. Pause, déplacement ou changement de vitesse annulent les commandes programmées de cette source, y compris celles déjà transmises au moteur. Reconstruire touches et pédales depuis un état mémorisé puis appliquer les événements intermédiaires en silence. Repartir avec une nouvelle origine sans réattaquer les tenues. Aucune lecture de fichier ni synchronisation Timeline.

## Choix de rendu et premier essai

| Approche | Intérêt | Limite et décision |
| --- | --- | --- |
| Boutons HTML et coupe SVG | Vérification immédiate des gestes, du focus et des états | Référence accessible permanente, insuffisante pour évaluer la charge 3D |
| Boutons HTML et rangées 3D instanciées | Même surface de jeu, transformations indépendantes, géométrie partagée | **Essai recommandé** sur scène isolée, sans modifier la visite |
| Jeu par pointage direct dans le piano complet | Continuité spatiale avec Observer | Occultation, perspective, conflits caméra, cibles étroites. Réserver au repérage |
| 88 actions détaillées | Inspection locale potentielle | Multiplie pièces et calculs et extrapole le réglage Do4. Écarter |

**Niveaux de détail.** Au loin, animer les touches et signaler les impacts. En coupe, ajouter 88 marteaux et 68 feutres simplifiés. De près, ouvrir à part l’unique Do4 validé. Dans la coupe isolée, inclure Do4 une seule fois dans chaque lot. Si la coupe rejoint ensuite la [mécanique détaillée](../../studies/grand-key/assembly.ts), retirer les doublons avant de commuter. Conserver matrices de repos et pivots, modifier les seules pièces actives, grouper les écritures par lot. Arrêter la boucle au repos. En cas de coût excessif, réduire la densité de pixels puis revenir à la coupe SVG sans perdre les appuis.

### Protocole de décision

Tous les chiffres suivants sont des **cibles à tester**. Aucun résultat de performance n’est acquis.

1. Construire d’abord le réducteur avec horloge virtuelle et sortie de traces sans son. Présenter le clavier HTML et la coupe SVG. Ajouter ensuite la coupe 3D derrière un sélecteur pour comparer exactement les mêmes entrées.
2. Vérifier exhaustivement les 88 associations, les extrêmes, les noires et la frontière 88/89. Injecter des appuis isolés, dix contacts simultanés, deux propriétaires sur 60, un appui de 5 ms, une réattaque sous forte, 40 attaques distinctes maintenues sous pédale puis une coupure. Attendre huit évictions si aucune voix n’a expiré. Répéter avec annulation de pointeur, déconnexion, changement d’octave et perte de visibilité. Aucun motif musical.
3. En navigateur sans interface et profil isolé, comparer 1440 × 900 et 390 × 844 avec simulation tactile. Après 5 s de chauffe, effectuer trois passes de 30 s par rendu et par format, au moins 200 appuis par passe. Consigner navigateur, matériel, moteur graphique, densité, fréquence et pire p95 des passes. Séparer rendu logiciel et GPU physique.
4. Capturer une vue de l’accord tenu puis du relâchement sous forte et conserver le relevé des événements. Faire ensuite un contrôle réel tactile, clavier AZERTY et QWERTY, lecteur d’écran et port MIDI. Le navigateur automatisé ne valide ni le nombre de contacts matériels ni la latence audible.

| Critère | Condition proposée |
| --- | --- |
| Exactitude | Un impact par frappe acceptée, aucun doublon Do4, zéro touche, voix ou pédale active après arrêt. Même état logique sur SVG et 3D |
| Réactivité | p95 réception → première image portant l’appui ≤ 33 ms sur ordinateur et ≤ 50 ms en simulation mobile. Mesurer aussi événement → réception |
| Synchronisation | p95 de l’écart absolu entre échéance et première image atteignant ou dépassant l’impact ≤ une période cible, plus 2 ms. Compter séparément les contacts non visibles. Vérifier sur 60 s que l’écart médian entre première et dernière tranche de 10 s varie de moins d’une période |
| Fluidité | p95 entre images actives ≤ 18 ms sur ordinateur et ≤ 35 ms en simulation mobile. Traitement des poses p95 ≤ 2 et 4 ms respectivement |
| Coût 3D | Coupe seule, au plus 16 appels de dessin et 60 000 triangles par image, densité plafonnée à 1,5. Après dix ouvertures, aucune croissance continue des géométries, textures ou écouteurs. Zéro image sollicitée au repos stabilisé |

**Décision en revue.** Retenir le plus petit délai qui respecte la synchronisation et garde l’impact lisible. Si la précision logique échoue, corriger avant tout raccordement. Si seule la 3D dépasse le budget, conserver la coupe SVG et profiler les lots. La validation ultérieure du son exigera une mesure externe du geste, de l’écran et de la sortie audio sur une même base de temps. Les traces silencieuses peuvent seulement valider le calendrier interne.
