# Inside the Piano · De la préproduction locale à la comparaison des instruments

Point de départ — [audit transversal V2.6.4 et inventaire V1](audit-transversal-v2-6-4.md), validé en `ffb397f`. La [V2.7.0](../../studies/piano-v2/V270.md) a été validée par Loïc et vérifiée sur GitHub en `d04f014`. La [V2.7.1](../../studies/piano-v2/V271.md) a été validée par Loïc et vérifiée sur GitHub en `4a4d6d9`. La [V2.7.2](../../studies/piano-v2/V272.md) a été validée et sauvegardée sur GitHub en `a567bc4`. La [V2.7.3](../../studies/piano-v2/V273.md) a été validée et sauvegardée sur GitHub en `103e8be`. L’[audit V2.8.0](audit-photorealisme-v2-8-0.md) a été validé et sauvegardé en `38efb83`. La [V2.8.1](../../studies/piano-v2/V281.md) est validée avec la finition C. Les seuils futurs ci-dessous sont des objectifs proposés. Chaque jalon demande sa propre décision avant réalisation.

## V2.7.0 · Pouvoir reproduire et identifier ce qu’on teste

Garder Next et la production V1 intacts. Compiler l’entrée Vite de la visite avec les dépendances verrouillées du dépôt. Livrer un dossier autonome, contrôler ses empreintes, limiter le serveur à la boucle locale et maintenir le refus d’indexation. Une seule CI doit éprouver les deux produits lors de la revue.

**Sortie attendue.** Deux builds dans le même environnement concordent. Un fichier altéré bloque la lecture. Observer, Anatomie, galerie, cinq entrées directes, licences et Do4 passent en navigateur isolé, sans requête externe. Confirmer ensuite sur le premier événement GitHub éligible. Aucun basculement de trafic.

## V2.7.1 · Afficher la galerie avant de payer le coût des scènes

La galerie V2.6.4 chargeait 1 479 Kio de JavaScript sur le serveur local. Reprendre la mesure sur V2.7.0 avec le même protocole. Différer le moteur, les modèles et les instruments de mesure jusqu’à l’intention de visite. Préserver la priorité d’un lien direct et prévoir une reprise après échec de chargement.

**Critères.** Viser au moins 50 % de JS en moins à froid dans la galerie, zéro contexte WebGL et zéro MP3 avant choix. Mesurer aussi du clic à la première manipulation possible pour chaque parcours, les tâches longues et la reprise à chaud. Comparer A/B puis B/A, mêmes appareils, cache, résolution et scènes. Publier médiane et p95 des temps d’image et GPU quand disponible. Les 4,65 et 8,07 ms GPU d’Observer ouvert dans l’audit sont un repère local. Examiner tout recul reproductible supérieur à 10 % avant acceptation. Après chauffe et 30 allers-retours, vérifier contextes, mémoire sans références de test retenues, absence de rendu continu au repos et hors vue. Inclure Safari, Firefox et téléphone réel avant de réduire la qualité des matières.

**Bilan validé.** Sur le même poste, 352 568 octets JS au lieu de 1 515 023 en galerie (−76,7 %), aucun appel WebGL ni MP3. Premier clic vers Le geste en 818 ms contre 794 ms. Le module audio à la demande baisse de 29,9 %. Les tâches longues de construction de la mécanique restent à traiter séparément. Les [mesures comparatives](../../studies/piano-v2/V271.md) précisent les contrôles sur 30 cycles, les variations GPU et les limites réseau et appareils. Après les 30 tours, un contexte actif, 107 géométries et 11 textures au retour sur Le geste. Le surcoût GPU du piano entier avec deux pages ouvertes ne se retrouve pas en visite isolée. Contre-vérifier sur un second appareil et conserver les matières actuelles. La recette multi-navigateur et mobile physique reste ouverte.

## V2.7.2 · Rendre les cinq questions accessibles

Limiter les raccourcis à leur zone active ou proposer désactivation et remappage. Rejouer le cas de la lettre N hors scène, les formulaires, la sortie de dialogue et le retour depuis Anatomie. Donner le résultat d’une action en texte, y compris sans son. Avec WebGL indisponible ou perdu, proposer une lecture guidée avec commandes HTML, schémas et valeurs. Priorité à Répétition et aux registres.

**Critères.** Parcourir et quitter chaque leçon au clavier, suivre le focus à 320 px et avec zoom, tester VoiceOver et NVDA, mouvement réduit, contraste et tactile. Sans GPU, distinguer les trois situations de répétition et leurs 1, 2 et 2 impacts, comparer les cordes et lire les quatre états de la pédale. Aucun raccourci à lettre active hors contexte.

