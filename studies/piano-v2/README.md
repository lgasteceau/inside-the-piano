# Inside the Piano

## V2.17.1 · Répertoire dans Jouer · consolidation validée

[Jeu libre](http://127.0.0.1:5771/?mode=jouer) · [Programme](http://127.0.0.1:5771/?mode=jouer&rep-jeu=repertoire) · [Boucle 16–18](http://127.0.0.1:5771/?mode=jouer&rep-vue=analyse&rep-debut=16&rep-fin=18&rep-boucle=1&rep-vitesse=0.75) · [Comparatif et essais](V2171.md) · [Feuille de route](../../docs/piano-v2/feuille-de-route-v2-7.md).

Depuis la racine, lancer `npm run build:v2 && npm run preview:v2`. La construction cible `build/piano-v2171`. Le serveur lit les prises autorisées à la demande. Les deux exercices synthétiques requièrent cette banque et un geste explicite pour démarrer. Ctrl+C arrête le serveur.

## V2.17 · Répertoire dans Jouer · version validée

[Jeu libre](http://127.0.0.1:5770/?mode=jouer) · [Programme](http://127.0.0.1:5770/?mode=jouer&rep-jeu=repertoire) · [Boucle de contrôle](http://127.0.0.1:5770/?mode=jouer&rep-vue=analyse&rep-debut=16&rep-fin=16&rep-boucle=1&rep-vitesse=0.75) · [Comparatif, captures et contrôles](V217.md).

Pour rouvrir le paquet V2.17 conservé dans `build/piano-v2170`, lancer `npm run preview:v2 -- --v2170` dans un second terminal. La commande vérifie l’empreinte `80d65f974b28f3cd`. Les commandes de construction du bilan V2.17 concernent les sources de cette version.

## V2.14.2 · Commandes de jeu · témoin validé en `69ceb1e`

[Observer](http://127.0.0.1:5720/) · [Jouer](http://127.0.0.1:5720/?mode=jouer) · [Étude locale des feutres](http://127.0.0.1:5720/?etude=feutres) · [Comparatifs et contrôles](V2142.md) · [Préparation de la consolidation](../../docs/piano-v2/consolidation-v2142.md).

Pour le paquet conservé dans `build/piano-v2142`, utiliser `npm run preview:v2 -- --v2142` dans un second terminal.

## V2.14.1 · Navigation et accords à froid · témoin validé en `07ebc674`

[Essayer le témoin](http://127.0.0.1:5719/?mode=jouer) · [Bilan, captures et mesures comparées](V2141.md). Avec le paquet d’origine conservé dans `build/piano-v2141`, lancer `npm run preview:v2 -- --v2141` dans un second terminal.

## V2.14 · Jouer · témoin validé en `b27a2b2`

[Ouvrir le témoin](http://127.0.0.1:5718/?mode=jouer) · [Bilan, captures et contrôles](V214.md). Avec le paquet d’origine conservé dans `build/piano-v2140`, lancer `npm run preview:v2 -- --reference` dans un second terminal. La commande vérifie l’empreinte du témoin avant de le servir. Ctrl+C arrête chaque serveur.

## V2.9.6 · Les cinq parcours de Comprendre · version validée

[Journal et vérifications](V296.md) · [Ce qui reste de la V1](../../docs/piano-v2/bilan-v1-v296.md) · [Galerie](http://127.0.0.1:5717/?mode=comprendre&visite=premiere) · [Étape de l’étouffoir](http://127.0.0.1:5717/?mode=comprendre&parcours=apres&etape=etouffoir&phase=tenue&son=0) · [Répétition sans 3D](http://127.0.0.1:5717/?mode=comprendre&parcours=repetition&comparatif=1)

À la racine, lancer `npm run build:v2` puis `npm run preview:v2`. Choisir librement une question. Dans **Après la frappe → Étouffoir**, essayer la forte puis revenir à l’étouffoir. Vérifier la position du feutre avant et après. Le bouton numéroté change de parcours et **Parcours** en bas rouvre la galerie. Ctrl+C arrête le serveur.

Les ports des versions antérieures désignent leurs témoins. Pour essayer les mêmes liens dans la version courante, utiliser le port 5771.

## V2.9.5 · Pédale sostenuto · validée en [`440208d7`](https://github.com/lgasteceau/inside-the-piano/commit/440208d7fba1bcfb3ba057dcc6795203611b8665)

[Journal, sources et contrôles](V295.md) · [Essai libre](http://127.0.0.1:5716/?mode=comprendre&parcours=pedale&cote=centre) · [Do4 et Mi4 retenus, Sol4 amorti](http://127.0.0.1:5716/?mode=comprendre&parcours=pedale&cote=centre&centre=1&retenues=C4,E4&revenus=G4) · [Pédale en premier](http://127.0.0.1:5716/?mode=comprendre&parcours=pedale&cote=centre&centre=1&revenus=C4) · [Les cinq parcours](http://127.0.0.1:5716/?mode=comprendre&visite=premiere)

Dans **Comprendre → Les pédales → Sostenuto**, appuyer sur Do4 et Mi4, puis sur la pédale centrale. Choisir **Relâcher les touches**. Jouer et relâcher Sol4. La rangée du bas reprend les mêmes gestes avec la forte. Essayer Do7, sans étouffoir, puis **Repos** pour inverser l’ordre. Le schéma est silencieux.

## V2.9.4 · Rayonnement · validée en [`96af823`](https://github.com/lgasteceau/inside-the-piano/commit/96af82382b7d28de0acdb87c28664b96d055aa1a)

[Journal et protocole](V294.md) · [Coupe du Do4](http://127.0.0.1:5715/?mode=comprendre&parcours=apres&etape=table&phase=tenue&rayonnement=cordes) · [Deux micros](http://127.0.0.1:5715/?mode=comprendre&parcours=apres&etape=table&mesure=micros) · [Deux frappes](http://127.0.0.1:5715/?mode=comprendre&parcours=apres&etape=table&mesure=frappes) · [Les cinq parcours](http://127.0.0.1:5715/?mode=comprendre&visite=premiere)

Dans **Après la frappe → Table et air**, choisir **Voir vibrer** et suivre les quatre repères. Avec **Figer**, parcourir le cycle au curseur pour distinguer le mouvement local de l’air et la propagation de la pression. **Mesure publiée** ouvre une lecture silencieuse des résultats sur un Yamaha C7 sans couvercle. **Protocole et sources** précise le montage et les limites.

## V2.9.3 · Pédale douce · validée en [`abacd53`](https://github.com/lgasteceau/inside-the-piano/commit/abacd5354d33c3251b6b2a9cae47703f5f118c02)

[Essai, hypothèses et contrôles](V293.md) · [Pédale douce](http://127.0.0.1:5714/?mode=comprendre&parcours=pedale&cote=gauche) · [Pédale forte](http://127.0.0.1:5714/?mode=comprendre&parcours=pedale) · [Les cinq parcours](http://127.0.0.1:5714/?mode=comprendre&visite=premiere)

Dans **Les pédales**, choisir **Douce**, puis relever et enfoncer la pédale gauche à la frappe. Comparer les traces sur le feutre et les contacts pour La0, Do3, Do4 et La5. La coupe reste silencieuse. **Forte** retrouve le Do4 et ses étouffoirs.

## V2.9.2 · Pédale forte · validée en [`1812950`](https://github.com/lgasteceau/inside-the-piano/commit/1812950ff3a5254bd90e4bf977d1b8a1002bd268)

[Essai, résultats et limites](V292.md) · [Étouffoir du Do4](http://127.0.0.1:5713/?mode=comprendre&parcours=pedale) · [Piano entier](http://127.0.0.1:5713/?mode=comprendre&parcours=pedale&plan=piano) · [Coupe en silence](http://127.0.0.1:5713/?mode=comprendre&parcours=pedale&diagramme=1&son=0)

Depuis la racine, lancer `npm run build:v2` puis `npm run preview:v2`. Les étouffoirs du modèle D suivent le doigt et le pied. La comparaison utilise une seule prise de Do4, avec ou sans prolongation de la lecture. La fiche de mesure distingue la réverbération du mixage et la résonance sympathique, non simulée. Arrêter l’aperçu avec Ctrl+C.

## V2.9.1 · Trois registres · validée en [`653f517`](https://github.com/lgasteceau/inside-the-piano/commit/653f517def6eebde6c32f05827b667260a74e50b)

[Mode d’essai, journal et limites](V291.md) · [Do3 à la demande](http://127.0.0.1:5712/?mode=comprendre&parcours=registres&note=C3) · [Feuille de route](../../docs/piano-v2/feuille-de-route-v2-7.md)

Dans la version courante, ouvrir [les registres sur le port 5718](http://127.0.0.1:5718/?mode=comprendre&parcours=registres&note=C3). Le lien sur 5712 correspond au témoin. La sélection et le mouvement restent silencieux. Seule la commande « Écouter » de la ligne Do3 lit la prise locale dans ce parcours. Échap l’arrête. Le choix de la banque pour les autres hauteurs reste ouvert.

## V2.8.4 · Les feutres du Do4 · C validée

[Comparer les photos et les trois rendus](http://127.0.0.1:5711/) · [Voir la frappe](http://127.0.0.1:5710/?mode=comprendre&parcours=geste&reperes=0&plan=detail&detail=strike&phase=frappe&cadre=-.03354,.862,.312,1.475,.036,2.31&rendu=C) · [Journal, références et mesures](V284.md)

**A** reprend la V2.8.3 C validée. **B** distingue la laine pressée du marteau des fibres plus ouvertes des patins. **C** ajoute le profil des têtes et le duvet à la loupe. Essayez la [séquence du geste](http://127.0.0.1:5711/#contacts) à cadrage fixe. La variante C est présélectionnée pour la revue, sans changement du geste ni du son.

## V2.8.3 · Du cuivre à l’acier · variante C validée

[Comparer A, B et C](http://127.0.0.1:5709/) · [Voir le filage du La0 en 3D](http://127.0.0.1:5708/?configuration=demonte&piece=strings&macro=1&cadre=-0.3019,0.909,-0.502,-1.934,1.155,28.2) · [Journal, mesures et reproduction](V283.md)

**A** reprend la V2.8.2 C+ [sauvegardée sur GitHub](https://github.com/lgasteceau/inside-the-piano/commit/e3c479e729bba5a51331088a60bb7f79c374b48c). **B** change les matières des cordes. **C** ajoute les spires en relief dans les gros plans et s’ouvre par défaut pour la revue. Les commandes de cadrage sous la scène permettent de situer les trois registres du modèle D. [Le parcours scientifique](http://127.0.0.1:5708/?mode=comprendre&parcours=registres) garde les données de l’Estonia-Minion.

## V2.8.2 · Intérieur du piano à queue · C+ retenue

[Explorer le cadre en 3D](http://127.0.0.1:5706/?configuration=demonte&piece=frame&macro=1&cadre=.024,.886,-.045,0,1.151,.698) · [Comparer photo, C et C+](http://127.0.0.1:5707/) · [Journal, mesures et limites](V282.md)

Dans le laboratoire, **C** rappelle la V2.8.1 et **C+** montre les matériaux de l’intérieur. La caméra, le zoom et les calques sont communs. Les deux rendus restent manipulables sur leurs ports respectifs.

## V2.8.1 · Éclairage, laque et clavier · finition C retenue en [`cd461d1`](https://github.com/lgasteceau/inside-the-piano/commit/cd461d1a2f40b0255f69ae6033ca76e0e50de370)

[Comparer A, B et C](http://127.0.0.1:5704/?rendu=C) · [Planche photographique](http://127.0.0.1:5705/) · [Journal, mesures et limites](V281.md) · [Témoin V2.7.3](http://127.0.0.1:5702/)

## V2.8.0 · Audit visuel validé en `38efb83`

[Rapport](../../docs/piano-v2/audit-photorealisme-v2-8-0.md) · [Planches](http://127.0.0.1:5703/)

## V2.7.3 · Repères scientifiques validés en `103e8be`

[Galerie](http://127.0.0.1:5702/?mode=comprendre&visite=premiere) · [Comparaison des remontées](http://127.0.0.1:5702/?mode=comprendre&parcours=repetition&comparatif=1) · [Journal, sources et recette](V273.md)

## V2.7.2 · Accessibilité validée en `a567bc4`

[Visite](http://127.0.0.1:5701/) · [Planche sans WebGL](http://127.0.0.1:5701/?mode=comprendre&parcours=repetition&diagramme=1) · [Journal et recette](V272.md) · [Feuille de route](../../docs/piano-v2/feuille-de-route-v2-7.md)

## V2.7.1 · Chargement à la demande validé en `4a4d6d9`

[Galerie](http://127.0.0.1:5700/?mode=comprendre&visite=premiere) · [Mesures et protocole](V271.md) · [Feuille de route](../../docs/piano-v2/feuille-de-route-v2-7.md)

## V2.7.0 · Préproduction locale validée en `d04f014`

[Visite](http://127.0.0.1:5699/) · [Compilation et bilan](V270.md) · [Feuille de route vers V3](../../docs/piano-v2/feuille-de-route-v2-7.md) · [Audit](../../docs/piano-v2/audit-transversal-v2-6-4.md) · [V2.6.4 validée](V264.md)

Les ports des versions antérieures ci-dessous sont historiques.

## V2.5.3 · Finitions validées

[Galerie](http://127.0.0.1:5693/?mode=comprendre&visite=premiere) · [Registres et cordes du D](http://127.0.0.1:5693/?mode=comprendre&parcours=registres) · [Comparer avec V2.5.2](http://127.0.0.1:5693/review/index.html) · [Mesures et arbitrages](V253.md)

## V2.5.2 validée

[Quatre parcours](http://127.0.0.1:5692/?mode=comprendre&visite=premiere) · [Du grave à l’aigu](http://127.0.0.1:5692/?mode=comprendre&parcours=registres) · [Décisions, mesures et reproduction](V252.md) · [Comparer](http://127.0.0.1:5692/review/index.html)

## V2.4.2 validée

[Du geste au son](V242.md) · [Première visite](http://127.0.0.1:5689/?mode=comprendre&visite=premiere) · [Comparateur](http://127.0.0.1:5689/review/index.html)

Les sections suivantes décrivent les versions précédentes avec leurs ports et commandes historiques.

## Le niveau du Do4 · V2.4.1 validée

[Comparer sans et avec pédale](http://127.0.0.1:5686/?mode=comprendre&parcours=pedale) · [Piano entier](http://127.0.0.1:5686/?mode=comprendre&parcours=pedale&plan=piano) · [Témoin validé](http://127.0.0.1:5685/?mode=comprendre&parcours=pedale) · [93 paires](http://127.0.0.1:5686/review/index.html) · [Mesures](http://127.0.0.1:5686/review/perf.html)

La branche locale `codex/piano-v2-4-1` part de [V2.4 validée et sauvegardée](https://github.com/lgasteceau/inside-the-piano/commit/f05cf401f422c825640b5693e0f1ebc6c8a9fab5). Le sélecteur reste inchangé. La vignette et la commande P forment une seule cible. Sur mobile, la touche et la pédale occupent une rangée. Le trois quarts montre le clavier, la lyre et la profondeur de la caisse. Les deux repères sont reportés en bord de scène.

### Lire les deux courbes

Les chiffres de cette section décrivent la V2.4.1. La [nouvelle mesure V2.9.2](V292.md#mesure-du-signal) conserve la prise et le protocole.

À l’ouverture, les tracés sont déjà visibles et aucune note ne joue. Choisir « Sans pédale » puis « Avec pédale ». Le trait vertical discontinu indique le début du retour de touche, 464 ms après l’impact. Le feutre rejoint les cordes environ 84 ms plus tard sans pédale. Dans la fenêtre de 1 à 1,05 s, les pointillés atteignent −45,4 dB et le trait plein −22 dB. Les deux courbes ont la même référence. Le plancher à −60 dB signifie que les niveaux inférieurs sont regroupés. Il ne prouve pas le silence.

Les niveaux proviennent du mixage numérique du navigateur avec la réverbération du moteur. Ils décrivent le seul Do4 échantillonné du projet, et ne permettent de déduire ni la pression sonore, ni le mouvement des cordes, ni la décroissance de chaque partiel d’un piano acoustique. La 3D schématise une vibration amplifiée. Le curseur suit le temps écoulé depuis la frappe et disparaît en mouvement réduit. Aucun microphone ni analyse du son en direct dans l’application.

### Reproduire la mesure

Dans `studies/piano-v2`, lancer `PIANO_PORT=5685 node envelope.mjs` sur le témoin ou `node envelope.mjs` sur la candidate. Le script de test active explicitement les commandes dans Chrome. Après chauffe, deux prises par condition dans l’ordre sans, avec, avec, sans. Chaque lecture utilise C4.mp3 à vitesse normale et vélocité 0,72. Une sonde AudioWorklet lit le mixage à 48 kHz. Pour chaque échantillon, elle retient le maximum des valeurs absolues gauche et droite. Les blocs de 128 échantillons sont groupés par instant de début en fenêtres de 50 ms depuis le départ programmé de la source. Pour chaque fenêtre, moyenne quadratique des blocs puis des deux prises, en dB relatifs au plus grand RMS par fenêtre parmi les quatre prises. La réverbération et les instants de rendu peuvent faire varier les résultats. Seules 56 valeurs par tracé et les métadonnées sont conservées dans `envelope.json`.

### Diagnostic des passes et choix de rendu

Pour reproduire le comptage hors chronométrage, lancer `node passes.mjs` avec `PIANO_PORT=5685`, puis 5686. Le script compte les groupes successifs de dessins par cible WebGL, les copies vers la vignette et les rendus de scène. La sonde peut ralentir le dessin. Les intervalles GPU sont mesurés séparément avec `measure.mjs`.

- Contrôle historique V2.3.1 → V2.4 sur le piano entier, 90 images par passage et 24 de chauffe, AB, BA, BA, AB. À 60 Hz, 6,36 → 7,82 ms GPU médians. Sans plafond, 3,33 → 3,32 ms. La sonde ne démontre aucun lien causal entre la vignette et l’écart de temps par image.
- Observer au repos ne produit aucun nouveau rendu pendant les 600 ms contrôlées. Même résultat au retour depuis la leçon sur 700 ms. Aucune copie de vignette dans Observer. Dans le parcours, une copie à l’entrée, aucune pendant l’orbite et une à la bascule de pédale. Aucun appel WebGL à readPixels observé. La réduction de la vignette répond au besoin de place.
- À l’angle initial, le piano de la leçon passe de cinq à six groupes de rendu. Le trois quarts rend visible le reflet du couvercle. La mécanique en gros plan reste à trois groupes. On conserve les matériaux, les reflets, les ombres et la définition. La différence de cadrage interdit d’attribuer l’écart de temps en contexte à une seule cause.
- Sans pédale, la scène dort dès la fin du geste. Avec pédale, en vue entière, deux captures identiques de la scène encadraient encore 87 images inutiles pendant une attente de 1,2 s plus les captures. Après correction, zéro image entre ces captures. Une minuterie réveille le rendu à la fin de la tenue automatique. L’horloge du geste garde la décision de relâcher. La transition vers le gros plan retrouve le temps écoulé et l’animation des cordes. Les mesures d’orbite précèdent cette dernière mise en veille, qui concerne uniquement le maintien après le retour de touche.

## Troisième parcours · Pédale forte en V2.4

La branche `codex/piano-v2-4` part de [V2.3.1 validée](https://github.com/lgasteceau/inside-the-piano/commit/df2557d0e84455a7aeb47d9becf489b4180b118b). Le sélecteur natif « Parcours » dessert les trois leçons. On arrive aussi par Anatomie → Pédales, ou par la question finale d’Après la frappe. La galerie comparative reste dans la revue locale. Trois choix tiennent dans un menu sans charger d’illustrations supplémentaires.

**Essai libre.** Maintenir K ou activer « Tenir Do4 ». Enfoncer la pédale avec P, la commande illustrée ou la pédale droite du piano 3D. Relâcher d’abord la touche, puis la pédale. Recommencer en inversant l’ordre. Échap ou Repos libèrent les deux commandes. Les vues Étouffoir et Piano entier partagent le même geste. La perte de focus, un changement d’onglet ou l’ouverture d’un panneau arrêtent la démonstration. La leçon et le cadrage restent mémorisés. Le parcours quitté avant l’expérience retrouve sa phase au retour par le sélecteur.

| Touche | Pédale forte | Étouffoir du Do4 | Observation |
| --- | --- | --- | --- |
| Libre | Levée | Posé | Le feutre amortit la vibration. |
| Tenue | Levée | Levé par la touche | Relever la pédale ne coupe pas une touche tenue. |
| Tenue | Enfoncée | Levé | Les courses ne s’additionnent pas. |
| Libre | Enfoncée | Levé par la pédale | Le son décroît après une frappe. Sans frappe, silence. |

Ces états décrivent les positions stabilisées. Le doigt met d’abord la mécanique en mouvement. En temps réel, le contact survient à 86 ms dans le réglage de l’étude. Les boutons « Sans pédale » et « Avec pédale » repartent du repos avec la même vélocité (0,72) et un début de retour de touche à 550 ms. La seconde démonstration relève automatiquement la pédale environ 2,8 s après la frappe. Les traits et les pointillés restent lisibles sans son. Le mouvement réduit supprime le curseur continu et conserve les états du geste.

### Sources et réemploi

- [Yamaha, mécanisme et pédales](https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/) décrit la levée individuelle par touche et la levée collective par la pédale droite. En V2.4, le modèle animait uniquement le Do4 et la pédale droite. La vignette utilise les maillages de la lyre D avec un éclairage dédié. Le pivot est repris du modèle. La [V2.9.2](V292.md) ajoute la levée collective des étouffoirs présents. La course de la pédale reste illustrative, sans calcul de la transmission par tringles.
- [Lehtonen et coll., 2007](https://pubmed.ncbi.nlm.nih.gov/17927438/) mesurent une décroissance plus longue de certains partiels dans le médium et des vibrations sympathiques. Les courbes V2.4.1 mesurent le mixage du navigateur. Les partiels ne sont pas isolés. La démonstration laisse finir un unique échantillon ou en déclenche le relâchement. Elle ne simule ni demi-pédale ni résonance sympathique.
- La [cinématique V1](../../src/lib/mechanics/kinematics.ts) combine la levée individuelle et la commande globale. V2.4 conserve le réglage D et remplace seulement la position du levier d’étouffoir, de sa tige et du feutre quand la pédale domine. La première leçon conserve ses huit phases. Le déplacement des cordes en 3D reste une illustration brève et amplifiée.
- Le [moteur V1](../../src/lib/audio/audioEngine.ts) distingue les touches tenues des voix prolongées. La V2.4 garde le moteur Tone et décale la commande de relâchement jusqu’au contact du feutre via [Playback](clock.ts), pour éviter deux mémoires concurrentes de la pédale. La compilation de la V2.4 ne copiait que C4 et ses crédits. Depuis la V2.9.1, le Do3 des registres est disponible séparément. Aucun changement dans la V1. La réverbération du moteur subsiste après l’amortissement et le fichier dure environ 16 s.

### Pistes V2.5 à arbitrer

1. Vérifier avec cinq novices si la comparaison muette permet de prédire les quatre états et d’expliquer les deux ordres de relâchement. Tester aussi la commande au pied sur appareils tactiles physiques.
2. Montrer la levée collective en conservant le Do4 comme fil conducteur, après vérification des étouffoirs réellement présents dans les aigus et de la liaison de la tringlerie. Distinguer visuellement la barre de levée et les leviers individuels. Prototyper trois témoins, Do4, une autre note étouffée et une corde aiguë sans feutre. La pédale seule doit lever les deux feutres sans attaque. Une fois la pédale relevée, seul le Do4 reste libre si la touche est tenue. Évaluer les instances et le coût des ombres avant de généraliser. Aucun nouveau son requis.
3. Distinguer une note prolongée d’une corde mise en mouvement par sympathie à partir de mesures ou d’enregistrements dédiés et autorisés. Traiter séparément la demi-pédale, qui demande un modèle de contact progressif. Voir les [sources du cadrage](../../docs/piano-v2/sources-v2-3.md#pedales).
4. Si le nombre de leçons augmente, évaluer une galerie au clavier avec reprise de la dernière étape et chargement différé. Garder les trois onglets actuels.

## Retrouvez la table et les cordes

La branche `codex/piano-v2-3-1` part de la [V2.3 validée](https://github.com/lgasteceau/inside-the-piano/commit/aa14778d030b51314d99f7e64c71772eceeca455). Dans Comprendre, le sélecteur natif « Parcours » permet de revenir au geste. Les cinq lieux et la tenue du Do4 sont prioritaires. Déplier « 8 phases du geste » pour régler la vitesse, mesurer ou changer d’instant.

1. Ouvrir [Table et air](http://127.0.0.1:5685/?mode=comprendre&parcours=apres&etape=table&phase=tenue). Choisir « Situer en 3D ». Le repère A désigne l’appui représenté en coupe. Sa projection en 3D suit la première pointe du chevalet sur la corde centrale du Do4. La table reste opaque tandis que le cadre, les chevilles et les cordes deviennent translucides sur une seconde. Le couvercle est retiré. Les calques d’Anatomie et les cadrages des autres étapes sont indépendants.
2. Sur [Cordes](http://127.0.0.1:5685/?mode=comprendre&parcours=apres&etape=cordes), choisir « Voir la vibration » pour placer silencieusement le geste en tenue. Le point de frappe reste visible près du marteau. Comparer les traits rouges au repos indiqué en pointillés. « Revoir la vibration » rejoue le dessin quatre secondes, sans nouvelle attaque. En mouvement réduit, la comparaison reste fixe.
3. Tenir Do4, changer de lieu, revenir à l’étouffoir, puis relâcher. La question finale donne accès à la pédale forte.

Le schéma accentue le déplacement transversal et ralentit le mouvement. Les trois courbes simplifiées ne prédisent ni la phase relative des cordes, ni leurs modes, ni la décroissance du son. La transparence localise la table. Elle ne représente pas une amplitude mesurée. Voir [Birkett, étude expérimentale du contact sur piano droit](https://pubmed.ncbi.nlm.nih.gov/23556611/), [Yamaha, transfert par le chevalet](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism002.html) et [les limites des sources](../../docs/piano-v2/sources-v2-3.md).

## Après la frappe

Le [cadrage validé](../../docs/piano-v2/cadrage-v2-3.md) au commit `7632464` prolonge le geste sur le Do4 du modèle D. Dans Comprendre, passer de « Le geste » à « Après la frappe ». La position dans les huit phases reste la même. Au repos, « Voir le rebond » place le geste silencieusement. Pour entendre la note, choisir « Tenir Do4 » ou maintenir K. Explorer dans l’ordre souhaité, même sans son. Relâcher sur l’étouffoir, puis rejouer.

Les cinq points de vue sont des lieux du même geste. Changer de lieu ne déclenche aucune frappe. Pour ouvrir directement la table pendant la tenue, utiliser [ce lien](http://127.0.0.1:5685/?mode=comprendre&parcours=apres&etape=table&phase=tenue). Les valeurs de `etape` sont `marteau`, `cordes`, `chevalet`, `table` et `etouffoir`.

La coupe légendée rend visible l’appui des trois cordes sur le chevalet de table. « Situer en 3D » retrouve les cordes dans le piano. Le chevalet de mécanique intervient en amont du marteau. La vibration est amplifiée et ralentie. Le dessin hors échelle illustre le transfert à la table et à l’air sans calcul des modes de vibration ni du champ acoustique. Le son reste celui du Do4 échantillonné. Sa durée est finie. Le texte de phase reste lisible en silence et en mouvement réduit.

## De la pièce au geste

L’onglet Comprendre reprend la dernière vue. Le lien dans chaque fiche d’Anatomie choisit un cadrage du parcours existant. Le geste et Après la frappe partagent leur phase. L’expérience de la pédale démarre au repos.

| Fiche | Vue proposée |
| --- | --- |
| Clavier | Nez de touche |
| Mécanique | Mécanique complète |
| Cordes | Après la frappe · trois cordes |
| Table d’harmonie | Après la frappe · table et air |
| Cadre, chevilles | Cordes au point de frappe |
| Pédales | Pédale forte · départ au repos |
| Meuble, couvercle | Geste du Do4 dans son ensemble |
| WebGL indisponible | Coupe synchronisée |

Comprendre garde la lecture en couleur pleine. La coupe agrandie reste accessible depuis la vignette ou la barre de vues. Un soulignement distingue la vue, les repères, la vitesse et la phase actifs. Les numéros restent visibles sur la frise à deux rangées. Temps simulé ouvre les mesures en millisecondes. Les huit arrêts sont espacés régulièrement, indépendamment de leur durée physique.

La V2.2 intègre [V2.1.1](http://127.0.0.1:5670/) (`401b0fb`) et [Navigation II](http://127.0.0.1:5675/) (`d6a7762`). La première fournit le modèle D, les matières, les optimisations de rendu et les contrôles de la mécanique. La seconde fournit les trois onglets, les neuf pièces et le cadrage à 39°. Les commandes latérales ont un repère vertical discret. Écouter Do4 garde son libellé et sa surface tactile, avec un fond clair au repos.

- **Observer (O)**. Changer de configuration avec la frise. Activer les repères avec L. Choisir une pièce sur le piano pour l’ouvrir dans Anatomie en conservant la cible, les angles et le zoom relatif.
- **Anatomie (N)**. Masquer le clavier, rendre les pédales translucides et isoler la mécanique. Restaurer retrouve les réglages. Observer présente le piano entier. Les masques restent mémorisés dans Anatomie pendant la session. En portrait, la visibilité et l’isolement précèdent la fiche.
- **Comprendre (C)**. Suivre la mécanique du Do4, sa coupe et les huit phases. Maintenir K pour tenir la note. Les changements d’onglet conservent la phase.

## Lancer et contrôler V2.4.1

Après installation des dépendances à la racine, lancer `node studies/piano-v2/build.mjs && node studies/piano-v2/serve.mjs`. Le serveur lit `build/piano-v241` sur la boucle locale, port 5686. Les captures et la galerie de revue dépendent de preuves privées locales, exclues de Git. Les commandes suivantes partent de `studies/piano-v2`. Donner à chaque script un dossier de sortie inédit hors du dépôt sauf à `edge-check.mjs`, `passes.mjs`, `wake-check.mjs` et `envelope.mjs`.

| Script | Contrôle |
| --- | --- |
| `wake-check.mjs` | Mise en veille du piano entier, retour au gros plan, libération après interruption et mouvement réduit. |
| `pedal-check.mjs` | Quatre états, deux ordres, levée collective, mesures du signal, focus, clavier, tactile, repli et changement de leçon. Sans argument, utilise un port temporaire puis le ferme et ne conserve aucune capture. |
| `trail-check.mjs` | Étapes libres, maintien, attaque unique, relâchement, rejeu, mouvement réduit et repli WebGL. |
| `navigation-check.mjs`, `verify.mjs` | Sélection, masques, gestes, raccourcis, audio, frise et retour caméra. Utiliser `PIANO_LAYOUT=pc,tablet,mobile` pour la recette principale. |
| `framing.mjs`, `edge-check.mjs` | Comparaison au serveur V2.4 sur 5685 et recherche de pixels sombres au bord des transitions. |
| `chronology-check.mjs` | Cinq instants mesurés, maintien manuel et retour à la coupe. |
| `transitions.mjs`, `resilience.mjs` | Aller-retour de caméra, repos du rendu, perte WebGL et audio indisponible. |
| `paired.mjs` | Donner à `V24_REFERENCE` le répertoire privé des captures V2.4. Comparaison des empreintes, caméras, phases et écarts de contact. |
| `measure.mjs`, `sync.mjs` | Mesures GPU appariées avec le port 5685 et détection de la frappe, du signal numérique et de la retombée de l’étouffoir. |

### Comparaison du rendu sur PC

Utiliser des dossiers distincts pour chaque série, sans autre tâche GPU en parallèle. Depuis `studies/piano-v2`, les commandes suivantes écrivent dans un répertoire temporaire.

```sh
out=$(mktemp -d)
export PIANO_PHASE=0.44 PIANO_VIEWS=ensemble,action PIANO_WARM=24 PIANO_FRAMES=72
PIANO_ORDERS=AB,BA node measure.mjs "$out/aller"
PIANO_ORDERS=BA,AB node measure.mjs "$out/retour"
PIANO_BURST=1 PIANO_FRAMES=100 PIANO_ORDERS=AB,BA,BA,AB node measure.mjs "$out/libre"
PIANO_PORT=5685 WITNESS_PORT=5686 PIANO_VIEWS=ensemble PIANO_ORDERS=AB,BA,BA,AB node measure.mjs "$out/inverse"
PIANO_ROUTE=pedale PIANO_ORDERS=AB,BA,BA,AB node measure.mjs "$out/parcours"
```

## Performances

À cadrage commun et sans plafond, la médiane GPU du piano entier passe de 3,57 à 3,56 ms. À 60 Hz, la candidate coûte davantage sur les trois séries, y compris après inversion des ports. La cause reste indéterminée. Les 389 appels et 1 417 071 triangles sont inchangés. Dans la leçon, la nouvelle vue de trois quarts montre le dessous du couvercle et ajoute sa passe de reflet. Elle conserve environ 60 images/s sur cet ordinateur. Le gain vérifié porte sur les images évitées après le retour de la touche. En 1,75 s sans pédale, le nombre de rendus supplémentaires passe de 105 à zéro dans les deux vues. Contrôle final sur deux pages de la seule V2.4.1, en AB puis BA à 60 Hz, avec les mêmes 72 images et 24 de chauffe. Les médianes GPU sont de 6,36 et 7,04 ms. Nouvelle comparaison V2.4 → V2.4.1 sans plafond en AB puis BA, 100 images par passage, 3,35 → 3,35 ms.


PC, 1 440 × 900, Chrome 154 sur Apple M5, Metal, DPR 1. Même pose de frappe (0,44), même orbite, mêmes caméras et dimensions de rendu. A désigne V2.4 et B désigne V2.4.1. La première série enchaîne AB puis BA, la deuxième BA puis AB. Chaque passage mesure 72 images après 24 images de chauffe. Les durées sont présentées dans le même sens, témoin puis candidate. Une série supplémentaire inverse les ports et la création des pages. La mesure sans plafond désactive la synchronisation verticale et utilise 100 images par passage. Les trois dernières séries utilisent AB, BA, BA, AB. La dernière compare les deux vues au repos dans la leçon. Le cadrage du piano entier change.

Les durées en millisecondes donnent la médiane puis le 95ᵉ percentile. Le CPU mesure la soumission des commandes de rendu et le GPU leur exécution via EXT_disjoint_timer_query_webgl2. L’intervalle entre deux soumissions inclut le rythme de l’écran. Les appels et triangles sont des médianes par image. Les quatre premières séries isolent la scène 3D commune. La dernière mesure la rotation en contexte. Les passages avec ports inversés sont réordonnés pour conserver la même présentation.

### 60 Hz · AB puis BA

|Vue|Version|Images/s|Intervalle (ms)|CPU (ms)|GPU (ms)|> 25 ms|Appels|Triangles|
|---|---|---|---|---|---|---|---|---|
|Piano entier|2.4|60,01|16,70 / 18,50|2,70 / 3,10|5,15 / 6,61|0|389|1 417 071|
|Piano entier|2.4.1|60,00|16,70 / 18,40|2,60 / 2,90|6,54 / 9,23|0|389|1 417 071|
|Mécanique|2.4|60,07|16,70 / 18,50|1,00 / 1,50|4,11 / 7,75|0|212|183 927|
|Mécanique|2.4.1|59,98|16,70 / 18,40|1,00 / 1,50|4,19 / 6,67|0|212|183 927|

### 60 Hz · BA puis AB

|Vue|Version|Images/s|Intervalle (ms)|CPU (ms)|GPU (ms)|> 25 ms|Appels|Triangles|
|---|---|---|---|---|---|---|---|---|
|Piano entier|2.4|60,13|16,60 / 20,40|2,90 / 7,30|5,61 / 8,56|1|389|1 417 071|
|Piano entier|2.4.1|60,03|16,70 / 18,60|2,80 / 4,00|5,86 / 6,76|0|389|1 417 071|
|Mécanique|2.4|60,07|16,70 / 18,40|1,00 / 1,20|4,26 / 6,57|0|212|183 927|
|Mécanique|2.4.1|60,03|16,50 / 18,50|1,10 / 1,60|4,01 / 7,71|0|212|183 927|

### 60 Hz · ports inversés

|Vue|Version|Images/s|Intervalle (ms)|CPU (ms)|GPU (ms)|> 25 ms|Appels|Triangles|
|---|---|---|---|---|---|---|---|---|
|Piano entier|2.4|60,00|16,70 / 18,30|3,20 / 3,50|6,40 / 8,43|0|389|1 417 071|
|Piano entier|2.4.1|60,02|16,70 / 18,60|3,00 / 3,30|8,66 / 10,21|0|389|1 417 071|

### Sans plafond

|Vue|Version|Images/s|Intervalle (ms)|CPU (ms)|GPU (ms)|> 25 ms|Appels|Triangles|
|---|---|---|---|---|---|---|---|---|
|Piano entier|2.4|188,32|5,10 / 7,20|4,80 / 7,00|3,57 / 5,38|0|389|1 417 071|
|Piano entier|2.4.1|192,34|5,00 / 7,10|4,80 / 6,70|3,56 / 4,98|0|389|1 417 071|
|Mécanique|2.4|453,57|2,40 / 3,70|2,20 / 3,50|2,49 / 3,94|1|212|183 927|
|Mécanique|2.4.1|505,43|2,00 / 3,60|1,70 / 3,40|2,35 / 3,73|0|212|183 927|

### En contexte · Pédale forte

|Vue|Version|Images/s|Intervalle (ms)|CPU (ms)|GPU (ms)|> 25 ms|Appels|Triangles|
|---|---|---|---|---|---|---|---|---|
|Étouffoir|2.4|60,03|16,60 / 18,30|1,10 / 1,60|4,53 / 6,42|0|196|180 543|
|Étouffoir|2.4.1|60,00|16,70 / 18,20|0,90 / 1,10|3,83 / 8,50|0|196|180 543|
|Piano entier|2.4|60,00|16,70 / 18,20|2,80 / 3,40|5,56 / 6,51|0|280|960 797|
|Piano entier|2.4.1|59,98|16,70 / 18,30|3,00 / 3,40|5,94 / 8,77|0|386|1 404 703|

### Recette

171 tests passent, ainsi que TypeScript, la compilation et le lint. Les 19 vues mécaniques sont identiques au témoin octet pour octet. La galerie ajoute 23 paires de navigation, 27 d’Après la frappe et 24 de la pédale. Les 36 transitions ne présentent aucun bord sombre. Les quatre états et les deux ordres de relâchement passent sur cinq formats, avec un seul fichier C4.mp3. Sur les 21 cycles à chaud sur 24, la médiane entre dessin de la frappe et signal numérique est de 8,15 ms. À vérifier sur écran tactile physique et GPU plus modeste.

Une touche tenue en vue entière générait également 89 rendus entre deux captures identiques. La scène s’endort maintenant dès que la pose est stable. Après stabilisation, le test sur PC et mobile constate zéro rendu supplémentaire en 2,5 s. Le retour au gros plan reprend la vibration sans nouvelle attaque. Après perte de focus, la minuterie de la comparaison interrompue ne coupe pas la touche suivante.

## Archives de la V2.1.1

Les liens, commandes de production des planches et résultats historiques qui suivent se rapportent aux sources de la branche témoin `codex/piano-v2-1-1`.


Dernière passe de finition du Do4, validée par Loïc le 24 décembre 2026 sur `codex/piano-v2-1-1`. La [V2.1 validée par Loïc](http://127.0.0.1:5660/) reste disponible au [commit b9ccdc8](https://github.com/lgasteceau/inside-the-piano/commit/b9ccdc88fafd055887bff2b59e0f33495316ea86). La [variante D](../grand-d/README.md), la [mécanique validée](../grand-key/README.md), la [maquette Ivoire & Papier](../../docs/piano-v2/README.md), les leçons et la V1 gardent leurs propres points d’entrée. L’étude reste limitée au Do4 du piano à queue.

[Manipuler le piano](http://127.0.0.1:5670/) · [Voir la mécanique](http://127.0.0.1:5670/?mode=comprendre&phase=echappement&plan=detail&detail=escape) · [Comparer aux photos](http://127.0.0.1:5670/review/index.html?photo=levers-rouleau#photos) · [Suivre l’étouffoir](http://127.0.0.1:5670/review/index.html?instant=levee#reglage) · [Comparer en mouvement](http://127.0.0.1:5670/review/rotation.webm) · [Film du parcours](http://127.0.0.1:5670/review/geste.webm) · [Historique privé](http://127.0.0.1:5469/?page=history&id=pianov211)

## Examiner la finition

Dans la [planche à taille native](http://127.0.0.1:5670/review/matieres.png), afficher les pixels à 100 %. Sur la [planche du rouleau](http://127.0.0.1:5670/review/planche-levers.png), vérifier le bord du cuir, le feutre au contact de l’insert et le fil vertical dans le montant. Sur [la couronne du marteau](http://127.0.0.1:5670/review/index.html?photo=head-noyau#photos), régler la loupe puis faire glisser la vue. La rotation interactive se fait dans la scène accessible depuis la colonne de droite.

La V2.1.1 conserve la navigation, la direction artistique, les objectifs de caméra, les huit phases, les pièces porteuses et la chronologie audio de la V2.1. Les changements portent sur les surfaces, la lumière de contact et le coût de rendu. Le comparateur privé sert à la revue. Les photos, films, résultats de mesure et exports Timeline restent hors Git.

- [wool.ts](wool.ts) calcule une tuile périodique de fibres courbes de 16 mm et filtre leurs pentes. Le feutre suit la couronne. Le cuir se déroule autour du rouleau, avec une tranche et une piste de roulement distinctes. Les brins libres de [nap.ts](nap.ts) s’estompent à distance. Leurs dimensions sont des choix de rendu.
- [maple.ts](maple.ts) module les cernes, le fil, les rayons et les pores. Le sens de coupe accompagne chaque pièce de l’assemblage du marteau et du chevalet jusque dans les maillages regroupés. Le pied et le montant ont leur propre débit.
- [contact.ts](contact.ts) lit la profondeur sur deux spirales complémentaires. [seats.ts](seats.ts) évalue la distance au rouleau, au bâton, au pilote et aux trois cordes dans les repères mobiles. Ce complément d’ombre est approximatif, surtout hors champ. Il utilise l’axe neutre des cordes. La compression des garnitures reste à modéliser.
- [vertices.ts](vertices.ts) réindexe les lots statiques compatibles par égalité exacte des positions et des normales. La lumière de la mécanique réutilise sa carte d’ombres pendant une rotation sans changement de pose. La mise à jour reprend dès le mouvement. La passe de finition utilise la couleur résolue du tampon multiéchantillonné. Le sol de studio passe après les surfaces opaques.
- [finish.test.ts](finish.test.ts) vérifie la reproductibilité, les dégagements, les repères d’appui et la conservation des données après indexation. [landings.mjs](landings.mjs) compare les matrices des pièces aux cinq mêmes instants dans les deux versions. [Les mesures](http://127.0.0.1:5670/review/index.html#mesures) distinguent cadence affichée, débit en charge et variation de l’écart à une référence suréchantillonnée.

## Essayer le geste

1. Dans **Observer**, tourner l’instrument, zoomer et choisir une pièce. Passer de Fermé à Ouvert, Démonté puis [Éclaté](http://127.0.0.1:5670/?configuration=eclate). Jouer. Les ensembles se rapprochent. Le geste démarre après soumission de la vue assemblée. Au retour, vérifier la même orientation, les calques et les repères.
2. Choisir Clavier puis **Centrer**. Cliquer sur le [Do4](http://127.0.0.1:5670/?piece=keys&macro=1) ou le maintenir enfoncé. Le glissement fait tourner la vue. La molette ou le pincement change le zoom.
3. Choisir **De la touche au marteau**. La caisse devient transparente, la mécanique occupe la scène. Suivre la course du bâton sous le rouleau au ralenti, ou passer d’un arrêt au suivant. Essayer **Détail** puis **En place**.
4. Appuyer sur **Temps simulé**. La frise principale accorde une place égale aux huit phases. Le panneau situe les événements dans le temps et propose cinq arrêts silencieux, dont le [départ de levée](http://127.0.0.1:5670/?mode=comprendre&plan=detail&detail=mute&phase=levee) et le [retour du feutre](http://127.0.0.1:5670/?mode=comprendre&plan=detail&detail=mute&phase=etouffement). Les temps décrivent le geste automatique. Une tenue libre dépend du doigt.
5. Ouvrir la [coupe](http://127.0.0.1:5670/?mode=comprendre&plan=coupe&phase=retour). Glisser sur le schéma ou la frise. Sur ordinateur et tablette, la petite vue 3D suit le geste. Passer en mode Observer puis revenir. L’arrêt, la pièce sélectionnée et le cadrage personnel restent en mémoire. Une lecture en cours se met en pause au changement de mode.

**Clavier.** O et C changent de mode. Espace lance ou suspend la lecture. K maintient le Do4. Page précédente et Page suivante changent de phase. Les flèches servent à la rotation ou, lorsque la frise a le focus, au déplacement d’une phase. Les touches +, − et R contrôlent le zoom et le retour au cadre initial. Le menu détaille les raccourcis et permet de copier le lien vers la vue active.

**Tactile.** Utiliser un doigt pour tourner, deux pour déplacer ou pincer. En petit format, faire défiler depuis le texte ou l’en-tête. Les descriptions scientifiques et les huit noms d’étape restent les mêmes. Les repères secondaires s’effacent s’ils se chevauchent. Les pédales sont décrites et restent levées.

## Réglage et temps du geste

Les réglages de la colonne V2.1 s’appliquent aussi à la V2.1.1. La [V2.0](http://127.0.0.1:5650/) figure dans ce tableau pour retracer le réglage de la levée.

[regulation.ts](regulation.ts) réutilise les pivots de la [mécanique Do4](../grand-key/motion.ts). Les réglages de référence viennent du _Grand Piano Regulation Manual_ de Kawai. L’enveloppe du piano D est proche des dimensions d’un [Yamaha GB1K](https://europe.yamaha.com/en/musical-instruments/pianos/products/grand-pianos/gb1k/specs.html). Les réglages ci-dessous sont une transposition pédagogique. Aucun de ces chiffres ne vient d’un relevé sur un GB1K.

| Repère du manuel                                                                                                                     |     V2.0 |     V2.1 | Interprétation                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------: | -------: | ------------------------------------------------------------------ |
| [Enfoncement de touche blanche, p. 13](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=13) | 10,10 mm | 10,10 mm | Bas de la plage de 10,1 à 10,3 mm                                  |
| [Distance au repos, p. 17](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=17)             |    46 mm |    46 mm | Sommet du marteau aux cordes                                       |
| [Départ de la levée, p. 24](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=24)            |  ≈ 34 mm |    23 mm | Écart entre marteau et cordes au début de la montée de l’étouffoir |
| [Échappement, p. 15](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=15)                   |  1,35 mm |  1,50 mm | Choix du médium dans la figure                                     |
| [Attrape, p. 20](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=20)                       |    15 mm |    15 mm | Distance aux cordes après le rebond                                |

La recherche par dichotomie du point à 23 mm donne une touche enfoncée de 4,02 mm dans cette géométrie. Le retour du feutre sur les cordes intervient au même enfoncement. Le marteau soutenu par le levier de répétition est alors à 21,23 mm. Le calcul du pilote, des butées et des contacts impose les poses. La chute statique sous pression très lente, la souplesse des matériaux, le frottement et les forces restent à examiner avec un technicien. Les vibrations sont ralenties et amplifiées. La coupe simplifie les épaisseurs.

[clock.ts](clock.ts) reprend les durées de [lecture du Do4](../grand-key/playback.ts). Le geste automatique prévoit le départ de levée vers 42 ms, l’échappement à 84 ms, la frappe à 86 ms, le début du relâchement à 550 ms, le contact du feutre vers 634 ms et le repos à 690 ms. À 60 images par seconde, les 2 ms de vol libre exigent le ralenti ou le pas à pas pour distinguer l’échappement de la frappe. Le ralenti vise 1 940 ms à la frappe et 4 510 ms au repos. Les temps affichés gardent la référence du geste réel simulé.

Le [moteur audio V1](../../src/lib/audio/audioEngine.ts) initialise neuf échantillons locaux et joue le C4 à vélocité 0,72. Le pas vers Frappe déclenche l’attaque. La consultation, le défilement continu et la marche arrière restent silencieux. Le retour du feutre commande le relâchement musical. L’enveloppe et la réverbération peuvent rester audibles ensuite. La sonde AudioWorklet observe le graphe numérique avant la sortie physique.

## Construction et lecture des images

- [rig.ts](rig.ts), [linkage.ts](linkage.ts), [hardware.ts](hardware.ts), [pilot.ts](pilot.ts) et [repetition.ts](repetition.ts) construisent les leviers, rouleau, fourche, bagues et axes, vis, pilote percé, supports et ressort du Do4. Le bâti de démonstration facilite la lecture de la note isolée. Les modèles du [catalogue Renner, p. 12](https://rennerusa.com/wp-content/uploads/2021/07/Renner-USA-Piano-Action-Parts-Catalog.pdf#page=12) et [p. 26](https://rennerusa.com/wp-content/uploads/2021/07/Renner-USA-Piano-Action-Parts-Catalog.pdf#page=26) servent de références pour le ressort et la présentation.
- [stock.ts](stock.ts), [nap.ts](nap.ts) et [surfaces.ts](surfaces.ts) placent les veines, le bois de bout, le relief des feutres, le cuir et le brossage du métal dans le repère des pièces. Les ombres de proximité complètent l’éclairage. La laque et les alliages reflètent le studio selon le regard. Les photographies restent dans la galerie privée. La scène est procédurale.
- [Stage.tsx](Stage.tsx) rend à la demande. [filter.ts](filter.ts) double la définition des détails sur une cible compatible, sous deux millions de pixels et à densité modérée. La [vignette](vignette.ts) de la grande coupe utilise au maximum 24 % des pixels du tampon principal. Elle disparaît sur téléphone. [Paper.tsx](Paper.tsx) reste disponible en cas de perte de WebGL.
- [camera.ts](camera.ts), [layers.ts](layers.ts) et [casing.ts](casing.ts) séparent l’interpolation du regard de la rotation autour des charnières, du déplacement de la béquille et de l’éclaté. La présentation éclatée est une convention de lecture. [visit.ts](visit.ts) gère les interruptions, la mémoire des cadrages et le retour après audition.
- [regulation.test.ts](regulation.test.ts) parcourt 10 001 poses analytiques. [interference.test.ts](interference.test.ts) interroge les triangles des pièces et des voisins de D aux positions échantillonnées. Les contacts voulus, les garnitures compressibles et les assemblages fixes ont des règles dédiées. Ce contrôle discret laisse ouverts les phénomènes entre poses et les déformations.

## Trois colonnes, droits et précision

Les trois champs rapprochent une photographie, le témoin V2.1 et le candidat V2.1.1 au repos. Chaque sujet comporte trois cadrages. [landmarks.mjs](landmarks.mjs) consigne les repères choisis et les cadres. [angles.mjs](angles.mjs) vérifie que la projection, l’orientation, le zoom et la position des deux rendus sont les mêmes. Les prises de vue de référence sont en perspective inconnue. Le rapprochement emploie une caméra orthographique, un recadrage proportionnel et les marges nécessaires. Aucun étirement local. L’erreur affichée est la distance entre deux repères rapportée à la largeur du cadre. Un point unique ne suffit pas à vérifier l’angle.

| Planche                                                                  | Photographie d’origine                                                                                                                                | Auteur et statut                                                                                          | Limite principale                                                               |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [Bâton et rouleau](http://127.0.0.1:5670/review/planche-levers.png)      | [Calgary · mécanismes](https://commons.wikimedia.org/wiki/File:Grand_piano_action_-_lots_of_levers,_at_piano_shop_Steinway_Pianos_of_Calgary.jpg)     | Rhona-Mae Arca · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)                                | Plusieurs mécaniques en enfilade, modèle inconnu                                |
| [Chevalet de mécanique](http://127.0.0.1:5670/review/planche-berlin.png) | [Berlin · action d’un piano à queue](https://commons.wikimedia.org/wiki/File:Berlin-_Musical_instruments-_Action_of_the_Grand_Piano_-_4050.jpg)       | © Jorge Royan / http://www.royan.com.ar / [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Support commun à plusieurs notes                                                |
| [Échappement](http://127.0.0.1:5670/review/planche-reglage.png)          | [Double échappement](https://commons.wikimedia.org/wiki/File:Double_escapement1.jpg)                                                                  | Gérard Delafond · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)                         | Numéros présents sur le cliché, modèle inconnu                                  |
| [Marteau](http://127.0.0.1:5670/review/planche-head.png)                 | [Marteaux Boston à Calgary](https://commons.wikimedia.org/wiki/File:Grand_piano_action_-_Piano_Hammers,_at_piano_shop_Steinway_Pianos_of_Calgary.jpg) | Rhona-Mae Arca · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)                                | Série et registre non précisés                                                  |
| [Étouffoir](http://127.0.0.1:5670/review/planche-etouffoir.png)          | [Piano hammers](https://commons.wikimedia.org/wiki/File:Piano_hammers.jpg)                                                                            | Jean-Etienne Poirrier · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)                   | Matières seulement. Deux cordes filées du grave contre trois cordes nues du Do4 |
| [Ensemble](http://127.0.0.1:5670/review/planche-mim.png)                 | [Flügelmechanik MIM](https://commons.wikimedia.org/wiki/File:Fl%C3%BCgelmechanik_MIM.jpg)                                                             | Museumsinsulaner · domaine public                                                                         | Mécanique de musée, modèle inconnu                                              |

Les fichiers originaux restent intacts et privés hors Git. Les recadrages sont placés sous les licences d’origine, avec attribution et renvoi aux fiches. Le code de la galerie n’accorde aucun droit supplémentaire sur ces photographies.

## Construire en local

Après installation des dépendances du verrou et de Chrome, depuis le worktree isolé. Choisir un port libre. Les dossiers de preuves doivent être neufs et privés, hors du dépôt.

```sh
umask 077
export Z=studies/piano-v2
export PIANO_PORT=5673
export WITNESS_PORT=5660
export PIANO_DIST="$(mktemp -d "$HOME/.local/piano-v211.XXXXXX")"
node "$Z/build.mjs"
node "$Z/serve.mjs" "$PIANO_PORT"
```

Ce build fonctionne seul. Pour préparer la revue, construire avec `VITE_REVIEW=1` et indiquer à `serve.mjs` le futur dossier `PIANO_REVIEW`. Seuls les fichiers autorisés de la démo et de la galerie répondent sur `127.0.0.1`. Les vues `?capture&temoin=…` servent à la comparaison, le paramètre `?inspect` aux sondes.

## Reproduire les contrôles

Dans un second terminal avec les mêmes variables et un dossier neuf. Les tests Playwright sont sans fenêtre et utilisent des profils temporaires. Le port 3100 doit être libre pour la V1.

```sh
umask 077
export PIANO_RUNS_DIR="$(mktemp -d "$HOME/.local/piano-v211-tests.XXXXXX")"
R="$PIANO_RUNS_DIR"
node_modules/.bin/tsc --noEmit -p "$Z/tsconfig.json"
node_modules/.bin/biome check "$Z"
PIANO_N=200 PIANO_CONTACTS="$R/contact.txt" npm test
npm run typecheck
npm run lint
npm run build
npm run test:e2e -- --output "$R/v1"
node "$Z/verify.mjs" "$R/final-ui"
node "$Z/chronology-check.mjs" "$R/final-chronology"
node "$Z/resilience.mjs" "$R/final-resilience"
node "$Z/screens.mjs" "$R/final-screens"
node "$Z/transitions.mjs" "$R/final-transitions"
node "$Z/configurations.mjs" "$R/final-config"
```

Les contrôles suivants nécessitent le serveur V2.1 sur 5660 et `V21_RUNS`, racine privée de ses captures approuvées. Chaque série inspecte les poses et les empreintes des fichiers. Les mesures de rendu et de son s’exécutent successivement, en limitant les autres charges graphiques.

```sh
export WITNESS_PORT=5660
PIANO_PORT="$WITNESS_PORT" node "$Z/transitions.mjs" "$R/witness-transitions"
V21_ANGLES="$V21_RUNS/final-angles" node "$Z/angles.mjs" "$R/final-angles"
V21_REFERENCE="$V21_RUNS/final-pairs" node "$Z/paired.mjs" "$R/final-pairs"
node "$Z/landings.mjs" "$R/final-contacts"
PIANO_FRAMES=40 node "$Z/shimmer.mjs" "$R/final-shimmer"
PIANO_SHOTS="escape strike" PIANO_PHASE=.34 PIANO_FRAMES=48 node "$Z/shimmer.mjs" "$R/final-shimmer-trip"
PIANO_SHOTS="escape strike mute" PIANO_PHASE=.44 PIANO_FRAMES=48 node "$Z/shimmer.mjs" "$R/final-shimmer-hit"
PIANO_SHOTS=escape PIANO_PHASE=.79 PIANO_FRAMES=48 node "$Z/shimmer.mjs" "$R/final-shimmer-return"
PIANO_SHOTS="escape strike" PIANO_PHASE=.292 PIANO_TO_PHASE=.442 PIANO_FRAMES=51 node "$Z/shimmer.mjs" "$R/final-shimmer-sweep"
PIANO_VIEWS=ensemble,clavier,cordes,action,ghost,escape,strike,mute PIANO_WARM=36 node "$Z/measure.mjs" "$R/bench-desktop"
PIANO_VIEWS=cordes,clavier,ensemble,escape,strike PIANO_ORDERS=BA,AB,AB,BA PIANO_WARM=36 PIANO_FRAMES=120 node "$Z/measure.mjs" "$R/bench-repeat"
PIANO_BURST=1 PIANO_VIEWS=ensemble,strike,escape PIANO_ORDERS=AB,BA,BA,AB,AB,BA PIANO_FRAMES=240 PIANO_WARM=72 node "$Z/measure.mjs" "$R/bench-burst"
PIANO_BURST=1 PIANO_VIEWS=clavier,cordes,ensemble PIANO_ORDERS=BA,AB,AB,BA,BA,AB PIANO_WARM=72 PIANO_FRAMES=240 node "$Z/measure.mjs" "$R/bench-extra"
PIANO_BURST=1 PIANO_VIEWS=escape,strike PIANO_PHASE=.34 PIANO_ORDERS=BA,AB,AB,BA,BA,AB PIANO_WARM=72 PIANO_FRAMES=240 node "$Z/measure.mjs" "$R/bench-trip"
for layout in tablet mobile; do
  PIANO_LAYOUT="$layout" PIANO_VIEWS=ensemble,action,escape,strike PIANO_FRAMES=92 PIANO_WARM=28 node "$Z/measure.mjs" "$R/bench-$layout"
done
for edition in witness-sync sync; do
  port="$PIANO_PORT"
  if [ "$edition" = witness-sync ]; then port="$WITNESS_PORT"; fi
  PIANO_PORT="$port" node "$Z/sync.mjs" "$R/$edition-desktop"
  for layout in tablet mobile; do
    PIANO_PORT="$port" PIANO_LAYOUT="$layout" PIANO_RUNS=ensemble:real:3,action:real:4,action:slow:2,coupe:real:3,coupe:slow:2 node "$Z/sync.mjs" "$R/$edition-$layout"
  done
done
node "$Z/film.mjs" "$R/film"
PIANO_FILM_DIR="$R/film" node "$Z/film-check.mjs" "$R/decoded"
```

Le test `PIANO_BURST=1` désactive la limitation de cadence dans une session dédiée. Le débit ainsi obtenu renseigne sur la charge de calcul. La fréquence variable du GPU, les fenêtres et la charge système influencent les temps. Pour la fluidité visible, consulter les passages ordinaires avec rafraîchissement actif. `PIANO_TO_PHASE` fait progresser la mécanique à caméra fixe par intervalles égaux de phase, indépendamment de la durée physique de chaque phase.

Le film du parcours enregistre uniquement la page Playwright de cette étude et son mixage numérique. La compensation facultative `PIANO_MOVIE_OFFSET` en millisecondes s’applique à cette seule piste d’enregistrement après essai du délai de capture. Le lecteur de contrôle du WebM de Chrome replace les attaques sur les horodatages des blocs Opus et repère la première image encodée après le transfert du geste. Ce rapprochement reste approximatif à la cadence de capture. Employer [sync.mjs](sync.mjs) pour les mesures de synchronisation. [shimmer.mjs](shimmer.mjs) compare les résidus de luminance de deux rotations avec et sans suréchantillonnage. Sa lecture de pixels est séparée des mesures de cadence de [measure.mjs](measure.mjs). Les résultats mobiles sur ordinateur correspondent à la taille, à la densité et au tactile simulés.

La rotation comparative nécessite un exécutable `ffmpeg` avec VP9, accessible dans le chemin de commande ou via `FFMPEG`. Pour fabriquer les planches, `PIANO_PHOTOS` doit contenir les six originaux autorisés et un fichier de provenance JSON par sujet de [documents.mjs](documents.mjs). Chaque paire de fichiers porte le nom de la clé, suivi de `.jpg` et `.json`. Le JSON fournit `name`, `title`, `source`, `licence`, `author` et `sha256`. Vérifier les droits et la correspondance aux originaux avant toute substitution. La galerie est facultative.

```sh
export PIANO_MOVIE="$R/film/geste.webm"
export PIANO_REVIEW="$R/review"
PIANO_DRAFT=1 node "$Z/review.mjs" "$R/brouillon"
PIANO_REVIEW="$R/brouillon" node "$Z/rotation.mjs" "$R/rotation"
export PIANO_ROTATION="$R/rotation/rotation.webm"
node "$Z/review.mjs" "$PIANO_REVIEW"
node "$Z/plates.mjs" "$R/plates"
cp "$R/plates/"*.png "$PIANO_REVIEW/"
node "$Z/review-check.mjs" "$R/layouts"
node "$Z/links.mjs" "$R/links"
env -u PIANO_REVIEW node "$Z/review-check.mjs" "$R/live"
```

[rotation.mjs](rotation.mjs) crée le film comparatif muet à partir des deux scènes. Chaque paire est vérifiée avant encodage. La variable `FFMPEG` peut indiquer un exécutable local avec prise en charge MJPEG et VP9. Pour une revue sans ce film, omettre les trois lignes qui préparent le brouillon, lancent la rotation et définissent `PIANO_ROTATION`.

Le dernier passage interroge vraiment le serveur de revue sans substitution. Il faut l’avoir lancé avec le même chemin `PIANO_REVIEW`.

## Crédits complémentaires

[Yamaha, mécanisme du piano à queue](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism003.html) · [Yamaha, rôle des étouffoirs](https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/) · [Dossier mécanique et sources](../grand-key/README.md) · [Salamander Grand Piano d’Alexander Holm](../../public/audio/salamander/credits.txt), CC BY 3.0 · [Licences graphiques](../../docs/piano-v2/README.md#crédits).
