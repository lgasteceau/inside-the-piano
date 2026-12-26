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

Choisir selon le bénéfice pédagogique observé. Chaque ligne est une décision indépendante, sans restitution automatique de toute la V1.

| Question | Première expérience envisageable | Condition de validation |
|---|---|---|
| Qu’entend-on réellement ? | Comparer avec et sans pédale à attaque identique, distinguer la levée collective, l’aigu sans étouffoir et la résonance sympathique | Séparer l’état mécanique, l’enveloppe du fichier et le couplage réel. Exiger une source adaptée avant de faire entendre ce dernier |
| Comment la table rayonne-t-elle ? | Suivre chevalet, table et air, comparer un mode schématique et une mesure publiée | Indiquer instrument, fréquence, conditions et amplification. Ne pas déduire une carte vibratoire du seul MP3 |
| Pourquoi accorder ? | À longueur et masse linéique fixes, varier la tension de la corde idéale puis expliquer rigidité et inharmonicité | Afficher N, m, kg/m et Hz. Distinguer accord réel, tempérament et prédiction, sans consigne de réglage physique |
| Que change la pédale douce ? | Montrer décalage latéral et zone de feutre sur le queue, nombre de cordes selon le registre | Ne pas réduire l’effet au volume. Réserver au droit la comparaison par rapprochement des marteaux |
| Faut-il rejouer plusieurs notes ? | Évaluer les notes, vélocités et commandes de V1 face aux trois registres illustrés | Vérifier licences et tessitures. Signaler toute transposition. Conserver Do4 seul tant que les écoutes ne sont pas justifiées |
| Faut-il un clavier MIDI ? | Tester un usage en classe, entrée facultative, vélocité, Note Off, CC64 | Accès sans périphérique équivalent, arrêt de toutes les notes sur déconnexion, perte de focus et changement de vue |

## V2.10 · Préparer la diffusion FR/EN

Décider si la visite autonome reste un module ou rejoint une coque publique pré-rendue. Distinguer URL éditoriales FR/EN, paramètres de manipulation et reprise locale. Préparer traductions relues, titres, canoniques, alternances linguistiques, plan de site et redirections V1. Garder la préproduction protégée et non indexable. Réserver l’ouverture à l’indexation aux pages publiques validées.

**Critères.** Tester les anciens et nouveaux liens sans stockage, reprise par langue, historique, partage et navigation mobile. Définir quels contenus PWA fonctionnent hors ligne, budget de cache et stratégie de mise à jour. Tester installation, coupure, retour réseau et retour arrière sans collision de service worker V1. Répéter la recette sur une préproduction distincte avant décision de migration. La V1 reste disponible jusqu’à validation explicite.

## V3 · Comparer le piano droit et le queue

Commencer par deux Do4 synchronisés à échelle commune. Sur le queue, marteau montant vers des cordes horizontales et retour principalement gravitaire. Sur le droit conventionnel, trajectoire vers les cordes verticales, ressort et lanière. Identifier les homologues et les pièces sans équivalent. Réutiliser la logique de comparaison V1 après vérification de la géométrie.

**Critères.** Même note et même phase en changeant d’instrument, repère fixe et caméras comparables. Tester côte à côte sur ordinateur et bascule sur mobile. Appliquer le même relâchement et laisser chaque mécanique décider du résultat. Expliquer les différences de répétition et de pédale douce avec des réglages documentés avant de détailler le meuble entier.