**Bilan validé.** [Journal V2.7.2](../../studies/piano-v2/V272.md). Les raccourcis sont locaux à la zone de travail et désactivables. La répétition sans WebGL réutilise le calcul des contacts pour les trois retours. La galerie conserve 76,5 % d’économie JS par rapport à V2.7.0. Les contrôles automatisés couvrent 96 configurations de mise en page, avec ou sans 3D. Avant diffusion, valider le ressenti au clavier, les annonces réelles VoiceOver et NVDA, le zoom natif texte seul et les contrastes sur appareils physiques. Le test Chromium ne certifie pas la conformité.

## V2.7.3 · Rendre les preuves lisibles au point d’usage

Distinguer sur chaque vue observation, donnée publiée, modèle réglé et schéma amplifié. Harmoniser le vocabulaire, les unités et les origines temporelles. Le relâchement à 550 ms depuis le début du geste correspond à 464 ms depuis l’impact à 86 ms. Séparer enveloppe numérique du Do4, animation et acoustique de salle. D est un petit queue illustré aux proportions inspirées du GB1K. Le plan de Stulov concerne l’Estonia-Minion. Aucun seuil de réarmement universel.

**Critères.** Chaque nombre renvoie à une source ou à une hypothèse explicite. Faire relire les contacts par un technicien. Vérifier auprès d’élèves qu’ils savent expliquer ce qui vibre, ce qui a été mesuré et pourquoi la seconde frappe peut échouer. Repartir des dossiers [propagation](sources-v2-3.md), [cordage](sources-v2-5.md) et [répétition](sources-v2-6.md).

**Bilan validé.** [Journal V2.7.3 et protocole](../../studies/piano-v2/V273.md). Chaque parcours précise son origine temporelle et ses limites dans Sources. La courbe de pédale distingue le retour du doigt (+464 ms après l’attaque) du contact du feutre (environ +548 ms sans pédale). La répétition propose directement la 3D et le schéma comparatif, y compris sur machine compatible. La validation des contacts sur instrument et les essais avec élèves restent à organiser avant diffusion.

## V2.8 · Photoréalisme sélectif

