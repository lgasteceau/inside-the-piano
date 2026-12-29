# V2.9.0.1 · Un calendrier commun pour les touches, les marteaux et le son

[Étude des banques et choix d’écoute](../../docs/piano-v2/etude-banques-v2-9-0-1.md) · [Audit du Do4](../../docs/piano-v2/audit-acoustique-v2-9-0.md#la-chronologie-du-do4) · [Cap des 88 touches](../../docs/piano-v2/feuille-de-route-v2-7.md#v29--arbitrer-lacoustique-et-les-fonctions-v1)

**Proposition pour le futur clavier.** Une touche peut descendre sans que son marteau frappe. Une corde peut rester libre quand la touche remonte. Il faut donc distinguer le geste, le contact et la voix audio. L’essai des quatre hauteurs peut rester sur Tone.js sans attendre ce chantier. Aucun changement de la visite dans cette étude.

## Ce qui est établi

- **Instrument.** Le [modèle D](V283.md) associe 88 touches, La0 à Do8 (MIDI 21 à 108), à 212 cordes. Son [plan d’étouffoirs](../grand-d/strings.ts#L460) suit la [convention du projet](../../src/types/piano.ts#L75) de 68 groupes amortis, jusqu’à MIDI 88 inclus. Cette limite dépend du piano. La [rangée de marteaux](hammer-bank.ts#L11) ne fournit pas 88 mécanismes articulés comme le Do4.
- **Contact.** Le fond de touche peut précéder ou suivre l’impact [selon la nuance, Askenfelt et Jansson, fig. 4–5](https://www.speech.kth.se/music/5_lectures/askenflt/keybott.html). Le [Do4 automatique](../grand-key/playback.ts#L19) frappe à 86 ms à vitesse réelle et à 1 940 ms au ralenti pédagogique. Ces durées scénarisées ne règlent pas la latence du clavier. La [répétition silencieuse](../reprise/motion.ts#L79) distingue déjà tentative et contact.
- **Voix.** Le [moteur actuel](../../src/lib/audio/audioEngine.ts#L63) relâche la même hauteur avant de la rejouer. [Sampler 15.1.22](https://github.com/Tonejs/Tone.js/blob/15.1.22/Tone/instrument/Sampler.ts#L170-L270) cherche la prise la plus proche et libère ensemble les sources suivies pour une hauteur. Une demande par note ne permet donc pas d’annuler isolément une frappe future parmi plusieurs répétitions.

## Choix proposés

### Jeu direct et lecture programmée

| Entrée | Interprétation et sortie attendue |
| --- | --- |
| **Jeu direct** | Clavier, pointeur ou tactile. Suivre chaque appui jusqu’à sa levée ou son annulation. Ignorer la répétition automatique du clavier. Deux doigts sur la même touche ne créent pas deux marteaux. Pour un geste continu, suivre le sens et le réarmement. Pour une commande binaire, annoncer la course reconstruite et mesurer le délai jusqu’à l’impact. |
| **Œuvre choisie** | Préparer uniquement le passage demandé après validation de ses sources. Convertir les positions musicales en secondes avec les changements de tempo. Fixer les impacts visés, calculer en amont le départ des gestes et ménager une amorce visuelle avant le premier contact. Si un geste est irréalisable, signaler le conflit avant la lecture. Sélection et déplacement du curseur restent silencieux. |
| **Clavier MIDI facultatif** | Avec [autorisation explicite](https://www.w3.org/TR/webmidi/), conserver port, canal et numéro de touche. Reprendre le [décodage V1](../../src/lib/audio/midiMessage.ts) des [messages de jeu](https://midi.org/summary-of-midi-1-0-messages), dont Note On à vélocité nulle traité comme une levée. [CC64](https://midi.org/midi-1-0-control-change-messages) commande la forte dès 64. Ces messages ne mesurent ni la course du doigt ni la position du bâton. |

Proposer d’abord un seul mode à la fois, jeu direct ou lecture d’œuvre. Pour toute œuvre, y compris une éventuelle piste Chopin, accepter uniquement une édition du domaine public identifiée et âgée d’au moins 95 ans ou du matériel fourni par Loïc. Documenter séparément l’édition, les données d’interprétation et la banque.

### De la commande à la voix

Le même calendrier doit pouvoir produire une visite muette, une coupe détaillée ou un jeu polyphonique. La vue observe les événements sans les déclencher. Deux représentations du même contact ne doivent jamais doubler le son.

| Niveau | État à conserver | Décision |
| --- | --- | --- |
| Lecture | Identifiant de session et de tour, position, vitesse, état pause ou lecture | Invalider les préparations et départs périmés quand la session change. |
| Commande | Origine, appui, relâchement, profondeur si connue, pédale, instant et ordre | Distinguer une consigne de hauteur d’un trajet de touche mesuré. |
| Mécanique par touche | Sens, course, disponibilité du bâton, position du marteau, contact et état de l’étouffoir | Confirmer ou refuser la frappe. Garder la trajectoire mécanique même si aucun son n’est demandé. |
| Voix par impact | Identifiant d’impact, prise et couche, instant prévu, niveau, début de l’amortissement, fin | Partager la prise décodée et réserver à chaque impact sa propre enveloppe et son propre arrêt. |
| Affichage | Position courante et événements franchis depuis la dernière image | Montrer les touches actives, le marteau et la pédale même sans son. Ne jamais rejouer un événement en redessinant. |

**Un événement** porte l’origine, l’identifiant du geste, la touche ou la pédale, l’instant, l’ordre à instant égal et, si elle existe, la vélocité. Le premier contact marteau-cordes d’une frappe fixe son *t* = 0 et crée un identifiant unique. Il autorise au plus une attaque, même sur trois cordes. Associer à cette voix la prise, la couche et toute transposition autorisée. Refuser les substitutions implicites. Préparer les prises avant la lecture programmée. En direct, signaler une absence à l’impact et écarter toute attaque tardive.

**Un accord** partage une échéance entre ses impacts simultanés. Calculer chaque touche indépendamment, puis présenter toutes les poses ensemble. Préserver les décalages voulus. Une répétition manquée ajoute zéro attaque. Une réussite peut laisser décroître une voix précédente sous pédale. Une levée ancienne ne doit pas annuler un nouvel appui.

**Un seul calcul de l’étouffoir** combine levée individuelle et [pédale forte](https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/). À instant égal, appliquer les commandes avant d’évaluer le contact final. La repose amortit les voix encore actives de ce groupe. Sans feutre, laisser finir la prise. La pédale seule ne démarre ni ne ressuscite une voix. Ce modèle binaire ne simule ni demi-pédale ni résonance sympathique.

### De l’instant prévu à la sortie

1. **Temps du modèle.** Conserver une chronologie en secondes à vitesse normale. Pour une œuvre à vitesse constante *v*, l’échéance audio vaut *origine audio + (position − position de départ) / v*. Au changement de vitesse, recaler l’origine, annuler et reprogrammer les départs et relâchements futurs sans réattaquer les voix en cours. Garder la fin naturelle de chaque enregistrement comme limite de lecture. Garder les [phases dilatées du Do4](clock.ts#L207) propres à sa leçon.
2. **Temps du son.** Après [activation volontaire](https://github.com/Tonejs/Tone.js/blob/15.1.22/README.md#starting-audio), programmer les événements connus sur un court horizon en secondes de [Web Audio](https://www.w3.org/TR/2021/REC-webaudio-20210617/#dom-baseaudiocontext-currenttime). Dans [Tone](https://github.com/Tonejs/Tone.js/blob/15.1.22/Tone/core/context/Context.ts#L457-L477), `now()` inclut une avance, `immediate()` lit le temps courant. Si le [Transport](https://github.com/Tonejs/Tone.js/blob/15.1.22/Tone/core/clock/Transport.ts#L65-L85) est retenu, utiliser directement l’échéance fournie au rappel. Au ralenti, espacer gestes et impacts en gardant la [vitesse de chaque prise](https://www.w3.org/TR/2021/REC-webaudio-20210617/#AudioBufferSourceNode) inchangée. Sa décroissance continue en temps réel et peut s’épuiser.
3. **Temps de l’image.** Rattacher la pose à l’instant de sortie estimé par [getOutputTimestamp](https://www.w3.org/TR/2021/REC-webaudio-20210617/#dom-audiocontext-getoutputtimestamp) quand la paire de temps est exploitable. En mode muet, une horloge monotone suffit. Une image manquée ne décale pas l’accord. Signaler le contact franchi et conserver le pas à pas. L’amorce propre à chaque fichier reste à mesurer. En lecture prévue, une fois cette durée connue, avancer le départ du fichier d’autant pour que le premier signal rejoigne l’impact. En direct, ne pas antidater une attaque. Mesurer l’écart résiduel.

**Si une voix est indisponible.** Hors jeu direct, attendre les premières prises avant d’armer la lecture. Si une échéance suivante ne peut plus être tenue, interrompre les deux sorties ensemble avant l’impact et proposer une reprise ou la poursuite muette. Une prise arrivée après une annulation peut rester en cache, sans démarrer de voix. Séparer les compteurs d’impacts valides, d’attaques prévues, de voix jouées et d’échecs de chargement.

### Pause, boucle et annulation

- **Pause ou déplacement.** Figer la position. Changer l’identifiant de lecture pour écarter les réponses tardives. [Transport.clear et cancel](https://github.com/Tonejs/Tone.js/blob/15.1.22/Tone/core/clock/Transport.ts#L351-L397) retirent les rappels visés. Pour une attaque programmée dans le graphe audio, conserver la source et exécuter [stop avant son départ](https://www.w3.org/TR/2021/REC-webaudio-20210617/#dom-audioscheduledsourcenode-stop). Annuler les [variations de gain prévues](https://www.w3.org/TR/2021/REC-webaudio-20210617/#dom-audioparam-cancelandholdattime), fondre les voix commencées et isoler la queue des effets. Les blocs déjà émis restent irrévocables. La reprise ne relance jamais une source déjà consommée.
- **Reprise ou boucle.** Restaurer silencieusement les touches, réarmements et pédales juste avant le prochain événement à traiter. Reprendre sans rejouer un impact consommé. Boucler sur un intervalle fermé au départ et ouvert à la fin, avec une identité de lecture par tour. Une tenue antérieure à l’entrée reste visuelle jusqu’à son relâchement. Préférer des bornes au repos. Si la vitesse ou une borne ne laisse plus le temps au marteau de se réarmer, signaler la limite de reconstruction.
- **Sortie, perte de focus, déconnexion.** Invalider les commandes concernées, libérer touches et pédales, retirer les départs prévus. Après arrêt global, aucune voix ni commande en attente. Un changement de caméra seul conserve le geste.

## Critères à vérifier sur secteur

| Cas | Résultat requis |
| --- | --- |
| Accord, répétitions, pédale | Même échéance pour les impacts simultanés. [Retour insuffisant, partiel réussi, complet](../reprise/plate.ts#L31) donnant respectivement 1, 2 et 2 impacts, [première frappe comprise](../reprise/motion.test.ts). Quatre états de tenue et deux ordres de relâchement corrects. Vérifier aussi une touche sans étouffoir et la pression de la pédale pendant la tenue. |
| Pause avant et après programmation, boucle, changement de vitesse | Aucune attaque annulée entendue, aucun doublon aux bornes, aucune dérive cumulative, aucun changement de hauteur induit par le ralenti. |
| Charge et sortie | Distinguer commande, impact calculé, départ programmé, premier signal numérique et pose soumise. Rapporter médiane et p95 à froid et à chaud, pics de voix et voix restantes après arrêt. La latence physique et la limite polyphonique restent inconnues. |

**Décision à confirmer.** Pour les répétitions polyphoniques, privilégier les sources Web Audio pilotées par impact. Les comparer au Sampler dans le même contexte et le même mixage Tone. Vérifier la parité du Do4 avant remplacement. Aucun essai applicatif, téléchargement de média ou relevé de performance dans cette note.
