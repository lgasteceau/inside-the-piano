# Inside the Piano · Audit transversal V2.6.4

**Avis de revue · Conserver la V2 comme laboratoire du piano à queue. Préparer une préproduction séparée, sans remplacer la V1.** L’expérience la plus convaincante consiste à tenir le Do4, relâcher partiellement la touche et tenter une deuxième attaque. Le visiteur peut échouer, voir pourquoi et revenir exactement au geste initial. En revanche, la promesse historique de comparer deux instruments, le bilinguisme et le fonctionnement hors ligne restent propres à la V1.

[Observer](http://127.0.0.1:5698/) · [Anatomie](http://127.0.0.1:5698/?mode=anatomie) · [Galerie](http://127.0.0.1:5698/?mode=comprendre&visite=premiere) · [Retour partiel](http://127.0.0.1:5698/?mode=comprendre&parcours=geste&phase=retour&plan=detail&detail=escape) · [Recommandations V2.7](#priorités-v27)

### Décision en une minute

| Question de revue | Conclusion |
|---|---|
| Que conserver ? | La grille adaptative, les trois modes, les cinq expériences et le retour à la même pose. Les parcours vont de 8 à 9/10 sur le queue. |
| Que corriger d’abord ? | Les raccourcis à une lettre actifs hors de la scène, le manque d’équivalent sans 3D pour la répétition et l’absence de contrôle de construction V2 dans la CI. |
| Où optimiser ? | La galerie demande déjà 1 479 Kio de JavaScript. Le poste de test tient 60 images/s sur les trois rotations mesurées. Priorité au chargement, puis aux appareils réels. |
| Que décider avant une migration ? | Maintien d’une V1 comparative ou retour du piano droit, du bilinguisme et d’un contrat hors ligne. La V2 actuelle ne reprend pas ces usages. |
| Une fuite mémoire est-elle établie ? | Non. Le scénario alarmant retenait des références de test. La croissance résiduelle après chauffe mérite un essai prolongé. |

[Inventaire](#tableau-fonctionnel-v1-et-v2) · [Expériences](#revue-des-expériences) · [Réalité physique](#réalisme-acoustique-et-références) · [Accessibilité](#ergonomie-direction-artistique-et-accessibilité) · [Mesures](#performance-mesurée) · [Diffusion](#seo-pwa-et-préproduction)

## Périmètre et preuves

- **Code**. V1 sur [main 5f70e06](https://github.com/lgasteceau/inside-the-piano/tree/5f70e06187dccb3efb5756432ef9a8749a36cc47). V2 sur [f26c1c1](https://github.com/lgasteceau/inside-the-piano/tree/f26c1c1ada32d7077932a71155c1e98f8252e932/studies/piano-v2), branche locale d’audit. Diff vide sur `src`, `public`, `e2e`, `package.json` et `next.config.mjs`. Lancer Next sur cette branche sert toujours la V1. Le produit V2 étudié ici est le build Vite local sur 5698.
- **V1**. Relecture des composants, du moteur, des tests et des [observations navigateur antérieures au même SHA](audit-v1-v2-6.md). La V1 n’a pas été redémarrée. Les scénarios Playwright Next décrivent la couverture prévue, sans nouveau verdict E2E V1. Aucun comparatif de débit entre ces deux applications.
- **Mesures**. Chrome 154.0.8037.99 sans fenêtre, profils temporaires isolés, Apple M5, ANGLE Metal, WebGL 2, échelle 1×. Pages locales, sans bridage réseau. Surfaces tactiles simulées. Les contrôles de cette session ne produisent aucun média.
- **Jugements**. Notes d’expert sur 10, à lire selon la fonction visée. 9 signifie très convaincant dans le périmètre, 7 utilisable avec réserves, 5 incomplet, 0 à 3 absent ou bloquant pour une diffusion publique. Aucun score n’est une mesure de satisfaction ou de conformité. Une moyenne masquerait les prérequis de mise en ligne.

## Tableau fonctionnel V1 et V2

Le tableau couvre les fonctionnalités utilisateur, les services de diffusion et les vérifications repérés dans les deux arbres. « Perdu » signifie indisponible dans l’étude autonome. Le code V1 demeure dans le dépôt. Les variantes d’un même contrôle sont regroupées.

### Structure et instruments

| Fonction | V1 | V2.6.4 | Bilan |
|---|---|---|---|
| Première visite | Mécanique, L’impulsion, Do4 | Observer, piano ouvert. Accueil à cinq questions dans Comprendre | Refondu, meilleure entrée visuelle |
| Orientation | Anatomie et Mécanique | Observer, Anatomie, Comprendre toujours identifiables | Amélioré |
| Choix pédagogique | Quatre chapitres, précédent et suivant | Cinq parcours libres, galerie, menu compact, rappel depuis le pied | Enrichi, plus de paire précédent/suivant entre chapitres |
| Premier plan pédagogique | Textes et différences queue/droit | Question, geste, légendes, fiches, essai et rappels selon la leçon | Amélioré sur le queue, comparaison perdue |
| Instruments | Piano à queue et piano droit | Un petit queue procédural, modèle D du projet | **Droit perdu** |
| Comparaison | Deux silhouettes à échelle commune, deux mécaniques dès 860 px, bascule sous ce seuil | Une scène principale, coupes et détails associés | Comparaison interinstrument perdue |
| Continuité | Note, phase et correspondance des pièces lors du changement de piano | Phase, caméra et choix de leçon entre modes selon le trajet | Continuité adaptée, homologie perdue |
| Langues | FR/EN, choix du navigateur, préférence et routes localisées | FR uniquement | Perdu |
| Lien ciblé | Routes de langue, contexte surtout en session | Paramètres de parcours, phase, lecture, vue, préparation et commande de partage | Amélioré |
| Historique | Navigation de l’application Next | `replaceState` réécrit l’adresse. Les retours pédagogiques sont internes | Le bouton Précédent ne rejoue pas chaque manipulation |
| Reprise | Préférences locales, état partagé dans la séance | Dernier parcours et champs sélectionnés en stockage local. Les liens directs priment | Amélioré pour la reprise, partiel pour les réglages |

Preuves · [PianoLab](../../src/components/PianoLab.tsx), [PianoBoard](../../src/components/PianoBoard.tsx), [état V1](../../src/store/usePianoStore.ts), [modes V2](../../studies/piano-v2/app.tsx), [visite](../../studies/piano-v2/visit.ts), [reprise](../../studies/piano-v2/discovery.ts), [galerie](../../studies/piano-v2/Catalogue.tsx).

### Explorer et démonter

| Fonction | V1 | V2.6.4 | Bilan |
|---|---|---|---|
| Présentations | Curseur continu de 0 à 100 %, arrêts 0, 25, 100 | Fermé, Ouvert, Démonté, Éclaté, transitions | Noms plus explicites, réglage continu perdu |
| Caméra | Trois quarts, profil, dessus, rotation, déplacement, zoom, reset | Trois angles, recadrage par pièce, caméra mémorisée, loupe et points de détail | Amélioré |
| Vue étendue | Observatoire partagé, entrée par instrument, F, sortie et conservation des réglages | Grande vue dans les contextes compatibles, retour à la scène | Partiel, plus de bascule entre deux pianos |
| Inventaire | 21 identifiants, dont prop et panneaux propres à un instrument | 9 familles persistantes et fiches, sélection scène/liste | Plus lisible, granularité réduite |
| Meuble et ouverture | Coque, couvercle, béquille, panneaux spécifiques | Meuble et Couvercle | Regroupé, panneaux du droit absents |
| Structure | Cadre et renforts | Cadre en fonte et Chevilles | Chevilles explicites, renforts sans entrée autonome |
| Plan de cordes | Plan global, basses, médium, aigus | Cordes, trois constructions dans le parcours des registres | Étude enrichie, sélection par registre déplacée |
| Table et chevalets | Table, chevalets des basses et des aigus sélectionnables | Table d’harmonie et chemin du Do4 avec chevalet de table | Explication enrichie, deux chevalets non isolables séparément |
| Action | Clavier, action, marteaux, étouffoirs | Clavier et Mécanique indépendants, sous-pièces dans Comprendre | Partiel |
| Pédalier | Soutien, douce et support distincts | Pédales, fiche et geste de la pédale forte | Commande enrichie, inspection regroupée |
| Calques | Cinq systèmes, trois états, réinitialisation | Neuf familles, Visible, Translucide, Masquée, Tout afficher | Amélioré |
| Isolation et restauration | Isolation et contrepartie éventuelle sur l’autre instrument | Isolation réversible avec restauration des masques | Conservé sur un instrument |
| Repères et ciblage | Sélection, survol réglable, centrage | Repères facultatifs, clic scène et retour, cadrage conservé | Amélioré, option de survol non équivalente |
| Notes repères | La1, Do4, Do7 et trajet corde, chevalet, table | Écouter et situer Do4, détail du trajet dans Après la frappe | Trajet enrichi, deux notes sonores perdues |
| Transfert vers les leçons | L’impulsion sur la note choisie | Entrées selon la pièce, retour aux cordes, passerelle vers la répétition | Navigation enrichie, note imposée |

Preuves · [inventaire V1](../../src/components/anatomy/anatomy.ts), [Observatoire](../../src/components/anatomy/AnatomyLab.tsx), [interactions](../../src/components/anatomy/useAnatomy.ts), [atlas V2](../../studies/piano-v2/course.ts), [calques](../../studies/piano-v2/layers.ts), [commandes](../../studies/piano-v2/Controls.tsx).

### Mécanique, vibration et écoute

| Fonction | V1 | V2.6.4 | Bilan |
|---|---|---|---|
| Première frappe | Chapitre 1 sur Do4, sept arrêts, rebond intermédiaire | Huit phases dont Rebond, transmission et échappement distincts | Amélioré |
| Retour selon l’instrument | Marteau ascendant ou projeté vers l’avant, ressort et lanière du droit | Mécanique du queue uniquement | Spécificités du droit perdues |
| Inspection pédagogique | Vue d’ensemble, pièces, mécanisme et mesures | Fiches, repères, mesures, Mécanique, Coupe, Détail et En place | Redistribué |
| Lecture | Jouer, rejouer, curseur, pas à pas, vitesses 1, ½ et ¼ | Lecture, pause, tenue, relâchement, frise, réel et ralenti, temps simulé | Temps mieux expliqué, choix de vitesse réduit |
| Amplitude | Réaliste ou amplifiée | Amplification selon l’illustration, limites indiquées | Réglage global perdu |
| Propagation | Chapitre 2, corde, chevalet et table | Après la frappe, cinq étapes, position en 3D, table et air | Amélioré |
| Trois registres | La1, La2, Do6, hauteurs jouables. Seuils MIDI 40 et 54 propres à la V1 | La0, Do3, La5, plan Estonia-Minion, comparaison silencieuse | Base physique enrichie, écoute comparative perdue |
| Unissons et filage | Une, deux, trois cordes, matériau et fréquence | Longueurs communes, macro, cuivre et acier, âmes, diamètre, tension et masse linéique | Amélioré |
| Corde idéale | Relation expliquée dans les mesures | Masse modifiable, graphe et corde synchronisés à longueur et tension fixes | Amélioré |
| Localisation des notes | Trois repères d’anatomie | Clavier indicatif et piano annoté dans les registres | Enrichi, pas de clavier libre |
| Pédale forte | Chapitre 3, Mi4 par défaut, notes alternatives | Do4, quatre états, deux ordres de relâchement, pédale 3D, gros plan, comparaison | Amélioré sur Do4 |
| Aigu sans étouffoir | Cas Do7, convention MIDI ≥ 89 | Pas d’essai correspondant dans le parcours | Perdu |
| Résonance sympathique | Mouvement voisin illustratif, pas de calcul acoustique couplé | Délibérément exclue. Pas de levée collective démontrée | Illustration perdue, simulation absente des deux |
| Pédale douce | Chapitre 4, translation du queue et rapprochement des marteaux du droit, filtre audio | Pédales décrites, aucune commande douce | Perdu |
| Pédale centrale | Pas de commande autonome | Pas de commande autonome | Hors périmètre commun |
| Répétition | Sol4, retour conditionné par la phase et l’instrument | Do4, retour manipulable, essai trop tôt autorisé, comptage des impacts, relecture | Amélioré sur le queue, confrontation perdue |
| Comparaison des essais | État du réarmement et possibilité de rejouer | Trois situations, loupe, superposition, définitions, reprise depuis Le geste | Nouveau |
| Source sonore | Neuf MP3 Salamander Do3 à Do5, transposition, même timbre sur les deux instruments | Un Do4 local, vélocité 0,72, aucune transposition. Deux derniers parcours silencieux | Périmètre réduit et explicite |
| Synchronisation | Déclenchement commandé par la lecture et les entrées | Horloge liée à la frappe et au retour du feutre, maintien et arrêt lors des sorties | Amélioré pour le geste étudié |
| Mesure du signal | Pas de courbes appariées | Deux enveloppes numériques enregistrées au préalable | Nouveau |
| Entrées musicales | MIDI, port actif, activité, note, vélocité et CC64, une pose visuelle courante | Pas de MIDI exposé | Perdu |
| Mixage | Volume, silence, effet de la douce, enveloppe et réverbération | Son actif ou coupé, gain interne, arrêt et reprise sur erreur | Volume réglable et douce perdus |

Preuves · [chapitres et seuils](../../src/types/piano.ts), [inspecteur](../../src/components/LessonInspector.tsx), [cinématique](../../src/lib/mechanics/kinematics.ts), [lecture V1](../../src/lib/mechanics/useActionPlayback.ts), [audio commun](../../src/lib/audio/audioEngine.ts), [MIDI](../../src/lib/audio/useMidi.ts), [horloge V2](../../studies/piano-v2/clock.ts), [cordes](../../studies/registers/scale.ts), [répétition](../../studies/reprise/motion.ts).


### Ergonomie, accessibilité et produit

| Fonction | V1 | V2.6.4 | Bilan |
|---|---|---|---|
| Clavier | AZERTY/QWERTY, flèches rotation ou déplacement, réaffectation, réinitialisation | Flèches, déplacement, zoom, touches de mode et de jeu, navigation spatiale dans la galerie | Davantage d’actions directes, personnalisation perdue |
| Tactile | Orbite, zoom, déplacement et changements de piano | Manipulation caméra, frises, touche de répétition et pédale 3D | Enrichi |
| Mouvement réduit | Préférence système ou choix utilisateur, trajet anatomique statique | Système et réglages selon la vue, pas à pas, tracés fixes | Conservé avec variations entre leçons |
| Qualité | Ombres 1 024 ou 2 048, libellés de survol | Rendu adaptatif, loupe, repères, choix de grande vue selon le contexte | Réglage manuel d’ombres perdu |
| Aide | Réglages, raccourcis et inspecteur | Aide contextuelle, mesures, sources et partage | Amélioré hors personnalisation |
| Sans WebGL | Schémas interactifs pour les deux instruments | Vue fixe, fiches, coupes, solution partielle pour les deux derniers parcours | Régression de couverture |
| Présentation et droits | Crédits et données du dépôt | Vignettes issues du rendu, fiches de sources et crédits locaux | Enrichi, accès aux crédits à uniformiser |
| Référencement | Pages localisées, métadonnées, cartes sociales, données structurées, robots, sitemap | Coquille HTML française, titre mis à jour en JS, exclusion des robots | Non repris, cohérent pour une étude privée |
| Installation et réseau | Manifeste, icônes, service worker de production, catalogue de précache, tests hors ligne | Aucun manifeste ou service worker dans la page servie | Non repris |
| Validation | Next, Vitest, scénarios E2E application, anatomie, SEO et PWA | Vitest partagé et scripts de laboratoire indépendants de la chaîne Next | Couverture métier accrue, chaîne de livraison incomplète |

Preuves · [préférences V1](../../src/lib/preferences.ts), [réglages](../../src/components/SettingsPanel.tsx), [aide V2](../../studies/piano-v2/Sheet.tsx), [schéma](../../studies/piano-v2/Paper.tsx), [métadonnées](../../src/app/layout.tsx), [tests V1](../../e2e), [CI](../../.github/workflows/ci.yml).

## Revue des expériences

**Appréciations sur 10**. Les observations mesurées figurent dans les sections suivantes. Les notes évaluent l’apprentissage et la facilité d’usage dans le périmètre indiqué.

| Expérience | Note | Ce qui fonctionne | Limite et amélioration proposée |
|---|---:|---|---|
| [Observer](http://127.0.0.1:5698/) | 8 | Les quatre états rendent le volume lisible. Le repère conserve le point de vue lors du passage en Anatomie. | Un premier visiteur peut ignorer les repères et la galerie. Tester une brève invitation accessible, sans lecture automatique. |
| [Anatomie](http://127.0.0.1:5698/?mode=anatomie) | 8 | Neuf familles, réglages indépendants, restauration et entrées thématiques. | L’inventaire regroupe trop de pièces pour retrouver seul les deux chevalets et les étouffoirs. Ajouter des sous-repères dans les fiches. |
| [Comprendre](http://127.0.0.1:5698/?mode=comprendre&visite=premiere) | 9 | Entrées libres, ordre stable, galerie adaptée au conteneur, focus et reprise. | La numérotation suggère parfois un préalable. Tester l’ouverture directe du parcours 5 avec de nouveaux utilisateurs. |
| [1 · Le geste](http://127.0.0.1:5698/?mode=comprendre&parcours=geste) | 9 | La séparation échappement, vol, frappe et rebond rend l’action explicable. La coupe et les angles se complètent. | Les huit positions de la frise ne durent pas aussi longtemps. Garder « Temps simulé » découvrable et distinguer enfoncement, phase et temps. |
| [2 · Après la frappe](http://127.0.0.1:5698/?mode=comprendre&parcours=apres) | 8 | Rebond, trois cordes, chevalet de table, table et air, retour du feutre. La coupe et la localisation 3D se répondent. | Le dessin peut suggérer une onde calculée. Maintenir une mention courte de schématisation quand on agrandit la coupe. |
| [3 · Pédale forte](http://127.0.0.1:5698/?mode=comprendre&parcours=pedale) | 9 | Expérience causale convaincante, quatre états, deux ordres, écoute facultative et courbes comparables. | Un seul étouffoir animé. Distinguer visuellement levée collective, maintien et excitation sympathique avant d’étendre le modèle. |
| [4 · Du grave à l’aigu](http://127.0.0.1:5698/?mode=comprendre&parcours=registres) | 8 | Échelle commune puis macro, masse modifiable, localisation, 32 cycles contre un. | Le passage entre instruments de référence exige de l’attention. Le silence est défendable mais le changement de hauteur ne s’entend pas. |
| [5 · La répétition](http://127.0.0.1:5698/?mode=comprendre&parcours=repetition) | 9 | Le retour insuffisant reste possible. L’élève voit le bâton avant et après réarmement, peut répéter et compter les impacts. | Pas de comparaison au droit. Sans WebGL, le texte seul ne permet pas de faire l’expérience. |

**Anatomie, destination de chaque fiche**. Clavier ouvre le nez de touche, Mécanique le geste complet, Cordes les trois cordes du Do4, Table la table et l’air, Pédales la pédale forte. Cadre et Chevilles conduisent à la zone de frappe. Meuble et Couvercle reviennent au geste d’ensemble. Cette dernière paire apporte peu d’information sur le meuble lui-même. Les [renvois](../../studies/piano-v2/visit.ts) gagneraient à annoncer explicitement ce que l’on verra.

## Réalisme, acoustique et références

**Réalisme visuel et mécanique · 8/10.** Les matières différencient bois, métal, feutre et cuivre. Les coupes, la loupe et la position des organes rendent les contacts lisibles. Un dessin convaincant peut pourtant faire croire à un instrument relevé pièce par pièce. D est le nom interne du modèle de petit queue. La caisse prend le GB1K comme référence de proportions. La géométrie interne, les réglages et le plan de cordage ne constituent pas le relevé d’un même piano.

| Élément | Preuve disponible | Limite à conserver dans le discours |
|---|---|---|
| Échappement et réarmement | Le bâton quitte le rouleau avant la frappe. Au retour partiel, le levier soutient le marteau et le bâton peut repasser dessous. [Askenfelt et Jansson, fig. 2 et texte](https://www.speech.kth.se/music/5_lectures/askenflt/timing.html), [Yamaha](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism003.html), [contacts dans le code](../../studies/reprise/motion.ts). | Les poses sont calculées par géométrie. Ni vitesse du doigt, ni frottement, ni force réelle du ressort, ni probabilité de réussite. Une remontée donnée ne vaut pas pour tous les pianos. |
| Cotes du Do4 | Course 10,1 mm, départ marteau à 46 mm, départ de levée à 23 mm, échappement à 1,5 mm et attrape à 15 mm dans la [fiche](../../studies/piano-v2/Sheet.tsx). [Réglage](../../studies/piano-v2/regulation.ts) et [manuel Kawai](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf). | Les 4,02 mm à l’avant sont une conséquence du modèle de leviers. Ne pas les présenter comme un seuil de répétition. Réconcilier la pagination des éditions du manuel dans les deux fiches avant publication. |
| Cordes | Le [plan de Stulov, tableau 1](https://homes.ioc.ee/stulov/appl08.pdf#page=5) et les [constantes](../../studies/registers/scale.ts) donnent La0, Do3, La5, respectivement 1, 2 et 3 cordes de longueur 1 239,2, 1 007,4 et 208,3 mm. | Estonia-Minion distinct du D. Les deux fils de cuivre du La0 totalisent 3,70 mm de diamètres. Leur répartition est illustrative. Distinguer les changements de chevalet et de nombre de cordes. |
| Fréquence | En tempérament égal avec La4 à 440 Hz, La0 vaut 27,5 Hz et La5 880 Hz. Leur rapport vaut 32. L’expérience fixe 672 N et 208,3 mm, puis varie la masse linéique. [Dossier des hypothèses](sources-v2-5.md). | La corde idéale néglige la raideur, les conditions d’appui réelles, les écarts d’accord et l’inharmonicité. L’animation ralentie ne mesure aucune fréquence. |
| Table et air | Les schémas distinguent le chevalet de mécanique de l’appui sur la table. [Coupe](../../studies/piano-v2/SoundPath.tsx), [étude modale d’Ege, Boutillon et Rébillat](https://doi.org/10.1016/j.jsv.2012.10.012). | Les modes de la table et le champ rayonné ne sont pas simulés. Les cinq étapes sont un ordre de lecture, pas un temps de propagation. |
| Soutien | Le doigt et la pédale peuvent maintenir le feutre levé. [Lehtonen et al.](https://pubmed.ncbi.nlm.nih.gov/17927438/), [commande du Do4](../../studies/piano-v2/Sustain.tsx). | Le modèle de note ne calcule pas la décroissance de chaque partiel, les demi-pédales, la résonance des autres cordes ou l’effet de salle réel. |

Contrôle documentaire ciblé sur la fig. 2 et son commentaire, l’explication Yamaha, la disponibilité du manuel Kawai et les extraits indexés de Stulov. Le PDF de Stulov n’a pas pu être rouvert intégralement pendant cet audit. Les commentaires détaillés, les renvois Renner et le choix de cotes s’appuient aussi sur les dossiers [V2.3](sources-v2-3.md), [V2.5](sources-v2-5.md) et [V2.6](sources-v2-6.md). Prévoir une vérification des liens et une validation par un technicien sur un instrument identifié. La cohérence du code ne vaut pas validation expérimentale.

**Acoustique · 7/10 pour le démonstrateur Do4, 4/10 pour la diversité sonore de la V1.** La V1 synchronisait déjà l’attaque de démonstration avec la frappe. Le gain de V2 est la lecture conjointe de l’action, de l’étouffement et du niveau numérique. Le timbre dépend de l’échantillon Salamander, du filtre et de la réverbération du moteur commun. Il ne résulte pas de la géométrie affichée. Les neuf fichiers V1 ne représentent pas neuf instruments ni neuf dynamiques.

- L’[enveloppe conservée](../../studies/piano-v2/envelope.json) contient 56 valeurs par condition à 48 kHz, fenêtres de 50 ms, deux essais par condition et référence commune. Entre 1,00 et 1,05 s, −45,4 dB sans pédale et −22,0 dB avec, soit un écart de 23,4 dB sur ce signal. Le plancher de −60 dB est graphique. Ni mesure SPL ni entrée microphone. Les valeurs sont relues, pas réenregistrées.
- L’[horloge](../../studies/grand-key/playback.ts) place l’impact à 86 ms et le début du relâchement à 550 ms depuis le début du geste, donc à 464 ms depuis l’impact. Préciser cette origine dans la fiche qui indique simplement 550 ms. La remontée automatique de la pédale est programmée environ 2,8 s après la frappe.
- Les essais de pédale ont utilisé uniquement C4.mp3. La courbe avec pédale reste plus élevée dans la fenêtre contrôlée. Garder les parcours 4 et 5 silencieux tant qu’aucune comparaison sonore documentée n’est disponible. Vérifier la mention des [crédits audio](../../public/audio/salamander/credits.txt) dans la future distribution à un seul fichier.


## Ergonomie, direction artistique et accessibilité

**Direction artistique · 8,5/10.** Le papier clair, le bordeaux des actions, les titres en Source Serif et les valeurs en monospace séparent bien geste, explication et mesure. La grille permet de comparer cinq illustrations à poids égal. Sur téléphone, le fil vertical conserve l’ordre et la liberté de choix. Les gros plans de cuivre et de levier n’utilisent pas la même échelle que la mécanique entière. Ne pas déduire les tailles physiques des vignettes. Éviter une nouvelle rangée de commandes dans Observer.

**Ergonomie · 8/10.** Les trois modes et les liens contextuels évitent de repartir systématiquement du début. La variété des interfaces internes a un coût. Les étapes du chemin sonore, les choix de la pédale, les onglets des registres et la barre d’essai de répétition ne se pilotent pas tous de la même façon. Harmoniser en priorité l’emplacement de l’aide, du retour, du redémarrage et de la légende de mesure. Conserver les gestes propres à chaque expérience.

- Les [dix formats de galerie](../../studies/piano-v2/V264.md) ont été rejoués, de 1 440 × 900 à 320 × 650. À 799 px de fenêtre la liste est verticale, à 800 px l’accueil passe à la grille tandis que l’album plus étroit garde la liste. Focus préservé pendant l’aller-retour. Bas de la dernière carte à 859, 711 et 621 px sur PC 1 440, tablette 1 024 et mobile 320 respectivement.
- La fiche Cordes d’Anatomie porte le document à 803 px sur 1 366 × 768, à 810 px sur 1 024 × 768 et à 1 073 px sur 390 × 844. Ce défilement vertical est acceptable si sélection et commandes restent repérables. Vérifier la priorité des informations avec des élèves. À 320 × 650, le bouton d’essai depuis Retour partiel termine à 609,5 px. À 320 × 568, prévoir le défilement déjà décrit dans le bilan V2.6.4.
- Sur PC, les trois retours Répétition → Geste retrouvent dès la première image le même zoom de caméra (5 057,69 unités internes), la position, la cible et le tampon 869 × 526. Garder ce test lors de tout découpage du moteur.

**Accessibilité · 6/10, audit ciblé et non certification.** L’arbre d’accessibilité Chromium, les commandes natives, les dialogues et les raccourcis donnent une bonne base. Le défaut le plus actionnable est celui des raccourcis à une lettre.

| Vérification | Constat | Suite |
|---|---|---|
| Clavier et focus | Entrée, flèches, Début, Fin et Échap vérifiés dans la galerie. Fermeture au clavier et retour au déclencheur. Le lien du Geste récupère le focus. | Compléter par lecteur d’écran, ordre de lecture, annonces et zoom 200/400 %. |
| Raccourcis globaux | Sur Observer, avec le focus sur la marque, N ouvre Anatomie. L’écouteur est global. Aucun mécanisme de désactivation ou remappage trouvé. | Donner un interrupteur, un modificateur ou limiter au composant actif. Risque au regard du [critère WCAG 2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html). |
| Noms et cibles | Huit entrées en 1 440 et en 320, respectivement 215 et 194 contrôles selon les rôles sondés. Aucun nom vide relevé. Aucun bouton visible de moins de 24 px sur un axe dans les états initiaux. | Ce sondage ne couvre ni toutes les interactions du canevas, ni toutes les fenêtres secondaires. Vérifier les équivalents des gestes, les cibles contiguës et les [exceptions du critère 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html). |
| Contraste | Sur le fond de base #f7f2e7, encre 15,1:1, texte secondaire 6,1:1, bordeaux 6,7:1, or 5,6:1, traits fins 1,82:1. Calcul des variables CSS. | Les traits décoratifs ne constituent pas en eux-mêmes un échec. Contrôler les frontières nécessaires, le focus et les légendes sur la 3D avec les couleurs réellement compositées. |
| Mouvement | Pas à pas en mouvement réduit, absence de lecture automatique et explications utilisables en silence. | Vérifier les changements de préférence pendant la séance et les annonces répétées des régions dynamiques. |
| WebGL indisponible | En simulation à 390 × 844, Observer fixe, inventaire disponible, coupe dans les trois premiers parcours. Registres affiche une solution dégradée avec une erreur de création WebGL en console. Répétition ne propose qu’un texte et un retour. | Offrir au minimum les trois positions comparables et leurs légendes sans 3D. Ne pas tenter de créer un contexte connu indisponible. |
| Structure | Pas de H1 dans Observer. Les autres entrées sondées en ont un. L’étude de répétition inclut son propre arbre DOM encapsulé. | Vérifier les régions principales imbriquées, la lecture de la commande Do4 et des définitions avec VoiceOver et NVDA. |

Les rôles comptés sont bouton, curseur, lien, case à cocher, bouton radio et liste combinée. Les totaux cumulent les pages, sans dédoublonner les commandes communes. Les vérifications géométriques ne constituent pas une revue visuelle image par image. Aucun test utilisateur, lecteur d’écran, matériel MIDI, téléphone physique ou navigateur Safari/Firefox dans cette session.

## Performance mesurée

**Chargement · 5/10.** La galerie apparaît rapidement en local, mais demande le même JavaScript principal que l’instrument complet. Le [point d’entrée](../../studies/piano-v2/app.tsx) importe la scène dès le départ. Le serveur local envoie les ressources sans compression HTTP et sans stockage en cache. Ces résultats ne prédisent donc ni les octets d’un CDN ni les performances terrain.

| Entrée directe | Ressources Kio | JS Kio | Requêtes de ressources | Marqueur PC médian, ms | 320 × 650, ms |
|---|---:|---:|---:|---:|---:|
| Observer | 1 779 | 1 479 | 6 | 1 170 | 1 144 |
| Anatomie | 1 839 | 1 479 | 7 | 1 151 | 1 128 |
| Galerie | 1 823 | 1 479 | 10 | 69 | 68 |
| Le geste | 1 729 | 1 479 | 5 | 882 | 897 |
| Après la frappe | 1 729 | 1 479 | 5 | 847 | 856 |
| Pédale forte | 1 729 | 1 479 | 5 | 873 | 864 |
| Du grave à l’aigu | 1 764 | 1 502 | 7 | 363 | 367 |
| La répétition | 1 757 | 1 508 | 6 | 763 | 768 |

Méthode · Trois contextes frais par entrée PC, une observation mobile sur le même ordinateur. Somme de `encodedBodySize` pour les ressources présentes 500 ms après le marqueur, hors HTML et en-têtes. Aucun MP3 demandé à ce stade. Le marqueur correspond au signal de disponibilité de la scène, à la présence des cartes, du canevas des registres ou du bouton d’essai selon la vue. Ces marqueurs ne sont ni un LCP ni une mesure uniforme du premier dessin. L’écart entre 69 et 1 170 ms n’indique pas un rapport de vitesse sur mobile réel.

**Fluidité · 8/10 sur le poste testé.** Orbite programmée en 1 440 × 900, rendu normal à cadence écran, trois séries par vue, 15 images de chauffe et 60 soumises par série. La première mesure de chaque série est écartée, soit 177 intervalles par vue. Chronométrie GPU par EXT_disjoint_timer_query_webgl2, disponible sans disjonction signalée. Temps CPU limité à la section instrumentée du rendu. CPU et GPU se recouvrent, ils ne s’additionnent pas.

| Vue | Tampon | Images/s | Intervalle médian / p95, ms | GPU médian / p95, ms | CPU médian / p95, ms | Appels / triangles médians en rotation |
|---|---|---:|---:|---:|---:|---:|
| Observer ouvert | 1 108 × 676 | 60,0 | 16,7 / 17,5 | 4,65 / 8,07 | 2,50 / 2,80 | 383 / 1 403 443 |
| Geste, détail échappement | 869 × 526 | 60,0 | 16,7 / 17,3 | 3,68 / 9,74 | 0,70 / 0,90 | 148 / 167 239 |
| Pédale, piano entier | 855 × 544 | 60,0 | 16,7 / 17,3 | 3,90 / 7,54 | 2,60 / 3,10 | 386 / 1 404 703 |

Les tampons et la qualité des passes diffèrent. On ne peut pas attribuer un écart au seul contenu de la leçon. Le premier rendu d’Observer affiche 965 appels et 3 579 823 triangles, dont les passes auxiliaires. Compteur d’images inchangé pendant une seconde au repos dans les trois vues. Le contrôle de répétition ne relève pas de nouvel appel de dessin pendant 600 ms après stabilisation. Ce constat ne mesure pas l’énergie. Aucune raison de simplifier globalement les matières sur ce seul résultat. Mesurer d’abord les gestes continus, la haute densité de pixels et les GPU mobiles réels.

**Mémoire · 7/10, à prolonger.** Mesure via Chrome DevTools Protocol après collecte forcée, mouvement réduit. Le tas JS ne comprend pas toute la mémoire native ou vidéo.

- Cinq boucles Le geste → Répétition → Pédale → Registres → Après la frappe → Le geste. De 24,4 Mio au départ à 27,7 après une boucle puis 30,1 après cinq. De la première à la cinquième boucle, 433 nœuds et 397 écouteurs stables. Au retour, 107 géométries, 11 textures et un canevas. Une dérive lente du tas reste à caractériser.
- Sept boucles Geste/Répétition à partir de la page normale sans inspection, de 24,5 à 42,5 Mio, dont 40,3 après le premier cycle. Puis 438 nœuds et 383 écouteurs constants. En contrôle par coordonnées, 42,5 Mio après six boucles. Par le lien direct, 42,3 Mio et des références faibles libérées pour les six anciens boutons de retour.
- **Contre-épreuve**. Une première sonde atteignait 133,4 Mio en sept tours. Elle utilisait `waitForSelector`, qui renvoie des références d’éléments. Le phénomène disparaît avec `locator.waitFor()` et sans références d’éléments. Ne pas ouvrir un correctif applicatif sur ce premier chiffre. Conserver ce contre-test, prolonger à 30 cycles et distinguer le coût du premier chargement de la croissance résiduelle.

## SEO, PWA et préproduction

| Axe et note | Faits constatés | Conséquence |
|---|---|---|
| SEO public · 2/10 | La V1 fournit des métadonnées localisées, liens alternatifs, cartes sociales, données structurées, robots et sitemap. La [V2](../../studies/piano-v2/index.html) fournit un HTML français minimal, un titre mis à jour en JS et `noindex,nofollow`. | Bonne précaution pour le laboratoire. Avant diffusion, choisir des URL éditoriales et rendre la question et l’explication initiales côté serveur. Les paramètres de caméra ne doivent pas multiplier les pages indexables. |
| PWA · 1/10 | V1 dispose du [manifeste](../../src/app/manifest.ts), du [précache](../../src/app/pwa-precache.js/route.ts), du [worker](../../public/sw.js) et de [tests](../../e2e/pwa.spec.ts). Sur 5698, aucun lien de manifeste et zéro service worker enregistré dans le profil neuf. Rechargement hors ligne en échec. | Ne pas annoncer d’installation ou de mode hors ligne en V2. Arbitrer quels parcours et quel audio restent disponibles, vérifier la mise à jour et l’échec d’une ressource. |
| Préproduction · 4/10 | Étude Vite, serveur limité à 127.0.0.1, ressources principales à la racine, en-têtes no-store, prise en charge des requêtes partielles. Les chemins /audio et /credits et les ressources Vite supposent un hébergement adapté. | Ne pas copier le dossier sous un sous-chemin sans essai. Préférer une origine de recette séparée de la portée du worker V1. Garder l’environnement privé et non indexé. |
| Assurance qualité · 7/10 | Les tests de domaine couvrent les deux générations. Le [workflow](../../.github/workflows/ci.yml) exclut les poussées des branches d’étude et construit Next. Le [tsconfig racine](../../tsconfig.json) ne suffit pas pour l’étude. | Un build Next réussi ne valide pas la V2. Ajouter un contrôle Vite explicite, les compilations dédiées et des tests d’interface sans production de médias. |

**Points opérationnels**. Le serveur d’étude assure une démonstration locale. Ne pas reprendre tel quel son contrat de cache en préproduction. Vérifier compression, durée de cache des ressources hachées, versionnement du HTML, accès direct aux liens profonds, type des fichiers, réponse partielle sur C4, politique d’origine et retour à la version précédente. L’exclusion des robots ne remplace pas un contrôle d’accès. Préserver la V1 et ses données locales. L’index principal des [notes de l’étude](../../studies/piano-v2/README.md) commence encore par V2.5.3 et plusieurs anciens ports. Ajouter un point d’entrée documentaire unique lors de la prochaine itération.

## Priorités V2.7

**Proposition de périmètre**. Une version de consolidation avant tout sixième parcours. Décider d’abord si la V2 restera un laboratoire dédié au queue ou si elle doit remplacer la V1. Dans le second cas, la comparaison au droit et la conservation des usages en deux langues deviennent des conditions de bascule.

| Rang | Risque | Action proposée | Critère de sortie proposé |
|---|---|---|---|
| P0 avant préproduction | Valider le mauvais produit | Construire la vraie entrée V2 dans un contrôle dédié et définir une origine de recette séparée | Environnement identifié par version, cinq liens directs ouverts dans des profils neufs, crédits et Do4 accessibles, V1 inchangée, retour arrière vérifié |
| P0 avant diffusion | Raccourcis globaux et parcours excluant les utilisateurs sans 3D | Choix de désactivation ou portée du focus. Comparaison textuelle ou schématique des trois reprises sans WebGL | Navigation intégrale au clavier avec raccourcis désactivés, contrôle au lecteur d’écran et comparaison des résultats sans WebGL |
| P1 | Chargement avant intention, appareils modestes | Découpler l’accueil des imports 3D, vérifier le chargement à la demande du moteur et de Tone | Sur la galerie, aucun moteur de rendu requis avant le choix. Viser une baisse de moitié du JS initial selon la même méthode et contrôler aussi le délai du premier geste |
| P1 | Limites de mesures et de simulation mal comprises | Unifier les mentions « mesuré », « calculé » et « schématique ». Préciser le zéro des temps et la référence d’instrument. Relecture technique | Un visiteur peut distinguer le niveau du fichier, le mouvement illustré et les dimensions des cordes. Un technicien valide les contacts et les renvois aux figures |
| P1 | Régression de fluidité ou mémoire | Recette sur mobile réel, Safari et Firefox, test de 30 cycles après chauffe avec contrôles sans références retenues | Chiffrer p95, pics de mémoire, contextes et activité au repos. Investiguer toute progression reproductible des compteurs ou toute perte de contexte |
| P1 | Dette de migration | Documenter routes, langues, reprise, stockage et stratégie hors ligne. Séparer pages publiques et états personnels | Sans duplication des URL de manipulation, routes FR/EN et reprise testées ou périmètre FR explicitement assumé. Contrat hors ligne accepté ou report affiché |
| P2, après arbitrage | Perte de la promesse comparative | Prototyper le même Do4 sur droit, à phase et échelle communes, avec ressort, lanière et correspondances. Tester la même remontée | Une action commune conserve note et phase. La différence de trajet et de réarmement est observable et sourcée, sans dupliquer tout le meuble d’emblée |
| P2, séparément | Dispersion du programme | Classer pédale douce, levée collective, extrême aigu, nouvelles notes et MIDI selon les usages réels | Un besoin d’apprentissage et une preuve par extension. Aucun nouveau timbre ou transfert acoustique sans matériel adapté |

**Ordre de revue recommandé**. Essayer d’abord la carte 5, puis reprendre depuis le retour partiel de la carte 1. Comparer les ordres de relâchement sur la carte 3 sans son. Enfin, passer des mesures des registres à la fiche Cordes du D. Demander à l’utilisateur de nommer l’instrument mesuré, l’origine du son et ce qui permet la seconde frappe. Les réponses permettront de choisir entre mieux expliquer les cinq leçons et élargir le périmètre.

## Journal de vérification

- Vitest, 208 tests sur 23 fichiers. Vérification TypeScript sans génération de fichiers à la racine, dans `studies/piano-v2` et dans `studies/reprise`. Lint global sur 349 fichiers, aucune erreur signalée, 123 avertissements et 102 informations. Ne pas confondre ce décompte global avec le lint ciblé de l’itération précédente.
- Sur le serveur V2.6.4 déjà en place, [galerie](../../studies/piano-v2/gallery-check.mjs) et [répétition](../../studies/piano-v2/repetition-check.mjs) exécutées telles quelles. Contrôles de [navigation](../../studies/piano-v2/navigation-check.mjs), de [pédale](../../studies/piano-v2/pedal-check.mjs) et du [trajet sonore](../../studies/piano-v2/trail-check.mjs) exécutés en mémoire après neutralisation des écritures, sans suppression des assertions. Les trois contrôles aboutissent. Les scénarios de pédale et de trajet incluent le repli sans 3D.
- Mesures supplémentaires en mémoire sur les huit entrées, arbre d’accessibilité, changement de mode au clavier, disponibilité hors ligne, incapacité à créer un contexte, boucle de navigation et rotation selon le corps de mesure de [measure.mjs](../../studies/piano-v2/measure.mjs). Le dernier script complet n’a pas été exécuté. Les chiffres de GPU concernent trois vues, pas toutes les scènes.
- Aucun nouveau build de livraison, audit de sécurité, relevé physique ou déploiement. Aucun changement de l’application. Le livrable est ce rapport local.
