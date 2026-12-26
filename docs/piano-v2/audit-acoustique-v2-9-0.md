# V2.9.0 · Que peut-on faire entendre avec les sons disponibles ?

**Audit acoustique du 26 décembre 2026 · Validé par Loïc**

[Étude V2.9.0.1 des banques pour les 88 touches](etude-banques-v2-9-0-1.md) · [Plan V2.9](feuille-de-route-v2-7.md#v29--arbitrer-lacoustique-et-les-fonctions-v1) · [Études expérimentales et limites](../../studies/piano-v2/V290-sources.md) · [Échantillons](#les-neuf-fichiers) · [Commandes](#les-gestes-qui-déclenchent-un-son) · [Do4](#la-chronologie-du-do4) · [Architecture](#le-chargement-à-la-demande)

**Pour V2.9.1, je recommande de garder les trois registres illustrés et de proposer une seule écoute de référence, celle du Do3.** Elle existe en V1 à sa hauteur nominale. Si l’objectif est de comparer trois timbres de piano, mieux vaut conserver le parcours silencieux jusqu’à disposer d’un ensemble de prises comparables.

Le Do4 validé garde son rôle dans le geste, la propagation et la pédale forte. La répétition reste silencieuse. La réalisation de V2.9.1 reste à valider. Cet audit se limite aux fichiers déjà disponibles. La visite et la production sont inchangées.

**Ce qui motive ce choix**

- La V1 propose sept hauteurs directement à l’écran avec neuf fichiers. Parmi ces sept, seul Do4 est joué à partir du fichier de même nom. Le MIDI donne accès aux autres prises.
- V2.8.4 livre uniquement Do4. La différence de niveau affichée avec et sans pédale vient du moment où le logiciel amortit cette voix. Aucune autre corde n’est mise en son séparément.
- Préparer Do3 indépendamment évite d’imposer son téléchargement ou une panne supplémentaire à chaque visiteur du Do4.

## Trois registres, trois décisions

Le nom français suit [la convention du projet](../../src/types/piano.ts#L79). Le Do central est **Do4, C4, MIDI 60**. Les fréquences ci-dessous sont celles du tempérament égal à La4 = 440 Hz, calculées par [la leçon](../../studies/registers/scale.ts). Elles n’indiquent pas l’accord réel d’une prise.

| Cible | Illustration et preuve locale | Écoute proposée avec les fichiers actuels | Alternative et condition |
| --- | --- | --- | --- |
| **La0 · A0** · MIDI 21 · 27,50 Hz | Une corde. Deux couches de cuivre sur l’Estonia-Minion, une sur le modèle D. Aucune prise locale de La0. | **Garder l’image et les cycles.** Avec la carte V1, ralentir Do3 de 27 demi-tons donne ×0,2102 et étire l’attaque et la décroissance d’un facteur 4,76. Cela ne permet pas de reconnaître le timbre de la basse. | Pour une comparaison de piano, exiger un La0 enregistré et documenté. Un repère de hauteur synthétique demanderait une décision séparée, une légende explicite et un support visuel qui reste utile si le haut-parleur restitue mal le grave. |
| **Do3 · C3** · MIDI 48 · 130,81 Hz | Deux cordes filées sur l’Estonia-Minion, deux nues dans D. [C3.mp3](../../public/audio/salamander/C3.mp3) est présent en V1. La V2.8.4 le laisse hors du paquet servi. | **Admissible comme exemple individuel.** Lecteur à vitesse 1. Libellé proposé « Écouter Do3 · piano à queue Yamaha C5, prise Salamander ». La prise permet de reconnaître le registre. Sa facture exacte et la nuance jouée restent inconnues. | Si la symétrie des trois écoutes prime, attendre le jeu complet. Le [Do4 existant](../../public/audio/salamander/C4.mp3) peut servir de repère d’octave dans Le geste, avec la même réserve sur la nuance. |
| **La5 · A5** · MIDI 81 · 880 Hz | Trois cordes d’acier nu sur les deux illustrations. Aucune prise locale de La5. | **Garder l’image et les cycles.** Avec V1, accélérer Do5 de 9 demi-tons donne ×1,6818. La durée tombe à 59,5 % de celle du fichier. Ce La5 possède encore les rapports de partiels du Do5 source, dans la bande conservée. | Exiger un La5 enregistré. Il reste muni d’un étouffoir dans D. Réserver la démonstration de l’aigu sans feutre à une touche et un instrument identifiés. |

Les comparaisons de **hauteur** et de **timbre** demandent des preuves différentes. Pour expliquer la hauteur seule, trois sons périodiques de même forme seraient plus faciles à comparer que deux transpositions autour d’une prise originale. Cette alternative reste hors du périmètre actuel. Pour le timbre, préférer des prises sur le même piano, au même placement de micros, avec la même pédale, une dynamique documentée et des traitements comparables. À défaut, l’option la plus rigoureuse pour une écoute à trois est le report.

**Interaction si le Do3 est retenu.** Garder la sélection, la loupe et l’animation muettes. Sur Do3, une action volontaire identifiée déclenche une seule écoute, rejouable et interruptible. Au premier plan, indiquer « Prise d’un autre piano » et « Mouvement ralenti ×220, son à vitesse normale ». Sur les deux La, expliquer l’absence de prise à la place d’un bouton inactif. Ne pas déclencher le son en déplaçant un curseur. L’expérience de corde idéale et ses réglages gardent leur portée mathématique.

La [planche des trois notes](../../studies/registers/panels.tsx) situe les familles dans D. Le [tableau 1 de Stulov, p. 980, lignes 1, 28 et 61](https://homes.ioc.ee/stulov/appl08.pdf#page=4) fournit le plan Estonia-Minion. La page 981 poursuit le commentaire. Le [modèle pédagogique D](../../studies/piano-v2/V284.md#lire-les-références) et le Yamaha C5 cité par le preneur de son sont deux autres références. Le chiffre 5 dans Yamaha C5 désigne ici le modèle de piano. Le fichier `C5.mp3` désigne la note Do5.

**1 cycle du La0 pour 32 du La5** reste une conclusion calculée. Les [huit secondes à l’écran](../../studies/registers/scale.ts#L54) représentent environ 36,36 ms de vibration idéale. Une animation amplifiée ne constitue pas un oscillogramme. La courbe de la pédale représente encore une autre grandeur, le niveau du mixage du Do4.

## Les neuf fichiers

[Manifeste V1](../../public/piano-samples.json) · [Crédits locaux](../../public/audio/salamander/credits.txt) · [Inventaire Tone.js figé](https://github.com/Tonejs/audio/tree/efd8296360f9526e379bfbe5c1698ff54d6a1d34/salamander)

La V1 possède **neuf MP3 distincts, 659 736 octets**. Deux hauteurs voisines de cet inventaire sont séparées d’une tierce mineure. La V2.8.4 en expose **un seul, Do4, 78 718 octets**. La [copie documentaire du Do4](assets/audio/credits.txt) et celle de la compilation ont le même identifiant Git que le Do4 de V1. Elles n’ajoutent aucune prise ni nuance.

| Fichier | Hauteur · MIDI | Hz théoriques | Octets | Durée utile estimée, s | Pics proches, cents ① / ② | Objet Git, début |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| `C3.mp3` | Do3 · 48 | 130,81 | 78 036 | 15,999 | −5 / −7 | `14daa30a2a` |
| `Ds3.mp3` | Ré♯3 · 51 | 155,56 | 78 717 | 16,079 | −2 / −2 | `ba3cc489b1` |
| `Fs3.mp3` | Fa♯3 · 54 | 185,00 | 77 933 | 16,127 | −7 / −7 | `c097190544` |
| `A3.mp3` | La3 · 57 | 220,00 | 74 526 | 15,615 | +1 / +1 | `57924c5572` |
| `C4.mp3` | Do4 · 60 | 261,63 | 78 718 | 16,186 | −3 / −2 | `d5f5819d32` |
| `Ds4.mp3` | Ré♯4 · 63 | 311,13 | 73 519 | 15,818 | 0 / 0 | `f13123332b` |
| `Fs4.mp3` | Fa♯4 · 66 | 369,99 | 68 219 | 14,688 | −3 / −3 | `780ba59465` |
| `A4.mp3` | La4 · 69 | 440,00 | 61 148 | 13,323 | 0 / +1 | `3b19af879f` |
| `C5.mp3` | Do5 · 72 | 523,25 | 68 920 | 15,567 | +3 / +3 | `7064bc84bf` |

**Lecture des colonnes.** Les en-têtes indiquent deux canaux à 44,1 kHz. Durée utile estimée = trames déclarées valides par `afinfo` ÷ 44 100. L’estimation fondée sur le conteneur inclut l’amorce et les trames de fin de codage, par exemple 16,22 s pour Do4 au lieu d’environ 16,19 s. La durée réellement décodée dépend du décodeur. La fin audible dépend aussi du niveau, du relâchement et du mixage.

Les pics proviennent des [mesures antérieures V2.5](sources-v2-5.md#les-neuf-fichiers-disponibles), sur les mêmes fichiers. Canal gauche, fenêtres de Hann ① 0,20–0,80 s et ② 0,90–1,50 s, recherche à ±40 cents du repère par pas de 1 cent. Un pic proche du premier partiel dépend des battements et de la fenêtre. Pour Do3, les deux écarts rapportés correspondent à environ 130,44 et 130,28 Hz. Le pas de recherche ne garantit pas cette précision physique. La [différence entre accord et inharmonicité](../../studies/piano-v2/V290-sources.md#du-grave-à-laigu) importe dès qu’on compare des registres.

### Provenance et droits à conserver

**Enregistrement.** La [notice originale d’Alexander Holm conservée par Tone.js](https://github.com/Tonejs/audio/blob/efd8296360f9526e379bfbe5c1698ff54d6a1d34/salamander/README) décrit Salamander Grand Piano, piano à queue Yamaha C5 enregistré à 48 kHz et 24 bits avec deux AKG C414 placés près des cordes. Elle décrit 16 couches de vélocité, des relâchements et des bruits séparés dans la banque complète. Elle mêle un titre V2 et un historique V3. Les fichiers retenus ne permettent pas de fixer la révision des prises, l’éventuel réaccordage, la couche de vélocité, l’état de la pédale à la prise ou la géométrie des unissons du piano enregistré.

**Distribution.** Les neuf identifiants complets, noms et tailles coïncident avec les [métadonnées Git de Tone.js](https://api.github.com/repos/Tonejs/audio/git/trees/efd8296360f9526e379bfbe5c1698ff54d6a1d34?recursive=1). Les en-têtes locaux mentionnent LAME. « Copié sans modification » s’applique aux MP3 distribués par Tone.js. Le détail de la conversion depuis les fichiers d’origine reste inconnu. Le catalogue amont nomme aussi A0 et A5. Seules les métadonnées ont été examinées. Ces deux fichiers sont absents du dépôt local et de la visite. Aucune conclusion sur leur son ou leur comparabilité.

| Élément | Vérifié | À prévoir avant diffusion |
| --- | --- | --- |
| Enregistrements | Alexander Holm, *Salamander Grand Piano*, [CC BY 3.0 Unported](https://creativecommons.org/licenses/by/3.0/deed.fr). Les [sections 3 et 4](https://creativecommons.org/licenses/by/3.0/legalcode.en) encadrent réutilisation, adaptation et attribution. | Conserver auteur, titre, licence avec lien, provenance et notices. Identifier les adaptations et les traitements présentés. Éviter toute suggestion d’aval du fabricant ou de l’auteur. |
| V1 | [README](../../README.md#license-and-audio-credits) et [texte public](../../public/audio/salamander/credits.txt) cohérents pour les neuf MP3. Le [précache](../../src/app/pwa-precache.js/route.ts#L24) énumère les sons sans leur fichier de crédits. | Dans une future diffusion, rendre le crédit accessible depuis la visite, y compris hors ligne. La V1 reste inchangée. |
| V2 | [Sources et crédits](../../studies/piano-v2/Sheet.tsx#L710) donnent l’auteur et la licence. Le [texte livré](../../studies/piano-v2/build.mjs#L105) commence par « Seul Do4 » puis reprend la notice anglaise des neuf MP3. | Produire une notice lisible qui énumère les fichiers effectivement inclus. Préserver la provenance des copies et préciser le traitement de lecture. Ne pas modifier le crédit V1 pour résoudre cette ambiguïté. |
| Moteur | Code du projet sous [MIT](../../LICENSE). [Tone.js 15.1.22, MIT, Yotam Mann](https://github.com/Tonejs/Tone.js/blob/15.1.22/LICENSE.md). La licence logicielle et celle des sons ont des objets distincts. | La liste [des notices assemblées](../../studies/piano-v2/build.mjs#L110) couvre les polices et Lucide. La mention de Yotam Mann n’a pas été retrouvée dans la compilation V2 inspectée. Inclure la notice MIT complète de Tone.js avec le code distribué et contrôler les autres notices tierces avant publication. |

Il s’agit d’un inventaire des pièces et des écarts visibles. Il ne vaut pas validation juridique d’une nouvelle diffusion.

## Les gestes qui déclenchent un son

La V1 de référence est [main à acbde93](https://github.com/lgasteceau/inside-the-piano/commit/acbde933ab9e5c2f33733c0a050a30ffb06f24d8). Les arbres V1 `src`, `public` et `e2e` ne diffèrent pas de la base [develop à 4fb0055](https://github.com/lgasteceau/inside-the-piano/commit/4fb005567768e4d47b86f6b9345bf8ae5fd5aa58). La V2 est la [V2.8.4 C validée](https://github.com/lgasteceau/inside-the-piano/commit/e0db6b794fb58220d1c1ee638374f7249a3ca583). L’audit suit les commandes connectées à chaque interface.

### V1 · Deux instruments à l’image, un piano à l’écoute

La [barre de lecture](../../src/components/PianoLab.tsx#L109), les [valeurs initiales des chapitres](../../src/types/piano.ts#L38) et les [repères d’Anatomie](../../src/components/anatomy/anatomy.ts#L95) définissent les choix directs. Le tableau donne le calcul de lecture du [Sampler installé](https://github.com/Tonejs/Tone.js/blob/15.1.22/Tone/instrument/Sampler.ts#L170-L222) pour la carte à neuf notes.

| Note demandée | Où l’utilisateur la rencontre | Prise locale | Demi-tons | Vitesse |
| --- | --- | --- | ---: | ---: |
| La1 · 33 | Anatomie et Observatoire, chapitres 2 et 3 | Do3 | −15 | ×0,4204 |
| La2 · 45 | Chapitres 2 et 3 | Do3 | −3 | ×0,8409 |
| Do4 · 60 | Anatomie et Observatoire, chapitre 1 par défaut | Do4 | 0 | ×1 |
| Mi4 · 64 | Chapitre 3 par défaut | Ré♯4 | +1 | ×1,0595 |
| Sol4 · 67 | Chapitre 4 par défaut | Fa♯4 | +1 | ×1,0595 |
| Do6 · 84 | Chapitres 2 et 3 | Do5 | +12 | ×2 |
| Do7 · 96 | Anatomie et Observatoire, chapitre 3 | Do5 | +24 | ×4 |

**Le chapitre Vibration transpose ses trois exemples.** Le sélecteur du chapitre 3 ajoute la note courante aux cinq propositions. Le [passage d’Anatomie au chapitre 1](../../src/components/PianoLab.tsx#L187) reprend le registre choisi. Le MIDI peut envoyer d’autres hauteurs, dont Do3 directement. Trois boutons de registre ne garantissent donc ni trois enregistrements à hauteur propre, ni trois prises des cordages affichés.

**Calcul.** Pour une demande MIDI entière, Tone part de la hauteur chargée la plus proche. Un écart *n* donne une vitesse de 2<sup>n/12</sup> et une durée de fichier divisée par cette valeur avant relâchement. Cela revient à lire environ 76,1 s pour La0 et 9,3 s pour La5 si l’on va jusqu’au bout du fichier, en conservant également l’écart d’accord de la prise. Les décalages −27 et +9 du tableau de décision supposent les neuf fichiers de V1. La V2 actuelle ne demande jamais ces hauteurs. Avec sa seule carte Do4, un appel naïf à La0, Do3 ou La5 serait transposé de −39, −12 ou +21 demi-tons.

### V1 et V2 · Ce qui est réutilisable

| Fonction | V1 | V2.8.4 | Décision |
| --- | --- | --- | --- |
| Exploration de l’instrument | [Anatomie et Observatoire](../../src/components/anatomy/useAnatomy.ts#L59) jouent trois repères sur le même moteur pour le droit et le queue. Le surlignage passe au chevalet à 330 ms, puis à la table à 680 ms. Après démarrage, demande de relâchement à 660 ms en ignorant la pédale forte, pour les notes amorties. | [Observer et Anatomie](../../studies/piano-v2/visit.ts#L625) proposent le Do4 à vitesse réelle. Une vue éclatée se réassemble avant frappe. Les calques, la caméra et les finitions A/B/C ne changent pas le timbre. | Conserver l’attente du remontage. Les délais V1 servent le récit visuel. Ils ne mesurent pas la propagation dans le bois. |
| Démonstration | [Jouer, rejouer, pas à pas](../../src/lib/mechanics/useActionPlayback.ts#L93). Démo complète de 1 450 ms à ×1. À la phase 0,44, attaque vers 638 ms. À 0,93, relâchement demandé vers 1 349 ms. Les [vitesses](../../src/components/SettingsPanel.tsx#L184) ×0,5 et ×0,25 étirent le geste. | [Le geste](../../studies/piano-v2/clock.ts#L228) dilate les phases différemment. Tenue manuelle, pause, reprise, pas à pas, retour et ralenti. Le Do4 reste à vitesse de lecture normale. | Retenir les événements de la mécanique V2. Un paramètre de phase identique ne garantit pas la même durée. |
| Déplacement dans la leçon | Un franchissement avant de la frappe au curseur peut faire sonner la note. | [Après la frappe](../../studies/piano-v2/visit.ts#L490) déplace le regard en conservant le geste. Le [curseur continu](../../studies/piano-v2/Controls.tsx#L944) est silencieux. Une avancée explicite sur la frappe depuis l’amont peut jouer le Do4. | Ne pas relancer une attaque sur un changement de vue, une sélection ou un déplacement continu. |
| Étouffement et forte | [Chapitre 3 et CC64](../../src/lib/audio/audioEngine.ts#L84). Le relâchement des voix amorties attend la fin de la tenue. À partir de MIDI 89, fin naturelle du fichier selon la [convention V1](../../src/types/piano.ts#L75). | [Pourquoi le son persiste-t-il ?](../../studies/piano-v2/Sustain.tsx) rend la touche et la pédale indépendantes. [L’horloge V2](../../studies/piano-v2/clock.ts#L75) pilote le retour du seul étouffoir du Do4 et la libération sonore. | Garder une seule autorité sur la durée. Actionner aussi le verrou de pédale du moteur V1 risquerait de retenir deux fois la note. |
| Douce | Au [chapitre 4](../../src/lib/mechanics/kinematics.ts#L72), translation de la mécanique du piano à queue, marteaux rapprochés au droit. [Même filtre audio](../../src/lib/audio/audioEngine.ts#L91) pour les deux, de 18 kHz à 3,2 kHz en 60 ms, y compris sur une queue de son présente. | Aucune écoute de pédale douce. | Garder la distinction mécanique. Un filtre commun ne démontre ni la zone du feutre, ni le nombre de cordes touchées. |
| Registres et répétition | Le chapitre 2 utilise les transpositions ci-dessus. Le chapitre 4 [conditionne la reprise](../../src/lib/mechanics/useActionPlayback.ts#L94) au réarmement, avec le piano à queue comme référence en double vue. | [Du grave à l’aigu et La répétition](../../studies/piano-v2/Controls.tsx#L199) sont silencieux. Le cinquième parcours permet l’échec et compte les impacts. | Ne pas sonoriser une tentative manquée. Conserver les scénarios à 1, 2 et 2 impacts. |
| Nuance, gain, coupure | [Démo et Anatomie](../../src/lib/audio/audioEngine.ts#L63) à 0,75. Volume initial 85 %, réglable, muet et [préférences persistées](../../src/lib/preferences.ts#L38). | [Do4 à 0,72](../../studies/piano-v2/clock.ts#L194), interrupteur sonore et lien `son=0`. Pas de commande de nuance. | Séparer le niveau de sortie, l’intensité du geste et la couleur acoustique. |
| MIDI | [Connexion explicite](../../src/components/PianoLab.tsx#L62). [Messages](../../src/lib/audio/midiMessage.ts) Note On, Note Off, Note On à zéro et CC64 binaire dès 64. La vélocité positive divisée par 127 module le niveau. [Ports et canaux](../../src/lib/audio/useMidi.ts#L61) suivis séparément. | Aucun accès MIDI. | Laisser en réserve. Conserver le geste entièrement accessible sans périphérique. |

En V1, les messages MIDI sont appliqués en mode mécanique. Ils peuvent produire plusieurs voix, tandis qu’[une seule animation suit la dernière note](../../src/lib/mechanics/useActionPlayback.ts#L149). Note On rejoint directement la frappe. Note Off demande le relâchement avant la fin des 200 ms de retour visuel, sous réserve de la pédale et de la présence du feutre. La synchronisation de la démonstration automatique ne s’étend donc pas à l’identique au jeu MIDI.

**Deux cas à contrôler si l’on réutilise la V1.** Passer de Mécanique à Anatomie par l’onglet [arrête les voix](../../src/components/PianoLab.tsx#L193) sans [réinitialiser les pédales comme un changement de chapitre](../../src/store/usePianoStore.ts#L91). Le filtre de la douce peut alors rester engagé pour les repères d’Anatomie. Une levée de CC64 reçue pendant cette vue risque aussi de ne pas être répercutée au retour. Ces deux cas sont déduits du code. Ils restent à reproduire au clavier et avec un périphérique.

**Commandes sans périphérique.** En V1, [Espace est réaffectable](../../src/lib/preferences.ts#L42). Les [réglages](../../src/components/SettingsPanel.tsx#L163) séparent volume, coupure et vitesse. En V2, [Espace, K et les pas de lecture](../../studies/piano-v2/Sheet.tsx#L155) complètent les boutons. Espace joue ou suspend le geste hors parcours de pédale. La [fiche des trois pédales](../../studies/piano-v2/Sheet.tsx#L350) explique la tonale et la douce. Seule la forte se manipule, dans le troisième parcours. Aucune des deux versions ne rend la pédale tonale jouable.

## La chronologie du Do4

**Trois origines à garder distinctes.** Le temps du geste part de la descente de touche. La vibration illustrée prend l’impact pour origine. Le relevé du niveau numérique part de l’instant programmé pour la source audio. Le premier échantillon significatif du fichier et le son à l’oreille peuvent arriver ensuite. [Askenfelt et Jansson](https://www.speech.kth.se/music/5_lectures/askenflt/keybott.html) montrent pourquoi le fond de touche constitue un mauvais substitut au contact marteau-cordes.

| Événement du scénario automatique à ×1 | Depuis le départ | Depuis l’impact | Ce que V2 commande |
| --- | ---: | ---: | --- |
| Début du mouvement | 0 ms | −86 ms | Attendre la préparation audio et, si nécessaire, le remontage du piano. Le délai réseau précède ce temps. |
| Départ du feutre, pédale relevée | ≈41,9 ms | −44,1 ms | Libérer les cordes pendant la course. Aucun son. |
| Échappement | 84 ms | −2 ms | Le marteau poursuit son vol. Aucune attaque. |
| Frappe | 86 ms | 0 ms | Montrer le contact et demander une seule attaque à la vélocité 0,72. Le Do4 touche les trois cordes. |
| Rebond puis tenue | 111 puis 135 ms | +25 puis +49 ms | Éloigner le marteau. Garder l’étouffoir levé. Le rebond ne coupe pas la prise. |
| Début du retour | 550 ms | +464 ms | Le doigt se relève. Le trait du graphique indique cet événement. |
| Appui du feutre, pédale relevée | ≈634,3 ms | ≈+548,3 ms | L’étouffoir retrouve les cordes. Demander le fondu sonore. |
| Fin du geste | 690 ms | +604 ms | La queue du mixage peut rester audible. Avec pédale, le Do4 reste libre. |
| Fin de la tenue automatique avec pédale | ≈2 886 ms | ≈+2 800 ms | Relever la pédale de la démonstration. La tenue manuelle n’a pas cette minuterie. |

Les temps proviennent des [deux tables de lecture](../../studies/grand-key/playback.ts#L19), du [calcul de la repose](../../studies/piano-v2/regulation.ts#L52), du [test du contact](../../studies/piano-v2/regulation.test.ts#L31) et de [l’horloge active](../../studies/piano-v2/clock.ts#L320). Ces valeurs décrivent le réglage du scénario. À 60 images/s, les 2 ms entre échappement et frappe ne garantissent pas deux images distinctes. Le pas à pas et le ralenti rendent ces deux états observables. La [forme des feutres](../../studies/piano-v2/V284.md#contrôle-mécanique) ne produit pas de force mesurée ni de déformation qui piloterait le son.

- **À la lecture.** L’horloge force une pose à la frappe et au point de retour du feutre, même après un saut d’image. [La scène](../../studies/piano-v2/Stage.tsx#L389) la lit avant le dessin. L’appel au moteur et la soumission graphique ont une cause commune. Le navigateur n’en garantit pas la simultanéité à la sortie.
- **Au ralenti.** La frappe est programmée à 1 940 ms de lecture, le début du retour à 3 160 ms, la fin à 4 510 ms. La barre indique le temps simulé. Le MP3 conserve sa hauteur et continue de décroître à vitesse normale. Retarder le moment du fondu modifie donc la durée entendue. La comparaison de pédale revient à ×1.
- **En exploration.** La [lecture manuelle](../../studies/piano-v2/clock.ts#L280) laisse le doigt décider de la tenue. Une prise finie peut s’épuiser même si la touche reste enfoncée. Le mouvement des [cordes illustrées](../../studies/grand-key/oscillation.ts) s’efface au plus tard à quatre secondes. Les [états internes](../../studies/piano-v2/clock.ts#L78) décrivent la commande et la liberté de vibrer. Ils ne constituent pas un sonomètre.
- **À l’interruption.** Les [changements de parcours](../../studies/piano-v2/visit.ts#L415), [pertes de focus et onglets masqués](../../studies/piano-v2/app.tsx#L266) et contrôles d’annulation réduisent le risque d’attaque tardive. Une pause libère la voix. Reprendre après l’impact ne le rejoue pas. L’arrêt logique n’efface pas immédiatement une queue de réverbération.

### Ce que compare la pédale

| Touche stabilisée | Pédale forte | Feutre du Do4 | Après une frappe |
| --- | --- | --- | --- |
| Libre | Relevée | Posé | Fondu demandé au retour du feutre. |
| Tenue | Relevée | Levé par la touche | La prise continue sa décroissance. |
| Tenue | Enfoncée | Levé | Les courses ne s’ajoutent pas. Relever d’abord la pédale laisse la note libre. |
| Libre | Enfoncée | Levé par la pédale | Relâcher d’abord la touche prolonge la lecture. Relever ensuite la pédale demande le fondu. |

La [pédale seule](../../studies/piano-v2/clock.ts#L87) ne démarre aucune note et ne ressuscite pas une voix déjà libérée. La [touche et la pédale du piano en 3D](../../studies/piano-v2/gestures.ts#L124) doublent les boutons du panneau. Dans la [zone active](../../studies/piano-v2/app.tsx#L153), K maintient le Do4, Espace le tient ou le relâche, P bascule la pédale et Échap revient au repos hors grand écran. L’utilisateur peut désactiver les raccourcis à une lettre. Le réglage de mouvement réduit conserve les états et retire le curseur continu du graphique.

**Lecture du tracé existant.** Les [données V2.4.1](../../studies/piano-v2/envelope.json) proviennent de quatre lectures, sans, avec, avec, sans. La [sonde](../../studies/grand-key/sound-probe.mjs#L16) retient à chaque instant le maximum des valeurs absolues gauche et droite du mixage à 48 kHz. Le [calcul](../../studies/piano-v2/envelope.mjs#L32) agrège les énergies de blocs par fenêtres de 50 ms et par condition. Le niveau de 0 dB est celui de la fenêtre la plus forte, toutes prises confondues. Le plancher est fixé à −60 dB. Réverbération incluse. Le tracé est préenregistré et son curseur reste indicatif.

| Fenêtre après démarrage de la source | Sans pédale | Avec pédale | Interprétation |
| --- | ---: | ---: | --- |
| 0,05 à moins de 0,10 s | 0 dB | 0 dB | Attaques comparables sur cette échelle. |
| 0,55 à moins de 0,60 s | −16 dB | −11,8 dB | Premières différences marquées après la repose prévue. |
| 1,00 à moins de 1,05 s | −45,4 dB | −22 dB | Écart de 23,4 dB sur le signal traité. |
| 2,75 à moins de 2,80 s | ≤−60 dB | −29 dB | Le plancher regroupe les niveaux les plus faibles. La fin de la courbe précède le fondu de la seconde condition. |

**Ce que l’on peut conclure.** Le report de l’amortissement conserve davantage de niveau dans cette démonstration. La [résonance des autres cordes](https://pubmed.ncbi.nlm.nih.gov/17927438/) demande une observation distincte. Le tracé ne donne ni pression acoustique au fauteuil, ni amplitude du déplacement, ni taux de décroissance universel. Le fichier pourrait contenir des contributions de la caisse et d’autres cordes lors de la prise, impossibles à isoler ici. Aucune voix sympathique n’est calculée à partir des touches libres.

## Le chargement à la demande

### La chaîne actuelle

La V1 et la V2 partagent [le même moteur](../../src/lib/audio/audioEngine.ts#L23). Une action qui prépare le son importe Tone.js, tente d’activer le contexte, puis attend les fichiers et la réverbération. Les appels concurrents réutilisent les préparations en cours. Un jeton par note protège contre une attaque qui arriverait après son annulation. Le moteur libère une préparation défaillante et autorise un nouvel essai. Les [consignes de Tone.js](https://github.com/Tonejs/Tone.js/blob/15.1.22/README.md#starting-audio) justifient un démarrage demandé directement par l’utilisateur. Après une attente réseau, vérifier la reprise effective du contexte et proposer une relance explicite si nécessaire.

| Étage | Valeur ou mécanisme vérifié | Incidence sur la comparaison |
| --- | --- | --- |
| [Sampler 15.1.22](https://github.com/Tonejs/Tone.js/blob/15.1.22/Tone/instrument/Sampler.ts#L155-L222) | Voix par lecture, gain de vélocité, −9 dB dans le projet. Attaque d’enveloppe par défaut à zéro. Fondu de sortie réglé à 0,32 s avec [courbe exponentielle](https://github.com/Tonejs/Tone.js/blob/15.1.22/Tone/source/OneShotSource.ts#L161-L197). | Le gain joue sur le niveau. Il ne choisit pas de couche plus dure. Le fondu règle la sortie du lecteur. Le modèle cinématique traite l’impact comme un événement instantané. |
| [Réverbération](https://github.com/Tonejs/Tone.js/blob/15.1.22/Tone/effect/Reverb.ts#L110-L149) | Réponse impulsionnelle générée hors ligne à partir de bruit. Paramètres du projet `decay = 1,8 s`, `wet = 0,18`. | La queue du mixage dépend du traitement. Une nouvelle initialisation peut produire une autre réponse. Garder la même instance pour les deux conditions d’une comparaison. |
| Filtre puis gain principal | Passe-bas à 18 kHz au repos. La [bascule V2](../../studies/piano-v2/clock.ts#L216) impose 82 % à chaque changement alors que [le moteur démarre à 85 %](../../src/lib/audio/audioEngine.ts#L9). | À signal égal, réactiver le son change le gain nominal d’environ −0,31 dB, soit 20 log₁₀(82/85). C’est un écart calculé, à contrôler avant un essai d’égalité des niveaux. Aucun correctif dans cet audit. |

La démonstration V1 multiplie le niveau initial de la voix par 0,75, la V2 par 0,72. Ces coefficients n’augmentent pas la vitesse modélisée du marteau. Les [mesures de compression et de spectre](../../studies/piano-v2/V290-sources.md#du-geste-à-lattaque) motivent le report d’une commande de nuance tant que les couches ne sont pas identifiées. De même, le grave riche, la brillance d’un aigu, un étouffoir, une salle ou un instrument droit ne peuvent pas être déduits d’un simple changement de vitesse.

### Chargement et mémoire

**V1.** Les [neuf URL sont chargées ensemble](https://github.com/Tonejs/Tone.js/blob/15.1.22/Tone/core/context/ToneAudioBuffers.ts#L83-L96) à la création de l’échantillonneur. En production, le [service worker](../../src/components/ServiceWorker.tsx) peut aussi [mettre les fichiers et les modules en cache à l’installation](../../public/sw.js#L20). Précharger les octets et créer un contexte audio sont deux opérations différentes.

**V2.** Le [build autonome](../../studies/piano-v2/build.mjs#L44) remplace la carte par Do4, limite les [exports de Tone.js](../../studies/piano-v2/do4-runtime.ts) et copie seulement Do4. Le [contrôle des ressources](../../studies/piano-v2/artifact.mjs#L20) et la [recette](../../studies/piano-v2/smoke.mjs#L75) refusent même explicitement le chemin de Do3. Rendre un fichier disponible au serveur et l’envoyer au navigateur sont deux décisions séparées.

La [compilation conservée V2.8.4](../../studies/piano-v2/V284.md#validation-et-limites) porte l’identifiant `2317fa071c6c20ce`. Son module audio différé pèse 238 971 octets. La galerie seule demandait 361 520 octets de JavaScript au contrôle précédent. Le tableau compte des corps de fichiers sans en-tête réseau ni compression HTTP. Les lignes futures sont des estimations au périmètre JavaScript constant.

| Demande audio dans une page neuve | MP3 en octets | Module audio + MP3, octets | Données PCM stéréo à 48 kHz, ordre de grandeur |
| --- | ---: | ---: | ---: |
| Aucune, galerie ou manipulation silencieuse | 0 | 0 | 0 |
| Do4 seul, visite actuelle | 78 718 | 317 689 | 5,93 Mio |
| Do3 seul, option étudiée | 78 036 | 317 007 | 5,86 Mio |
| Do3 puis Do4, ou les deux dès la première demande | 156 754 | 395 725 | 11,79 Mio |
| Neuf notes du manifeste V1 | 659 736 | Module V1 non chiffré ici | 51,05 Mio |

Le [chargeur de Tone](https://github.com/Tonejs/Tone.js/blob/15.1.22/Tone/core/context/ToneAudioBuffer.ts#L374-L390) lit la réponse complète et demande le décodage. [Web Audio](https://www.w3.org/TR/2021/REC-webaudio-20210617/#AudioBuffer) expose des échantillons PCM flottants de 32 bits par canal. Le [décodage](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/decodeAudioData) rééchantillonne à la fréquence du contexte. Estimation en octets = durée utile × 48 000 × 2 × 4, hors graphe, réponse de réverbération, copies et allocations du décodeur. À 44,1 kHz, l’ensemble représente environ 46,90 Mio. Aucune mémoire vive n’a été mesurée pendant cet audit.

### Arbitrage technique

Tone.js s’appuie déjà sur Web Audio. La question est de savoir qui gère les fichiers, les voix et leur fin.

| Possibilité | Avantage | Risque | Avis |
| --- | --- | --- | --- |
| Ajouter C3 à la carte C4 actuelle | Faible modification apparente | Les deux fichiers sont préparés d’emblée. Un Do3 indisponible peut bloquer le Do4. Le voisin disponible peut sonner à sa place. | Écarter. |
| **Conserver Tone et charger chaque prise à sa première demande** | Réemploi du timbre de référence, du mixage et des commandes d’arrêt | Le contrat actuel ne connaît que la préparation globale. Il faut refuser les hauteurs absentes avant tout appel au Sampler. | **Préférer pour V2.9.1**, dans le périmètre V2 uniquement. |
| Piloter directement [AudioBufferSourceNode](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode) et GainNode | Identité explicite du tampon et de la vitesse, contrôle fin des instants. Réutilisation du tampon avec une nouvelle source par lecture. | Il faut reprendre enveloppe, mixage, annulations, erreurs et instrumentation. Basculer le Do4 invaliderait la comparabilité du relevé existant sans nouvelle mesure. | À étudier seulement si un besoin précis le justifie. Aucun gain mesuré ici. |

**Contrat recommandé.** Un contexte et un mixage pour la visite. À chaque demande explicite, vérifier la correspondance exacte entre note, fichier et licence. Mutualiser la préparation en cours par hauteur, y compris les clics rapprochés. Séparer la disponibilité de la prise de l’autorisation de jouer. Invalider l’intention précédente en cas de sortie, erreur, coupure ou changement de note. Une réponse réseau tardive peut alimenter le cache sans déclencher d’attaque. Une prise manquante doit laisser le Do4 utilisable et l’explication lisible sans son. Une page qui a déjà entendu Do4 ne doit réclamer que les 78 036 octets de Do3 au premier essai de celui-ci.

La [préproduction locale](../../studies/piano-v2/serve.mjs#L18) sert en `no-store`. Réutiliser un tampon au sein d’une page n’implique aucune persistance après actualisation. L’arbitrage du cache hors ligne reste en V2.10.

## Décisions à prendre avant de développer

| Étape du plan | Périmètre recommandé | Critère qui tranche |
| --- | --- | --- |
| **2.9.1 · Trois registres** | Soit un exemple individuel de Do3 avec sa provenance visible, soit le report de l’écoute si l’objectif exige les trois timbres. Aucun changement de notes ni transposition automatique. | La personne peut dire quel piano elle entend, expliquer le rapport 1 à 32 sans le son et distinguer l’illustration d’une mesure. Une demande de Do3 charge uniquement C3 à vitesse 1. |
| **2.9.2 · Forte** | D’abord représenter la levée collective des seuls étouffoirs présents. Garder Do4 et la même attaque pour les deux durées. | Quatre états et deux ordres corrects, pédale seule silencieuse, aigu sans feutre inchangé. Pour démontrer le couplage, exiger une prise ou un modèle où la contribution des autres cordes est isolable, comme dans [l’expérience de Lehtonen et coll.](../../studies/piano-v2/V290-sources.md#pédales-et-rayonnement). |
| **2.9.3 · Douce** | Montrer décalage, bande de feutre et cordes réellement atteintes dans le modèle choisi. Faire valider les positions avant de sonoriser. | Une basse à corde unique reste frappée. Sur un groupe, documenter quelles cordes sont frappées. N’ajouter une comparaison sonore qu’avec prises appariées ou simulation identifiée. |
| **2.9.4 · Rayonnement** | Conserver le trajet chevalet de table → table → air. Mettre un schéma à côté d’une [mesure publiée et située](../../studies/piano-v2/V290-sources.md#pédales-et-rayonnement). | Identifier piano, excitation, fréquence, grandeur, unités, point d’écoute et position du couvercle. Comparer les positions seulement à conditions contrôlées. Aucune carte vibratoire déduite d’un MP3 stéréo. |

### Recette à prévoir sur secteur

1. **Identité des fichiers.** Vérifier les noms, octets, empreintes et crédits de chaque note admise. Refuser toute lecture de secours à une autre hauteur. Vérifier séparément les droits et la provenance si de nouvelles prises sont proposées.
2. **Coût à la demande.** Partir d’un profil vierge. Ouvrir la galerie puis chaque lien direct, en mode muet et en mode sonore. Avant intention sonore, zéro demande de MP3 ou de module Tone. Comparer les ordres Do4 puis Do3 et Do3 puis Do4, à froid et à chaud. Rejouer trente cycles dans une page et rechercher l’accumulation de contextes, tampons, voix ou écouteurs. Contrôler l’absence de requête C3 sur les parcours historiques.
3. **Synchronisation.** Journaliser le geste, la pose rendue, l’appel d’attaque, l’instant programmé et le premier signal numérique. Distinguer l’horloge d’animation de [celle de Web Audio](https://www.w3.org/TR/2021/REC-webaudio-20210617/#dom-baseaudiocontext-currenttime). Utiliser [getOutputTimestamp](https://www.w3.org/TR/2021/REC-webaudio-20210617/#dom-audiocontext-getoutputtimestamp) quand disponible pour rapprocher les horloges. Ce rapprochement ne mesure ni le délai acoustique au casque ni l’apparition physique à l’écran. Relever médiane et p95 séparément à froid et à chaud.
4. **Égalité d’attaque.** Comparer fichier, vitesse, vélocité, gain, filtre et même réverbération, y compris après muet puis réactivation. Contrôler les fenêtres avant la repose et la décroissance après. Ne pas exiger une extinction numérique à l’instant mécanique. Refaire le relevé si le mixage, le fichier, le calendrier ou la sonde change.
5. **Interruptions et accès.** Tester frappe rapide, changement de parcours en pleine préparation, perte de focus, onglet masqué, erreur réseau, reprise, silence, clavier, tactile, mouvement réduit et repli sans WebGL. Vérifier l’absence de son tardif, de départ au survol, d’attaque en double ou de note bloquée. Annoncer « indisponible » et permettre de réessayer sans bloquer la leçon. Évaluer les haut-parleurs réels avant toute promesse d’audibilité du grave.

### Périmètre de la vérification

Vérifications documentaires sur la branche locale `codex/piano-v2-9-0`. Lecture des sources V1/V2, du verrou de dépendances, du paquet Tone 15.1.22 installé, des en-têtes des neuf MP3, de la compilation conservée et des données de niveau existantes. Comparaison des objets Git par `git ls-tree` et `git hash-object` avec l’inventaire distant au commit `efd8296`, sans récupérer de média. La licence, le README et les cinq fichiers sources de Tone cités dans le rapport ont les mêmes identifiants Git que la [version 15.1.22](https://github.com/Tonejs/Tone.js/tree/15.1.22) du projet amont. L’ancienne analyse de hauteur et les courbes de pédale sont reprises avec leur protocole. Les valeurs de transposition, de gain et de mémoire sont calculées.

**Couverture déjà présente.** En V1, [chargement des neuf sons](../../e2e/app.spec.ts#L65), [Anatomie](../../e2e/anatomy.spec.ts#L191), [hors ligne](../../e2e/pwa.spec.ts#L41) et [messages MIDI](../../src/lib/audio/midiMessage.test.ts). En V2, [horloge et interruptions](../../studies/piano-v2/clock.test.ts), [contacts](../../studies/piano-v2/regulation.test.ts), [source et signal](../../studies/piano-v2/sync.mjs#L160), [pédale](../../studies/piano-v2/pedal-check.mjs) et [cinq liens directs](../../studies/piano-v2/smoke.mjs#L276). La [revue V2.8.4](../../studies/piano-v2/V284.md#validation-et-limites) rend compte de 230 tests passés et de la compilation sur secteur.

**Limites de cette revue.** Mac sur batterie. Aucune nouvelle exécution des essais audio ou navigateur, des tests ou de la compilation. Aucune mesure de performance supplémentaire. Aucune écoute critique ni mesure de latence physique. Les écarts repérés dans le code restent à reproduire sur secteur. Aucun média téléchargé, généré ou ajouté. Aucun serveur requis pour lire le rapport.
