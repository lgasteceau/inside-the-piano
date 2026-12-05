# Inside the Piano — Système de design 3D

## Audit des références

Audit du 5 décembre 2026 dans le navigateur intégré, en thème clair. Les premières leçons ont été examinées sur ordinateur (1280 × 720 pour How It’s Wired, 1440 × 900 pour Electronics 101) et en viewport mobile portrait (390 × 844 pour les deux). Les détails d’implémentation viennent des scripts publics relevés dans le navigateur. Les commandes ont été exercées à la souris et avec les boutons en format mobile. Les gestes à deux doigts sont relevés dans les scripts.

| Point contrôlé | How It’s Wired | Electronics 101 |
| --- | --- | --- |
| Scène et matériaux | Grille sur papier crème, alimentation et interrupteur en plastique mat, socles ocre d’aspect bois, contacts d’aspect laiton, vis gris acier. L’ampoule laisse voir le filament. L’interrupteur de la première leçon est présenté avec sa façade retirée. | Même grille chaude et contours sombres. Pile cylindrique colorée, gaines mates, lame métallique sur socle ocre, ampoule translucide et lueur en circuit fermé. Des tirets animés dans les fils et une mesure en mA rendent l’état du circuit visible. |
| Pièces et sélection | Étiquettes ancrées à la scène, infobulle contextuelle sur une pièce interactive et anneaux turquoise autour de la pièce mise en avant. Cliquer sur l’étiquette de l’interrupteur le bascule et ouvre son réglage dans Circuit. La ligne Switch répercute ensuite l’état dans Components. | Étiquettes Battery, Switch et Bulb, anneaux turquoise sur la pièce sélectionnée et paramètre associé dans Circuit. Le schéma et sa commande Switch closed donnent l’état de la lame. |
| Onglets | Overview expose le principe de la boucle, Components liste les pièces et leurs états, Circuit permet de câbler et de basculer le commutateur, Maths relie puissance, tension et courant. | Même structure. Overview pose le principe, Components affiche notamment tension, résistance et état du commutateur, Circuit propose un schéma interactif, Maths calcule le courant. Un panneau de mesure repliable existe sur ordinateur. |
| Navigation basse | Rail de leçons illustrées avec catégorie et précédent/suivant. La mise sous tension et la manipulation sont accessibles dans Circuit. « Switch on · Trip · Understand » est la devise sous le titre. | Rail équivalent, avec davantage de leçons et défilement horizontal. « Discover · Experiment · Build » est la devise sous le titre. |
| Ordinateur | Navigation verticale, planche à gauche, inspecteur à droite et rail sous la planche. La barre caméra flotte au bas de la scène. | Même organisation. Le canvas mesuré fait 947 × 779 px dans le viewport de 1440 × 900, face à un inspecteur indépendant. |
| Mobile | En-tête et progression, scène encadrée de 366 × 282 px, rail horizontal, puis inspecteur et onglets dans le flux. La navigation générale occupe le pied fixe. La légende de raccourcis clavier disparaît. | Même empilement et mêmes boutons caméra. Scène de 366 × 490 px. L’inspecteur devient visible en défilant sous la planche et le rail. |