**V2.8.0 validée.** [Sept planches](http://127.0.0.1:5703/) et [diagnostic, références, mesures et critères](audit-photorealisme-v2-8-0.md). Quatre étapes indépendantes, sans changement du modèle dans cet audit.

**V2.8.1 · C retenue par Loïc et sauvegardée sur GitHub en [`cd461d1`](https://github.com/lgasteceau/inside-the-piano/commit/cd461d1a2f40b0255f69ae6033ca76e0e50de370).** [Comparer A/B/C](http://127.0.0.1:5704/) · [Planche de trois photos](http://127.0.0.1:5705/) · [Résultats et limites](../../studies/piano-v2/V281.md). C ouvre la visite du témoin sur 5704. La brillance subsiste, le reflet des montants est adouci sur les deux flancs et les noirs du pupitre et du clavier sont plus lisibles. B isole la lumière. A correspond au pixel près à V2.7.3 sur les trois cadrages testés. Les liens directs et les bascules à chaud concordent. Les mesures sur Apple M5 à 1 440 × 900 donnent environ 60 images/s. Le p95 GPU de C atteint 10,89 ms en ensemble et 12,09 ms au clavier. Le budget de 10 ms pour le piano entier est dépassé sur l’un des passages, y compris par A. Conserver la vérification croisée et prévoir une recette sur appareils physiques.

**V2.8.2 · C+ retenue par Loïc et sauvegardée sur GitHub en [`e3c479e`](https://github.com/lgasteceau/inside-the-piano/commit/e3c479e729bba5a51331088a60bb7f79c374b48c).** [Comparer les quatre prises de vue](http://127.0.0.1:5707/) · [Manipuler le cadre](http://127.0.0.1:5706/?configuration=demonte&piece=frame&macro=1&cadre=.024,.886,-.045,0,1.151,.698) · [Mesures et protocole](../../studies/piano-v2/V282.md). Le laboratoire ouvre C+ sur le port 5706. C rappelle la finition retenue au même angle. La fonte émaillée, l’épicéa verni et ses appuis sont prioritaires. Le traitement des chevilles et des fixations reste limité aux pièces présentes. La géométrie, le cordage et la mécanique sont inchangés.

**Contrôle V2.8.2.** Sur le Mac M5 à 1 440 × 900, la [série de revue](../../studies/piano-v2/V282.md#confirmation-sur-la-compilation-de-revue) tient 60 images/s sur sept cadrages. Le p95 GPU atteint 9,89 ms en plan large et 10,23 ms en détail. Les ombres de contact suivent désormais les calques, sans recalcul en rotation à pose fixe. L’essai conserve la résolution de C. La [finition retenue](../../studies/piano-v2/V282.md#finition-retenue) neutralise légèrement l’acier, affine le profil des ouïes et adoucit le reflet du vernis. Le passage initial sur les appuis a atteint 13,46 ms, puis 9,12 ms en ordre inversé. Garder sous surveillance la première bascule, les variations du p95 et la marge du piano fermé. Les essais tactiles sont simulés. Le contrôle sur appareil physique reste à faire.

**V2.8.3 · Cordage C validé.** [Photos et volet A/B/C](http://127.0.0.1:5709/) · [Gros plan du La0](http://127.0.0.1:5708/?configuration=demonte&piece=strings&macro=1&cadre=-0.3019,0.909,-0.502,-1.934,1.155,28.2) · [Mesures et réserves](../../studies/piano-v2/V283.md). A rappelle le C+ finalisé. B modifie le cuivre, l’acier et la lecture des contacts. C ajoute, en gros plan, le profil hélicoïdal du cuivre et les tours des chevilles d’accord. La géométrie des 212 cordes reste propre au modèle D. Le parcours des registres distingue le double filage du La0 et le Do3 filé de l’Estonia-Minion. C est proposée pour les gros plans et revient au rendu de B quand le pas devient trop fin. Sur le M5 à 1 440 × 900, C atteint 60 images/s avec un p95 GPU de 6,91 ms sur le piano ouvert et de 9,01 ms au maximum sur les quatre détails du cordage. Attendre six pixels de pas projeté avant de dessiner les spires réduit de 27 % les triangles au croisement sur ordinateur. B garde moins de variations lumineuses fortes au bord du cuivre. Comparer les contours en rotation avant de valider la finition. La V2.8.4 étudiera les feutres, marteaux et étouffoirs.

**V2.8.4 · Les feutres du Do4, variante C validée.** La [V2.8.3 C validée](https://github.com/lgasteceau/inside-the-piano/commit/3be2c71901a9612e57373911bd7ae9bd9b67462f) a rejoint [develop](https://github.com/lgasteceau/inside-the-piano/commit/5134950de1c7e544ab39f0f07be87e3a3c0f1095). Sur la [planche comparée aux photos](http://127.0.0.1:5711/), A reprend ce témoin, B isole la matière et C ajoute le profil des marteaux et le duvet. Commencer par le [Do4 à la frappe](http://127.0.0.1:5710/?mode=comprendre&parcours=geste&reperes=0&plan=detail&detail=strike&phase=frappe&cadre=-.03354,.862,.312,1.475,.036,2.31&rendu=C). Le meuble cache la différence en vue d’ensemble. Les [contrôles et références](../../studies/piano-v2/V284.md) couvrent les trois tangentes, les deux patins, la conservation du rouleau et les 1/2/2 impacts en répétition.

**Bilan de revue.** C atteint 60 images/s sur les dix vues du Mac M5 branché. Le p95 GPU est de 6,08 ms sur le piano entier et de 9,39 ms au maximum en détail. Les 230 tests et la compilation V2 avec contrôle logiciel passent. Sur batterie en économie d’énergie, le piano ouvert et certains détails dépassent les cibles, y compris avec la compilation précédente.

**Décision.** Conserver le profil et le duvet de C. Le premier clic sur les feutres reste proche des suivants. Ne pas déduire une dureté ou un timbre de l’apparence de la laine. Les mesures en économie d’énergie restent documentées. Aucune passe spécifique sur batterie n’est prévue.

| Étape | Périmètre | Critère visuel de sortie |
| --- | --- | --- |
| V2.8.1 | Éclairage, vernis du meuble, clavier | Reflets continus à l’ouverture et en rotation, noires lisibles et pieds ancrés au sol |
| V2.8.2 | Fonte, table, chevilles et chevalets | Séparer bois et métal sous les cordes et préserver la lecture des appuis |
| V2.8.3 | Cuivre et acier | Continuité du filage et stabilité en mouvement, du piano entier à la loupe |
| V2.8.4 | Mécanique, rouleau et feutres | Différencier laine, bois et cuir tout en conservant les contacts et les 1/2/2 impacts |

Conserver des références traçables, les coupes, le contraste des repères et un mode léger. À cadrage identique, contrôler en AB/BA tout recul GPU reproductible supérieur à 10 %, l’inactivité au repos et les ressources après 30 cycles. Sur le poste de référence, viser un p95 GPU ≤ 10 ms en ensemble et ≤ 13 ms en détail, avec un intervalle p95 ≤ 20 ms. Vérifier ensuite sur appareils physiques.

**Critères.** Les contacts restent identifiables pendant le mouvement et à la loupe sur petit écran. Refuser un gain purement décoratif qui compromet les budgets de V2.7.1 ou suggère une précision de relevé inexistante.

## V2.9 · Arbitrer l’acoustique et les fonctions V1

Le cycle de photoréalisme se clôt avec les feutres C de la V2.8.4, [intégrés dans develop](https://github.com/lgasteceau/inside-the-piano/commit/4fb005567768e4d47b86f6b9345bf8ae5fd5aa58). La V1 reste en production. Les imports et synchronisations Timeline restent suspendus.

| Étape | Question | Résultat attendu |
| --- | --- | --- |
| [V2.9.0 · Audit validé](audit-acoustique-v2-9-0.md) | Que peut-on faire entendre fidèlement avec les ressources disponibles ? | Inventaire V1/V2, provenance, licences, vélocités et hauteurs enregistrées ou transposées. Comparer Tone.js et Web Audio, la synchronisation avec les contacts et le chargement à la demande. Décider pour chaque registre avant de coder. |
| [V2.9.0.1 · Étude des banques sonores, en revue](etude-banques-v2-9-0-1.md) | Quelle source couvre les trois registres et pourra servir tout le clavier ? | Comparer d’abord La0, Do3, Do4 et La5, puis la couverture des 88 touches, les nuances, la polyphonie, les droits et le coût de chargement. |
| [V2.9.1 · Trois registres, validée](../../studies/piano-v2/V291.md) | Que change le passage de La0 à Do3 puis La5 ? | Comparer les cordes et les cycles des trois notes. Écouter à la demande le Do3 local du Yamaha C5, sans transposer les deux La. |
| [V2.9.2 · Pédale forte, validée](../../studies/piano-v2/V292.md) | Que reste-t-il après le relâchement ? | Relier la levée collective du modèle D aux quatre états et aux deux ordres. Comparer le même Do4 à attaque égale, avec deux durées de lecture. |
| [V2.9.3 · Pédale douce, validée](../../studies/piano-v2/V293.md) | Où le marteau frappe-t-il ? | Comparer les contacts à position de corde fixe sur La0, Do3, Do4 et La5. Distinguer décalage du clavier et de la mécanique, changement de zone sur le feutre et nombre de cordes atteintes. |
| [V2.9.4 · Rayonnement, validée](../../studies/piano-v2/V294.md) | Comment la vibration atteint-elle l’air ? | Suivre la corde, le chevalet de table, la table d’harmonie et l’air. Distinguer un schéma amplifié d’une mesure publiée avec son protocole. |
| [V2.9.5 · Sostenuto, validée](../../studies/piano-v2/V295.md) | Peut-on prolonger une note sans prolonger les suivantes ? | Sur le modèle D, tenir une ou plusieurs touches, enfoncer la pédale centrale puis relâcher les touches. Inverser les gestes, comparer la forte et observer Do7 sans étouffoir. |
| [V2.9.6 · Harmonisation pédagogique, validée](../../studies/piano-v2/V296.md) | Peut-on passer d’une expérience à l’autre sans perdre ses repères ? | Vérifier les questions, les gestes libres, les retours, la nomenclature et les preuves des cinq parcours avec et sans son, au clavier et sur petit écran. |

Loïc a validé [Trois registres](../../studies/piano-v2/V291.md) en [`653f517`](https://github.com/lgasteceau/inside-the-piano/commit/653f517def6eebde6c32f05827b667260a74e50b), [Pédale forte](../../studies/piano-v2/V292.md) en [`1812950`](https://github.com/lgasteceau/inside-the-piano/commit/1812950ff3a5254bd90e4bf977d1b8a1002bd268), [Pédale douce](../../studies/piano-v2/V293.md) en [`abacd53`](https://github.com/lgasteceau/inside-the-piano/commit/abacd5354d33c3251b6b2a9cae47703f5f118c02), [Rayonnement](../../studies/piano-v2/V294.md) en [`96af823`](https://github.com/lgasteceau/inside-the-piano/commit/96af82382b7d28de0acdb87c28664b96d055aa1a) et [Sostenuto](../../studies/piano-v2/V295.md) en [`440208d7`](https://github.com/lgasteceau/inside-the-piano/commit/440208d7fba1bcfb3ba057dcc6795203611b8665). Les cinq sauvegardes GitHub sont vérifiées. Les 264 tests passent sur la V2.9.5. La [V2.9.6](../../studies/piano-v2/V296.md) est validée. Le [bilan des fonctions V1](bilan-v1-v296.md) précise les choix qui restent ouverts.

**En réserve.** Pour la douce, montrer la translation de toute la mécanique dans le piano et réunir des prises appariées avec et sans décalage. La coupe reste silencieuse. Conserver aussi l’accordage, l’inharmonicité, le contrôle manuel de la vélocité et le clavier MIDI externe.

### Cap approuvé · Du clavier complet au piano qui joue seul

1. **Explorer les 88 touches, du La0 au Do8.** Relier chaque touche à ses marteaux, cordes et éventuels étouffoirs. Distinguer les notes jouables des hauteurs réellement enregistrées.
2. **Valider le jeu polyphonique.** Un même calendrier de frappes, relâchements, nuances et pédale pilote la mécanique et le son. Vérifier les accords, les répétitions et la reprise après une pause avec un exercice original court.
3. **Choisir une œuvre et suivre son interprétation.** Proposer plusieurs morceaux, dont une piste Chopin. Pouvoir ralentir, boucler un passage et observer la mécanique en coupe. Documenter la partition et les droits des données de jeu indépendamment de la banque sonore. Pour chaque œuvre, partir d’une édition du domaine public identifiée, vérifiée et vieille d’au moins 95 ans, ou de matériel fourni par Loïc.

Ce cap guide le choix de la banque. Les quatre notes repères de V2.12 restent les témoins de la couverture étendue en V2.13.

### V2.9.0.1 · Choix soumis à revue

L’[audit V2.9.0](audit-acoustique-v2-9-0.md) est validé par Loïc. L’[étude des banques](etude-banques-v2-9-0-1.md) distingue les prises documentées des touches obtenues par transposition. Le périmètre actuel de la visite reste inchangé.

- **Quatre repères.** Si un essai est autorisé, évaluer ensemble La0, Do3, Do4 et La5 du Yamaha C5 Salamander à la couche 8. Les [quatre MP3](etude-banques-v2-9-0-1.md#du-fichier-à-la-mémoire) totalisent 885 185 octets. Vérifier les droits du dérivé, le début de La5 et la cohérence des nuances. Garder le Do4 actuel pour ses leçons.
- **Clavier.** Séparer écoute pédagogique à hauteur enregistrée et jeu avec transposition signalée. Salamander couvre 30 racines sur 88. Pour 88 hauteurs captées sur un piano à queue, instruire la [redistribution du Steinway B de l’Iowa](etude-banques-v2-9-0-1.md#ce-que-le-site-et-le-dépôt-peuvent-redistribuer), complet seulement en fortissimo.
- **Lecture autonome.** Le [calendrier commun](../../studies/piano-v2/V2901-evenements.md) relie chaque voix à un impact et distingue appui, relâchement et étouffement. Appliquer à toutes les œuvres les [conditions d’admission et de traçabilité](etude-banques-v2-9-0-1.md#une-œuvre-à-observer), y compris pour Chopin.

### Conclusions de l’audit sur les ressources actuelles

[Rapport V2.9.0, inventaire et décisions par note](audit-acoustique-v2-9-0.md) · [Sources expérimentales](../../studies/piano-v2/V290-sources.md)

La V1 contient neuf prises. La V2.8.4 conserve uniquement Do4. La série La0, Do3, La5 du parcours suit le plan Estonia-Minion. Les repères dans le piano illustrent le modèle D. La source enregistrée est un Yamaha C5. Distinguer ces trois instruments à chaque écoute.

- **V2.9.1 avec les seuls fichiers actuels** · [Le prototype et sa recette](../../studies/piano-v2/V291.md) relient la prise de Do3 à la rangée correspondante en vues Longueurs et Macro. Le son reste à vitesse normale, indépendamment du ralenti visuel. La0 et La5 restent visuels. Le même moteur prépare les prises Do3 et Do4 séparément. Une comparaison de trois timbres attend trois prises de même provenance et de nuance comparable, avec leurs droits vérifiés. Le choix de banque reste ouvert.
- **V2.9.2 avec le même Do4** · [L’essai et les mesures](../../studies/piano-v2/V292.md) distinguent la levée individuelle de la levée des 68 étouffoirs de ce modèle. Les 20 notes les plus aiguës restent libres. Selon l’ordre des gestes, le feutre du Do4 revient avec le doigt ou avec le pied. Dans les deux essais prédéfinis, la touche commence à remonter 464 ms après la même attaque. Le contact commande le fondu vers +548 ms ou +2,8 s. Les réglages de réverbération restent identiques. La comparaison porte sur la durée de lecture. La résonance sympathique attend une expérience qui isole la réponse des autres cordes. Les deux gestes se lisent sans son. La fiche de la mesure conserve les durées et les conditions du relevé.
- **V2.9.3 · Une même mécanique, des contacts différents** · Dans [la coupe de face](../../studies/piano-v2/V293.md), le décalage conserve le contact de La0 et les deux contacts du Do3 illustré. Do4 et La5 passent de trois cordes frappées à deux. Revoir la position du bord de feutre avec un technicien, surtout pour Do3. Vérifier que l’on distingue corde évitée et corde silencieuse et que le changement de zone du feutre se voit même à nombre de contacts égal. L’écoute comparée attend des prises appariées. Le filtre de V1 reste un effet de coloration.
- **V2.9.4 · De la corde à l’air** · Dans [Après la frappe → Table et air](../../studies/piano-v2/V294.md), la coupe amplifiée suit le point d’appui et un petit volume d’air. Le Do4 écouté à la demande provient du C5. En parallèle, la [mesure publiée par Roginska et coll.](https://doi.org/10.1121/1.4800047) porte sur un Yamaha C7 Disklavier sans couvercle, actionné par MIDI. Les micros sont à 5,08 cm au-dessus du haut du piano. Distinguer les écarts entre deux micros de ceux entre deux frappes au même endroit, chaque nuance étant normalisée séparément. La visite ne déduit aucune carte acoustique du MP3. Le va-et-vient local se distingue de la propagation des variations de pression.
- **V2.9.5 · La retenue sélective** · Dans [Les pédales → Sostenuto](../../studies/piano-v2/V295.md), Do4 et Mi4 peuvent rester libres après la levée des doigts tandis que Sol4, joué ensuite, s’amortit. La même séquence avec la forte lève les 68 étouffoirs du modèle. La prise de la pédale centrale est vide si elle précède les doigts. Do7 n’a pas d’étouffoir. Le schéma reste silencieux et la fonction d’une pédale centrale dépend du piano. Pour la revue, essayer les deux ordres, la répétition d’une touche retenue et **Repos**. L’écoute comparée attend des prises appariées.
- **V2.9.6 · Passer d’une question à l’autre** · À 320 px, les cinq parcours affichent leur numéro, leur nom et leur question. Maintenir une touche, garder la note enfoncée après un appui et choisir une pose restent des gestes distincts. Depuis l’étouffoir, essayer la forte puis retrouver l’instant du geste en silence. Le menu retrouve la dernière pédale explorée pendant la visite. La recette couvre 272 tests et 144 configurations d’affichage. [Essayer les cinq parcours](http://127.0.0.1:5717/?mode=comprendre&visite=premiere). Avant validation, faire expliquer à un lecteur sans son ce que le schéma montre, quelle donnée a été mesurée et quand une prise peut être écoutée.

Aucune de ces propositions ne lance l’étape suivante. [Critères de sortie et recette à prévoir sur secteur](audit-acoustique-v2-9-0.md#décisions-à-prendre-avant-de-développer).

### Critères d’arbitrage

Choisir selon le bénéfice pédagogique observé. Chaque ligne est une décision indépendante, sans restitution automatique de toute la V1.

| Question | Première expérience envisageable | Condition de validation |
|---|---|---|
| Qu’entend-on réellement ? | Comparer avec et sans pédale à attaque identique, distinguer la levée collective, l’aigu sans étouffoir et la résonance sympathique | Séparer l’état mécanique, l’enveloppe du fichier et le couplage réel. Exiger une source adaptée avant de faire entendre ce dernier |
| Comment la table rayonne-t-elle ? | Suivre chevalet, table et air, comparer un mode schématique et une mesure publiée | Indiquer instrument, fréquence, conditions et amplification. Ne pas déduire une carte vibratoire du seul MP3 |
| Pourquoi accorder ? | À longueur et masse linéique fixes, varier la tension de la corde idéale puis expliquer rigidité et inharmonicité | Afficher N, m, kg/m et Hz. Distinguer accord réel, tempérament et prédiction, sans consigne de réglage physique |
| Que change la pédale douce ? | Montrer décalage latéral et zone de feutre sur le queue, nombre de cordes selon le registre | Ne pas réduire l’effet au volume. Réserver au droit la comparaison par rapprochement des marteaux |
| Faut-il rejouer plusieurs notes ? | Évaluer les notes, vélocités et commandes de V1 face aux trois registres illustrés | Vérifier licences et tessitures. Signaler toute transposition. Garder le Do4 pour la mécanique et le Do3 séparé dans les registres tant que les autres prises ne sont pas justifiées |
| Faut-il un clavier MIDI ? | Tester un usage en classe, entrée facultative, vélocité, Note Off, CC64 | Accès sans périphérique équivalent, arrêt de toutes les notes sur déconnexion, perte de focus et changement de vue |

## V2.10 · Étudier une banque pour 88 notes

Reprendre l’[étude des banques](etude-banques-v2-9-0-1.md). Pour chaque touche du La0 au Do8, documenter la hauteur captée ou transposée, le piano, les nuances, la pédale et les droits de modification et de redistribution. Mesurer le poids à la demande, le coût de décodage et la polyphonie possible avant de retenir une banque. Le choix reste ouvert.

## V2.11 · Explorer tout le clavier

Relier les 88 touches à leurs cordes, marteaux et éventuels étouffoirs. Valider les accords, répétitions, arrêts et changements de pédale sur un calendrier commun aux sons et aux contacts. Préserver les gestes guidés et l’usage sans périphérique.

## V2.12 · Réunir le clavier et quatre prises

[Convergence locale](../../studies/convergence/README.md) validée et sauvegardée en `eb1eee4`. La0, Do3, Do4 et La5 relient la mécanique 3D aux prises privées du Yamaha C5. Le protocole commun compare le signal et la première soumission du contact.

## V2.13 · Jouer les 88 touches avec 30 prises

[Prototype local validé](../../studies/clavier88/README.md) · [Carte des hauteurs](../../studies/clavier88/zones.md). AAC pour le jeu, FLAC témoin, lecture progressive, 16 voix et cache PCM de 64 Mio. Les 58 notes voisines utilisent une transposition. Une correction commune au Si7 et au Do8 rapproche le dernier registre du La7 mesuré. Les leçons et la V2.12 restent intactes.

Pendant l’intégration ou avant diffusion, selon le matériel disponible, écouter les raccords et la dernière zone corrigée sur sortie réelle, tester sous réseau contraint et sur mobile physique, revoir la latence des accords à froid et les fins de notes lors du vol de voix. Les nuances, résonances et états de pédale enregistrés restent ouverts. Aucune diffusion de prise privée.

## V2.14 · Jouer dans la visite · validée

[Revue de l’intégration](../../studies/piano-v2/V214.md) · [Essai local](http://127.0.0.1:5718/?mode=jouer). Le quatrième onglet réunit les 88 touches et les trois caméras. Le studio arrive à l’entrée dans Jouer, puis le son à la demande. Les 30 prises AAC sont servies localement depuis la banque privée. Les FLAC restent dans le témoin. En quittant Jouer, arrêter les voix et libérer le contexte.

Avant toute diffusion, confirmer le rendu sur téléphone physique, l’écoute des raccords, les accords à froid et les conditions de distribution des prises. La V1 en production reste inchangée.

## V2.14.1 · Navigation et accords à froid · validée et sauvegardée en `07ebc674`

[Essai local](http://127.0.0.1:5719/?mode=jouer) · [Mesures, accès au témoin et limites](../../studies/piano-v2/V2141.md). Le bandeau conserve les positions des quatre onglets. Jouer y place le son, le plein écran et les options. Les transitions respectent la réduction des mouvements. Le retour depuis Jouer retrouve la galerie ou l’étape en cours. Les touches restent jouables pendant la préparation du son. Les frappes rapprochées attendent les prises manquantes et partagent une date d’attaque. Une sortie coupe les voix, interrompt les transferts et libère les contextes audio et 3D du studio.

Avant diffusion, apprécier au casque ou sur haut-parleurs le délai à chaud et le compromis à froid. À 2 Mbit/s, la cohérence de l’accord est rétablie mais les quatre prises peuvent demander trois secondes. Vérifier également le jeu sur écran tactile physique et Safari. V2.14 reste disponible en `b27a2b2`. La lecture autonome reste à arbitrer. Imports et synchronisations Timeline suspendus.

## V2.14.2 · Commandes de jeu · intégrée dans develop en `69ceb1e`

[Visite](http://127.0.0.1:5720/) · [Jouer](http://127.0.0.1:5720/?mode=jouer) · [Comparatifs, essais et limites](../../studies/piano-v2/V2142.md). La visite garde le rendu C. La comparaison A/B/C reste dans l’[étude locale des feutres](http://127.0.0.1:5720/?etude=feutres). Le bouton du registre réunit clavier miniature, curseur et sauts d’octave. Forte, Maintien et Tout arrêter restent directement accessibles. La scène gagne 20 px de hauteur à 1 366 × 880 et 57 px à 390 × 844.

L’[inventaire de consolidation](consolidation-v2142.md) documente la préparation de cette intégration. Le paquet témoin reste disponible avec `npm run preview:v2 -- --v2142`.

## V2.15 à V2.16 · Études du lecteur

Le [cadrage](v2150/README.md) et les travaux sur les sources, la mécanique et les attaques ont été menés séparément. Le moteur V2.15.5 (`44a157d`) et le répertoire hybride V2.16-B (`9147274`) sont les deux études validées à l’origine du lecteur. Les sources musicales restent hors des exercices de contrôle.

## V2.17 · Répertoire dans Jouer · version validée

[Comparatif et essais](../../studies/piano-v2/V217.md). Le jeu libre reste le point d’entrée. Contemplation et Analyse partagent le transport du piano. Les deux exercices synthétiques permettent de vérifier accords, répétitions et pédale. La V2.17 est validée et son [paquet](http://127.0.0.1:5770/?mode=jouer) est conservé séparément.

## V2.17.1 · Consolider le parcours · version validée

[Comparatif V2.17 et V2.17.1](../../studies/piano-v2/V2171.md) · [Boucle 16–18](http://127.0.0.1:5771/?mode=jouer&rep-vue=analyse&rep-debut=16&rep-fin=18&rep-boucle=1&rep-vitesse=0.75). Repérer la mesure, le tour et la pédale sur petit écran. Changer de vitesse pendant une résonance sans réattaquer. Quitter la boucle au terme du tour ou revenir immédiatement au jeu libre. Confirmer à l’écoute les transitions et vérifier le tactile physique, Safari et Firefox. La préproduction et la V1 restent séparées. Imports et synchronisations Timeline restent suspendus.

## V2.18 · Première œuvre du répertoire

- **V2.18-A** · Finaliser la vérification musicologique du Prélude en mi mineur, op. 28 nº 4 de Frédéric Chopin. Reprendre la levée et les 25 mesures sur la gravure Breitkopf & Härtel de 1839, cotage 6088, p. 7, avec une attention particulière aux mesures 16 et 19. Séparer la notation des choix d’interprétation et soumettre le bilan à revue.
- **V2.18-B** · Après validation, intégrer l’interprétation, les nuances, la pédale et les variations de tempo.
- **V2.18-C** · Mettre en scène les caméras pour suivre le jeu en Contemplation et en Analyse.

Suivre les frappes à vitesse réglable. Vérifier pause, reprise et boucles sans double attaque ni note bloquée. Pour toute œuvre, conserver la preuve de l’édition du domaine public vérifiée d’au moins 95 ans ou l’origine du matériel fourni par Loïc. Documenter séparément les données d’interprétation et la banque sonore.

## Diffusion FR/EN, SEO et PWA · Échéance à arbitrer

Décider si la visite autonome reste un module ou rejoint une coque publique pré-rendue. Distinguer URL éditoriales FR/EN, paramètres de manipulation et reprise locale. Préparer traductions relues, titres, canoniques, alternances linguistiques, plan de site et redirections V1. Garder la préproduction protégée et non indexable. Réserver l’ouverture à l’indexation aux pages publiques validées.

**Critères.** Tester les anciens et nouveaux liens sans stockage, reprise par langue, historique, partage et navigation mobile. Définir quels contenus PWA fonctionnent hors ligne, budget de cache et stratégie de mise à jour. Tester installation, coupure, retour réseau et retour arrière sans collision de service worker V1. Répéter la recette sur une préproduction distincte avant décision de migration. La V1 reste disponible jusqu’à validation explicite.

## V3 · Comparer le piano droit et le queue

Commencer par deux Do4 synchronisés à échelle commune. Sur le queue, marteau montant vers des cordes horizontales et retour principalement gravitaire. Sur le droit conventionnel, trajectoire vers les cordes verticales, ressort et lanière. Identifier les homologues et les pièces sans équivalent. Réutiliser la logique de comparaison V1 après vérification de la géométrie.

**Critères.** Même note et même phase en changeant d’instrument, repère fixe et caméras comparables. Tester côte à côte sur ordinateur et bascule sur mobile. Appliquer le même relâchement et laisser chaque mécanique décider du résultat. Expliquer les différences de répétition et de pédale douce avec des réglages documentés avant de détailler le meuble entier.