[How It’s Wired](https://how-its-wired.vercel.app/) · [Electronics 101](https://electronics-101-six.vercel.app/)

### Rendu et caméra vérifiés

- Les deux planches utilisent Three.js avec une caméra orthographique. Le canvas a un fond transparent sur le papier de l’interface. Une grille procédurale repose sur un plan 3D. Un contour bleu nuit est ajouté par un compositeur. Les scènes relèvent de l’illustration technique, avec volumes lisibles et aplats colorés.
- L’éclairage commun associe une lumière hémisphérique (ciel `#fffaf3`, sol `#c2ae90`, intensité 0,5), une directionnelle chaude principale (1,2) et une seconde directionnelle dédiée aux ombres (0,001, carte 2048 × 2048). Un plan reçoit des ombres brunes à 32 %. L’environnement de réflexion est généré en mémoire à partir d’une scène et appliqué avec une intensité de 0,4.
- Les maillages sont assemblés à partir de volumes et de courbes. Les scripts emploient des matériaux standard, des aplats et des textures générées sur canvas. L’inventaire réseau des scènes observées ne contient aucun modèle 3D externe ni image de matériau téléchargée. Les dessins de petits détails et les reflets ne nécessitent donc pas de grands fichiers de texture.
- Un contrôleur maison gère le déplacement au glisser ou via WASD, la rotation par Q/E ou glisser au bouton milieu, et le zoom à la molette. Les boutons exposent rotation gauche/droite, zoom −/+, réinitialisation du cadrage et bascule en vue de dessus (R et T sont indiqués dans les commandes de How It’s Wired). Au toucher, le code combine le pincement, le déplacement à deux doigts et la rotation par pas quand la torsion franchit 40°. Le cadrage de retour dépend de la leçon.
- Le raycasting cible les groupes de pièces. Sur les premières leçons inspectées, les lignes de Components sont informatives. La mise en avant est dans la scène et l’édition dans Circuit. La transparence des ampoules et la façade retirée de l’interrupteur donnent accès à l’intérieur. La barre de vues observée propose le dessus, sans commande de coupe ou de transparence globale.

[Scripts de How It’s Wired](https://how-its-wired.vercel.app/assets/app-BFSXYimz.js) · [Scripts d’Electronics 101](https://electronics-101-six.vercel.app/assets/index-D5regKeS.js)

## Planche d’Inside the Piano

Reprendre la palette de Behind the Keys. Le fond général est `#f3f0e9`, la planche `#f8f6f0` et les surfaces claires `#fffdf9`. L’encre est `#1f1d1a`, le texte secondaire `#625d52` et les filets **1 px** en `#d5cfc2`. La grille de référence a une maille de 24 px et un repère majeur tous les 120 px. Utiliser Geist Sans pour le texte et Geist Mono pour les mesures, repères et phases. Garder les onglets plats, le soulignement actif et le focus à 2 px. Réserver la couleur de sélection aux pièces et commandes actives et l’accompagner d’un libellé ou d’un contour. [Design system de Behind the Keys](https://github.com/lgasteceau/behind-the-keys/blob/main/docs/design-system.md)

### Caméra et comparaison

- Utiliser un `Canvas` R3F côté client, une caméra orthographique et `OrbitControls` de Drei. L’angle trois-quarts est la vue d’ensemble. Prévoir des presets **Profil**, **Dessus** et une commande **Réinitialiser la vue**. Chaque preset fixe position, cible et zoom selon le chapitre et la taille de la planche. Borner le zoom et la rotation verticale pour maintenir les pièces lisibles.
- Souris et trackpad permettent rotation, translation et zoom. Le tactile utilise un doigt pour tourner et deux doigts pour zoomer et déplacer. Garder des commandes DOM nommées pour tourner, zoomer et recadrer. En portrait, les gestes agissent sur la caméra dès le premier contact avec la scène. Le défilement de lecture se fait depuis l’en-tête ou les zones sous la scène, dont l’inspecteur. Un glisser sur le modèle sert à déplacer la caméra. Un clic ou un tap bref inspecte la pièce. Au clavier, les flèches font orbiter la caméra, les positions physiques WASD (ZQSD sur AZERTY) la déplacent et +/− règlent le zoom. R rétablit le cadrage initial, T bascule la vue de dessus et Espace joue la note. Les Réglages permettent de personnaliser les touches et d’utiliser les flèches pour la translation. Maintenir une flèche ou une touche de zoom ou de translation prolonge le mouvement.
- Comparer la même note et la même phase. Sur écran large, montrer **Piano à queue** et **Piano droit** côte à côte dans une planche commune, à échelle comparable. Sur écran étroit, le sélecteur échange les modèles en conservant la note, la phase et la pièce homologue quand elle existe. À chaque modèle ses presets et ses axes réels. La vue de profil rend visible la levée du marteau du piano à queue et la frappe vers l’avant du piano droit.

[Documentation Three.js sur OrbitControls](https://threejs.org/docs/pages/OrbitControls)

### Éclairage, géométrie et matériaux

Fond papier et quadrillage discret. Utiliser une lumière ambiante douce (ou une hémisphérique pour une légère teinte de sol), une directionnelle chaude avec ombres et un plan récepteur. Cadrer la carte d’ombres sur les mécanismes visibles. Commencer à 1024 px, mesurer sur téléphone avant de monter à 2048 px. Les ombres doivent détacher l’échappement, le marteau et les étouffoirs sans masquer les points de contact.

| Matériau | Rendu procédural proposé |
| --- | --- |
| Érable des pièces d’action et du chevalet de table | Bois blond dense, `#cda675`, rugosité 0,65–0,8, métal 0. Volumes biseautés et variation de teinte fine suivant la longueur de la pièce. |
| Épicéa de la table d’harmonie | Bois clair `#e5c992`, rugosité 0,75–0,9, métal 0. Planches ou lignes de fil parallèles, discrètes et à l’échelle de la planche. |
| Feutre blanc et rouge | Blanc chaud `#f3e8d8` pour la surface de frappe, rouge sourd `#9b3d42` pour une sous-couche ou les garnitures. Rugosité 0,9–1, métal 0. Sur le piano à queue, le profil extrudé du marteau forme une ogive tournée vers les cordes, avec noyau en bois, sous-couche rouge et couronne blanche. |
| Laiton | `#b58a46`, rugosité 0,35–0,55, métal 0,65–0,85 pour pédales et petites pièces appropriées. Reflet doux via un éclairage d’environnement généré si nécessaire. |
| Acier et cuivre des cordes | Fil d’acier `#939aa0`, rugosité 0,3–0,45, métal 0,7–0,9. Cuivre `#ac6947` pour le filage autour de l’âme d’acier dans le grave. Suggérer le pas du filage par le matériau ou par un détail géométrique limité à la vue rapprochée. |

Ces couleurs et valeurs PBR sont des points de départ. Construire avec primitives, profils extrudés, tubes fins et pivots explicites. Partager les géométries et matériaux des pièces répétées. Commencer par des matériaux `MeshStandardMaterial` et des variations de couleur légères. Représenter les cordes fines avec une cible de sélection plus large que leur rendu. Utiliser des groupes visibles par chapitre et limiter l’alpha aux pièces de contexte. Pour la coupe pédagogique, retirer d’abord le panneau ou isoler une tranche du mécanisme, puis rendre le contexte translucide à la demande si nécessaire. Les montants en bois sombre relient le châssis du clavier au sommier et aux axes de marteaux du côté opposé au trois-quarts initial. Ils s’effacent en vue de profil et en mode coupe. Les cordes du piano à queue suivent toutes l’axe avant-arrière, perpendiculairement au clavier, en passant sur le chevalet de table.

### Interaction et animation

- Une pièce possède un identifiant stable et une fiche dans **Pièces**. Le survol produit un contour léger et un libellé. Le clic, le tap ou le bouton de la liste conserve la sélection et met en avant la pièce correspondante dans la scène et dans la liste. Un clic dans la liste Pièces recentre progressivement chaque caméra 3D sur la pièce sélectionnée ou sur sa pièce homologue, en conservant l’orientation et le zoom. Prévoir une action pour effacer la sélection et un équivalent DOM des actions du canvas.
- Modéliser l’action par phases déterministes liées aux pivots. Une même progression alimente la 3D, le schéma et le pas-à-pas. Déclencher le son à la frappe et garder une commande distincte de l’inspection. Zustand porte le chapitre, l’instrument affiché, la note, la phase, les pédales et la sélection. Les transformations continues restent dans les références de scène. Annoter les amplitudes ou les vitesses volontairement exagérées.
- Rendre à la demande au repos et invalider pendant le mouvement de caméra, l’animation et la vibration. Borner la résolution de rendu sur mobile et vérifier le temps de rendu sur un appareil réel pendant l’implémentation. En mouvement réduit, préférer les poses successives et les changements de vue immédiats. Prévoir schéma, liste et commandes en HTML si WebGL est indisponible. [Rendu à la demande dans Three.js](https://threejs.org/manual/pages/rendering-on-demand.html)

### Réglages

L’engrenage près de MIDI ouvre un tiroir sur fond ivoire avec les mêmes filets, polices et états de focus que la planche. Enregistrer les préférences de clavier, d’audio, de lecture et d’affichage dans le navigateur. Les événements MIDI et la phase en cours restent liés à la session. Le mode de mouvement réduit suit la préférence système jusqu’à une modification explicite. La restauration par défaut rétablit cette préférence système.

## Interface en trois zones

| Zone | Écran large | Mobile portrait |
| --- | --- | --- |
| **1. Planche 3D** | Zone principale avec comparaison, note de référence, cadrage et commande de coupe. Le titre et le chapitre donnent le contexte au-dessus. | Un seul instrument visible à la fois, sélecteur Queue/Droit au-dessus et commandes caméra regroupées au bas de la scène. |
| **2. Inspecteur pédagogique** | À droite. **Vue d’ensemble** pose la question de la leçon. **Pièces** relie noms, rôles et modèle 3D. **Mécanisme** montre les phases et le schéma. **Mesures** explique les grandeurs utiles, par exemple la masse linéique et la fréquence de la corde. | Sous la planche, dans le flux de lecture. Les onglets restent accessibles au clavier, avec un état sélectionné et des cibles confortables au toucher. |
| **3. Barre d’actions inférieure** | Sous la planche et l’inspecteur, séparée par un filet de 1 px. **Jouer la note**, **Pas à pas** et **Rejouer** contrôlent l’expérience. Afficher la pédale pertinente dans son chapitre et donner accès au chapitre précédent et au suivant. | Barre compacte qui garde l’action de jeu accessible. Regrouper les autres commandes sur deux lignes si nécessaire et réserver sa hauteur ainsi que la zone sûre pour que le contenu reste consultable. |

## Réutilisation de Behind the Keys

| Élément | À reprendre | Adaptation pour Inside the Piano |
| --- | --- | --- |
| [Moteur audio](https://github.com/lgasteceau/behind-the-keys/blob/main/src/lib/audioEngine.ts) et [manifeste](https://github.com/lgasteceau/behind-the-keys/blob/main/public/piano-samples.json) | Salamander Grand Piano via `Tone.Sampler`, neuf MP3 de C3 à C5, démarrage Web Audio sur geste utilisateur, chargement partagé avec reprise après erreur, gain et réverbération. Garder la conversion MIDI vers les noms de notes. | Extraire les dépendances à `useMusicStore` et aux séquences harmoniques. Le `playNote` actuel joue une durée fixe de 0,28 s. Exposer attaque et relâchement pour représenter l’étouffement et la pédale. Utiliser le même timbre de référence pour la comparaison mécanique. La résonance sympathique et le changement de timbre de l’una corda demandent une démonstration sonore dédiée si on veut les faire entendre fidèlement. |
| [Hook Web MIDI](https://github.com/lgasteceau/behind-the-keys/blob/main/src/lib/useMidi.ts) | Connexion explicite, états d’accès, écoute du branchement et du débranchement, tenue par port/canal et vélocité normalisée. Conserver la compatibilité avec `useEffectEvent`. | Relier la note et sa vélocité à la touche et à la frappe. Le hook expose les notes tenues et un callback d’attaque. Ajouter un événement de relâchement et le contrôle de la pédale forte par CC64 pour la démonstration MIDI. Proposer le jeu au clavier et à l’écran quand le MIDI est indisponible. |
| [Design system](https://github.com/lgasteceau/behind-the-keys/blob/main/docs/design-system.md) et [conventions du dépôt](https://github.com/lgasteceau/behind-the-keys/blob/main/AGENTS.md) | Papier chaud, quadrillage, filets 1 px, typographie Geist, focus visible et Gitmoji Unicode. | Appliquer les tokens de la planche et la convention de commit définie dans le [guide du projet](../AGENTS.md). |

## Vérifications d’implémentation

- En vue de profil, maintenir la touche après la frappe et vérifier que le marteau se dégage avant la vibration libre de la corde.
- Jouer la même note sur les deux mécaniques et comparer leur retour au repos ainsi que le seuil de réarmement à relâchement partiel.
- Avec et sans pédale forte, vérifier le comportement après le relâchement de la touche. Montrer les cordes d’aigu dépourvues d’étouffoir dans le modèle choisi.
- En portrait, atteindre les quatre onglets, jouer, sélectionner une pièce, changer d’instrument et retrouver la phase choisie. Vérifier le parcours équivalent au clavier et la lecture du schéma sans WebGL.
