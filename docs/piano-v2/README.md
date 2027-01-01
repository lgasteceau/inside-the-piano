# Inside the Piano V2 · Ivoire & Papier

## V2.17.1 · Répertoire dans Jouer · consolidation validée

[Jeu libre](http://127.0.0.1:5771/?mode=jouer) · [Programme](http://127.0.0.1:5771/?mode=jouer&rep-jeu=repertoire) · [Essais et comparatif](../../studies/piano-v2/V2171.md) · [Feuille de route](feuille-de-route-v2-7.md).

À la racine, lancer `npm run build:v2 && npm run preview:v2`. La [V2.17 validée](../../studies/piano-v2/V217.md) reste disponible séparément sur le port 5770 avec `npm run preview:v2 -- --v2170`, à partir du paquet conservé localement.

## V2.14.2 · Commandes de jeu · intégrée dans develop en `69ceb1e`

[Visite](http://127.0.0.1:5720/) · [Jouer](http://127.0.0.1:5720/?mode=jouer) · [Bilan et comparatifs](../../studies/piano-v2/V2142.md) · [Simulation vers develop](consolidation-v2142.md) · [Feuille de route](feuille-de-route-v2-7.md).

Lancer `npm run preview:v2 -- --v2142` à la racine du dépôt. Le [témoin V2.14.1](http://127.0.0.1:5719/?mode=jouer) validé en `07ebc674` reste accessible avec `npm run preview:v2 -- --v2141` si le paquet d’origine est présent.

## V2.9.6 · Les cinq parcours de Comprendre · version validée

[Journal et vérifications](../../studies/piano-v2/V296.md) · [Ce qui reste de la V1](bilan-v1-v296.md) · [Galerie](http://127.0.0.1:5717/?mode=comprendre&visite=premiere) · [Étape de l’étouffoir](http://127.0.0.1:5717/?mode=comprendre&parcours=apres&etape=etouffoir&phase=tenue&son=0) · [Répétition sans 3D](http://127.0.0.1:5717/?mode=comprendre&parcours=repetition&comparatif=1)

À la racine, lancer `npm run build:v2` puis `npm run preview:v2`. Choisir librement une question. Dans **Après la frappe → Étouffoir**, essayer la forte puis revenir à l’étouffoir. Vérifier la position du feutre avant et après. Le bouton numéroté change de parcours et **Parcours** en bas rouvre la galerie. Ctrl+C arrête le serveur.

Les ports des versions antérieures désignent leurs témoins. Pour essayer les mêmes liens dans la version courante, utiliser le port 5771.

## V2.9.5 · Pédale sostenuto · validée en [`440208d7`](https://github.com/lgasteceau/inside-the-piano/commit/440208d7fba1bcfb3ba057dcc6795203611b8665)

[Journal, sources et contrôles](../../studies/piano-v2/V295.md) · [Essai libre](http://127.0.0.1:5716/?mode=comprendre&parcours=pedale&cote=centre) · [Do4 et Mi4 retenus, Sol4 amorti](http://127.0.0.1:5716/?mode=comprendre&parcours=pedale&cote=centre&centre=1&retenues=C4,E4&revenus=G4) · [Pédale en premier](http://127.0.0.1:5716/?mode=comprendre&parcours=pedale&cote=centre&centre=1&revenus=C4) · [Les cinq parcours](http://127.0.0.1:5716/?mode=comprendre&visite=premiere)

Dans **Comprendre → Les pédales → Sostenuto**, appuyer sur Do4 et Mi4, puis sur la pédale centrale. Choisir **Relâcher les touches**. Jouer et relâcher Sol4. La rangée du bas reprend les mêmes gestes avec la forte. Essayer Do7, sans étouffoir, puis **Repos** pour inverser l’ordre. Le schéma est silencieux.

## V2.9.4 · Rayonnement · validée en [`96af823`](https://github.com/lgasteceau/inside-the-piano/commit/96af82382b7d28de0acdb87c28664b96d055aa1a)

[Journal et protocole](../../studies/piano-v2/V294.md) · [Coupe du Do4](http://127.0.0.1:5715/?mode=comprendre&parcours=apres&etape=table&phase=tenue&rayonnement=cordes) · [Deux micros](http://127.0.0.1:5715/?mode=comprendre&parcours=apres&etape=table&mesure=micros) · [Deux frappes](http://127.0.0.1:5715/?mode=comprendre&parcours=apres&etape=table&mesure=frappes) · [Les cinq parcours](http://127.0.0.1:5715/?mode=comprendre&visite=premiere)

Dans **Après la frappe → Table et air**, choisir **Voir vibrer** et suivre les quatre repères. Avec **Figer**, parcourir le cycle au curseur pour distinguer le mouvement local de l’air et la propagation de la pression. **Mesure publiée** ouvre une lecture silencieuse des résultats sur un Yamaha C7 sans couvercle. **Protocole et sources** précise le montage et les limites.

## V2.9.3 · Pédale douce · validée en [`abacd53`](https://github.com/lgasteceau/inside-the-piano/commit/abacd5354d33c3251b6b2a9cae47703f5f118c02)

[Essai, hypothèses et contrôles](../../studies/piano-v2/V293.md) · [Pédale douce](http://127.0.0.1:5714/?mode=comprendre&parcours=pedale&cote=gauche) · [Pédale forte](http://127.0.0.1:5714/?mode=comprendre&parcours=pedale) · [Les cinq parcours](http://127.0.0.1:5714/?mode=comprendre&visite=premiere)

Dans **Les pédales**, choisir **Douce**, puis relever et enfoncer la pédale gauche à la frappe. Comparer les traces sur le feutre et les contacts pour La0, Do3, Do4 et La5. La coupe reste silencieuse. **Forte** retrouve le Do4 et ses étouffoirs.

## V2.9.2 · Pédale forte · validée en [`1812950`](https://github.com/lgasteceau/inside-the-piano/commit/1812950ff3a5254bd90e4bf977d1b8a1002bd268)

[Essai, mesures et limites](../../studies/piano-v2/V292.md) · [Pédale forte](http://127.0.0.1:5713/?mode=comprendre&parcours=pedale) · [Sans WebGL et sans son](http://127.0.0.1:5713/?mode=comprendre&parcours=pedale&diagramme=1&son=0) · [Feuille de route](feuille-de-route-v2-7.md)

Comparez la même attaque de Do4. Maintenez la touche et la pédale, puis inversez l’ordre de relâchement. Suivez le feutre du Do4 et la rangée du modèle D. Une seule prise de Yamaha C5 est jouée. Sa durée de lecture change. Le couplage des cordes n’est pas simulé.

## V2.9.1 · Trois registres · validée en [`653f517`](https://github.com/lgasteceau/inside-the-piano/commit/653f517def6eebde6c32f05827b667260a74e50b)

[Mode d’essai, résultats et limites](../../studies/piano-v2/V291.md) · [Audit acoustique validé](audit-acoustique-v2-9-0.md) · [Choix de la banque à examiner](etude-banques-v2-9-0-1.md) · [Feuille de route](feuille-de-route-v2-7.md)

Comparez les cordes de La0, Do3 et La5. Dans Longueurs et Macro, le Do3 propose un extrait du Yamaha C5 enregistré par Alexander Holm. La0 et La5 restent visuels. Les dimensions viennent du plan de l’Estonia-Minion et la vue Piano reprend le modèle D.

## V2.8.4 · Les feutres du Do4 · C validée

[Comparer les photos et les trois rendus](http://127.0.0.1:5711/) · [Voir la frappe](http://127.0.0.1:5710/?mode=comprendre&parcours=geste&reperes=0&plan=detail&detail=strike&phase=frappe&cadre=-.03354,.862,.312,1.475,.036,2.31&rendu=C) · [Journal, références et mesures](../../studies/piano-v2/V284.md)

**A** reprend la V2.8.3 C validée. **B** distingue la laine pressée du marteau des fibres plus ouvertes des patins. **C** ajoute le profil des têtes et le duvet à la loupe. Essayez la [séquence du geste](http://127.0.0.1:5711/#contacts) à cadrage fixe. La variante C est présélectionnée pour la revue, sans changement du geste ni du son.

## V2.8.3 · Du cuivre à l’acier · variante C validée

[Comparer A, B et C](http://127.0.0.1:5709/) · [Voir le filage du La0 en 3D](http://127.0.0.1:5708/?configuration=demonte&piece=strings&macro=1&cadre=-0.3019,0.909,-0.502,-1.934,1.155,28.2) · [Journal, mesures et reproduction](../../studies/piano-v2/V283.md)

**A** reprend la V2.8.2 C+ [sauvegardée sur GitHub](https://github.com/lgasteceau/inside-the-piano/commit/e3c479e729bba5a51331088a60bb7f79c374b48c). **B** change les matières des cordes. **C** ajoute les spires en relief dans les gros plans et s’ouvre par défaut pour la revue. Les commandes de cadrage sous la scène permettent de situer les trois registres du modèle D. [Le parcours scientifique](http://127.0.0.1:5708/?mode=comprendre&parcours=registres) garde les données de l’Estonia-Minion.

## V2.8.2 · Intérieur du piano à queue · C+ retenue

[Explorer le cadre en 3D](http://127.0.0.1:5706/?configuration=demonte&piece=frame&macro=1&cadre=.024,.886,-.045,0,1.151,.698) · [Comparer photo, C et C+](http://127.0.0.1:5707/) · [Journal, mesures et limites](../../studies/piano-v2/V282.md)

Dans le laboratoire, **C** rappelle la V2.8.1 et **C+** montre les matériaux de l’intérieur. La caméra, le zoom et les calques sont communs. Les deux rendus restent manipulables sur leurs ports respectifs.

## V2.8.1 · Éclairage, laque et clavier · finition C retenue en [`cd461d1`](https://github.com/lgasteceau/inside-the-piano/commit/cd461d1a2f40b0255f69ae6033ca76e0e50de370)

[Prototype A/B/C](http://127.0.0.1:5704/?rendu=C) · [Planche et agrandissements](http://127.0.0.1:5705/) · [Journal, mesures et limites](../../studies/piano-v2/V281.md) · [Feuille de route](feuille-de-route-v2-7.md)

## V2.8.0 · Audit photoréalisme validé en `38efb83`

[Diagnostic et mesures](audit-photorealisme-v2-8-0.md) · [Sept planches locales](http://127.0.0.1:5703/) · [Feuille de route](feuille-de-route-v2-7.md)

## V2.7.3 · Repères scientifiques validés en `103e8be`

[Galerie](http://127.0.0.1:5702/?mode=comprendre&visite=premiere) · [Comparaison des remontées](http://127.0.0.1:5702/?mode=comprendre&parcours=repetition&comparatif=1) · [Journal, sources et recette](../../studies/piano-v2/V273.md)

## V2.7.2 · Accessibilité validée en `a567bc4`

[Visite](http://127.0.0.1:5701/) · [Planche sans WebGL](http://127.0.0.1:5701/?mode=comprendre&parcours=repetition&diagramme=1) · [Journal et recette](../../studies/piano-v2/V272.md) · [Feuille de route](feuille-de-route-v2-7.md)

## V2.7.1 · Chargement à la demande validé en `4a4d6d9`

[Galerie](http://127.0.0.1:5700/?mode=comprendre&visite=premiere) · [Mesures et protocole](../../studies/piano-v2/V271.md) · [Feuille de route](feuille-de-route-v2-7.md)

## V2.7.0 · Préproduction locale validée en `d04f014`

[Visite](http://127.0.0.1:5699/) · [Compilation et bilan](../../studies/piano-v2/V270.md) · [Feuille de route vers V3](feuille-de-route-v2-7.md) · [Audit](audit-transversal-v2-6-4.md) · [V2.6.4 validée](../../studies/piano-v2/V264.md)

Les ports des versions antérieures ci-dessous sont historiques.

## V2.6.1 · Touche directe et réarmement · Validée

[Manipuler le Do4](http://127.0.0.1:5695/) · [Superposition à la loupe](http://127.0.0.1:5695/?retour=45&superposer=1) · [Planche](http://127.0.0.1:5695/?planche) · [Recette et proposition V2.6.2](../../studies/reprise/V261.md)

Le prototype reste autonome et silencieux. Le cinquième parcours « La répétition » est proposé pour la suite, avec une seconde entrée depuis Le geste.

## V2.6.0 · Rejouer Do4 · Prototype validé

[Essai silencieux](http://127.0.0.1:5694/) · [Planche des trois retours](http://127.0.0.1:5694/?planche) · [Hypothèses, mesures et recette](../../studies/reprise/README.md)

Le prototype isolé reprend la mécanique de V2.5.3. Relever partiellement la touche puis réappuyer permet de comparer un bâton encore décalé à un bâton revenu sous le rouleau. Les proportions proposées décrivent les essais du modèle.

## V2.6 · Double échappement · Cadrage validé

[Question et parcours](cadrage-v2-6.md) · [Sources et figures](sources-v2-6.md) · [Audit V1 et V2.5.3](audit-v1-v2-6.md) · [Feuille de route actuelle](feuille-de-route-v2-6.md)

Le cadrage initial porte sur deux pressions du Do4 sur le piano à queue avec un retour partiel entre les deux. Le témoin reste la V2.5.3.

## V2.5.3 · Finitions validées

[Galerie](http://127.0.0.1:5693/?mode=comprendre&visite=premiere) · [Registres et cordes du D](http://127.0.0.1:5693/?mode=comprendre&parcours=registres) · [Comparer avec V2.5.2](http://127.0.0.1:5693/review/index.html) · [Mesures et arbitrages](../../studies/piano-v2/V253.md)

Loïc a validé la deuxième itération de la direction artistique. Le fond ivoire, le bordeaux, le laiton et les caractères de la piste A accompagnent les annotations et la coupe technique de la piste C. Les vues du piano proviennent des rendus de la variante D. Les liens privés de revue ont été remplacés par des liens vers ce document.

## V2.5.2 · Quatrième parcours validé

[Galerie D2](http://127.0.0.1:5692/?mode=comprendre&visite=premiere) · [Du grave à l’aigu](http://127.0.0.1:5692/?mode=comprendre&parcours=registres) · [Documentation et essais](../../studies/piano-v2/V252.md). Le parcours silencieux compare La0, Do3 et La5 sur le plan de l’Estonia-Minion. Le modèle D situe les familles de cordes. [Cadrage](cadrage-v2-5.md) · [Sources](sources-v2-5.md).

## Essayer la maquette

Depuis la racine du dépôt, exécuter `python3 -m http.server 5645 --bind 127.0.0.1 --directory docs/piano-v2`. Ouvrir [Observer](http://127.0.0.1:5645/) ou [Comprendre](http://127.0.0.1:5645/?mode=comprendre&phase=37&plan=detail).

Choisir une configuration, puis passer dans Comprendre. Sur les huit phases du geste, alterner Coupe, Détail et Comparer sans perdre la phase. Les vues du piano sont fixes. La mécanique reste schématique. Seuls le premier parcours et le Do4 sont interactifs.

## V2.0 fonctionnelle · validée

Loïc a validé [la mécanique du Do4](../../studies/grand-key/README.md), puis la [V2.0 manipulable](http://127.0.0.1:5650/). Le [témoin a62df3b](https://github.com/lgasteceau/inside-the-piano/commit/a62df3b9437676ebcf2f728e9581ce5d90dbabd1) sur `codex/piano-v2-0` réunit la direction validée, la variante D et le premier parcours. Le [commit 4080d82](https://github.com/lgasteceau/inside-the-piano/commit/4080d825eab26dcb8e2ca93c28656d38a87c0d67) conserve la maquette graphique. Les événements de décision et de sauvegarde sont distincts dans [l’historique privé](http://127.0.0.1:5469/?page=history&id=pianov20).

## V2.1 · validée

L’[étude de la mécanique](../../studies/piano-v2/README.md) part de ce témoin sur `codex/piano-v2-1`. Ouvrir les [trois colonnes](http://127.0.0.1:5660/review/index.html?photo=levers-rouleau#photos), puis le [Do4 manipulable](http://127.0.0.1:5660/?mode=comprendre&phase=echappement&plan=detail&detail=escape). Les photos, mesures et planches appartiennent au dossier de revue privé.

Le [manuel Kawai, page 24](https://portal.kawaius.com/api/media/file/Kawai_Grand_Piano_Regulation_Manual_EN.pdf#page=24) donne un repère de 23 mm entre marteau et cordes au départ de la levée de l’étouffoir. L’étude le transpose au modèle du Do4. La caisse reprend le format d’un petit Yamaha. Les cotes intérieures, le jeu et les forces restent à relever sur un instrument identifié. La tablette et le téléphone sont simulés dans Chrome, avec les limites d’un essai sur ordinateur.

## V2.2.1 validée et cadrage V2.3

La [V2.2.1](http://127.0.0.1:5681/) est validée au [commit 39d97de](https://github.com/lgasteceau/inside-the-piano/commit/39d97de12fa6b0ffb6123058e69a1b3aa9c5661f). Observer, Anatomie et Comprendre donnent accès à neuf familles et au geste du Do4 sur le piano à queue. Le piano droit et les quatre chapitres comparatifs restent accessibles dans la V1.

- [Note de cadrage et inventaire vérifié V1/V2.2.1](cadrage-v2-3.md)
- [Feuille de route pédagogique proposée et critères de revue](feuille-de-route-v2-3.md)
- [Sources scientifiques, documents de facture et limites](sources-v2-3.md)

## V2.3 · Après la frappe validée

Le [cadrage validé](https://github.com/lgasteceau/inside-the-piano/commit/7632464110b3d27cc3e446265dcd31c5372238d9) retient le Do4 du modèle D. Dans [Comprendre](http://127.0.0.1:5683/?mode=comprendre&parcours=apres&etape=marteau&phase=rebond), suivre le rebond, les trois cordes, leur appui sur le chevalet de table, la table et l’air, puis le retour de l’étouffoir. La coupe schématique et le texte partagent la phase du geste. [Lancement, protocole et limites](../../studies/piano-v2/README.md) · [Revue locale](http://127.0.0.1:5683/review/index.html)

## V2.3.1 · Retrouver la table dans le piano · validée

Depuis la [V2.3 validée et sauvegardée](https://github.com/lgasteceau/inside-the-piano/commit/aa14778d030b51314d99f7e64c71772eceeca455), la nouvelle [vue de la table](http://127.0.0.1:5684/?mode=comprendre&parcours=apres&etape=table&phase=tenue) relie le repère A en coupe à l’appui du Do4 dans le modèle complet. Dans [Cordes](http://127.0.0.1:5684/?mode=comprendre&parcours=apres&etape=cordes), comparer la vibration agrandie à la position de repos. Les cinq étapes restent accessibles quand la frise mécanique est repliée. [Revue locale](http://127.0.0.1:5684/review/index.html) · [Protocole et limites](../../studies/piano-v2/README.md)

## V2.4 · Pourquoi le son persiste-t-il ? · validée

Sur la [base V2.3.1 validée](https://github.com/lgasteceau/inside-the-piano/commit/df2557d0e84455a7aeb47d9becf489b4180b118b), le [troisième parcours](http://127.0.0.1:5685/?mode=comprendre&parcours=pedale) permet de tenir le Do4 et d’actionner la pédale forte indépendamment. Relever le doigt puis la pédale, et essayer l’ordre inverse. Les deux démonstrations utilisent le même Do4 échantillonné. Seul son étouffoir est animé. La résonance sympathique reste une piste. [Comparaison](http://127.0.0.1:5685/review/index.html) · [Audit V1, contrôles et pistes V2.5](../../studies/piano-v2/README.md)

## V2.4.1 · Le niveau du Do4 · validée

Depuis [V2.4 validée et sauvegardée](https://github.com/lgasteceau/inside-the-piano/commit/f05cf401f422c825640b5693e0f1ebc6c8a9fab5), la [leçon Pédale forte](http://127.0.0.1:5686/?mode=comprendre&parcours=pedale) superpose deux mesures du mixage numérique du Do4. Le [piano entier](http://127.0.0.1:5686/?mode=comprendre&parcours=pedale&plan=piano) passe au trois quarts. La vignette fait partie de la commande de pédale. La scène s’arrête quand seul le curseur avance. [Méthode et limites](../../studies/piano-v2/README.md) · [Comparer les versions](http://127.0.0.1:5686/review/index.html) · [Performances](http://127.0.0.1:5686/review/perf.html).

## Feuille de route historique de la V2.1

Le tableau conserve les intentions de l’époque. Pour les décisions à venir, consulter le cadrage V2.3 ci-dessus. L’étude des registres reste une option à arbitrer.

| Étape                   | Résultat et critère de passage                                                                                                                                                                                                                                                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V2.0 · validée          | Observer le piano à queue D, le tourner et choisir directement trois quarts, profil ou dessus. Passer du clavier à sa mécanique isolée. Suivre le Do4 dans Comprendre avec la coupe, le son et huit phases nommées. Vérifier la frappe, le rebond, le retour de l’étouffoir, la restitution du cadrage et la distinction entre pression et rotation.      |
| V2.1 · validée         | Examiner six photographies à trois grossissements chacune. Comparer les pièces et leurs appuis, le bois, les garnitures et les métaux. Contrôler les réglages et l’enchaînement des configurations, jouer depuis l’éclaté et retrouver la même vue. Distinguer les huit phases des durées simulées. Comparer la fluidité et la synchronisation à la V2.0. |
| Vérifications sur place | Avec un technicien, relever le modèle et la position du Do4, la course, l’échappement, la chute statique, l’attrape et les points de levée et de repos de l’étouffoir. Tester la manipulation et la latence audible sur appareils physiques.                                                                                                              |
| V2.2                    | Étendre l’anatomie aux familles complètes et aux correspondances de la V1. Tester chaque visibilité et chaque isolation dans toutes les configurations.                                                                                                                                                                                                   |
| V2.3                    | Après validation de la note médium, étudier les registres et leurs variantes de cordes, de marteaux et d’étouffoirs.                                                                                                                                                                                                                                      |
| V2.4                    | Étendre les parcours à la vibration, à la résonance et à la répétition. Contrôler les gestes et l’écoute avec les pédales.                                                                                                                                                                                                                                |
| V2.5                    | Généraliser le clavier, les nuances, la polyphonie et le MIDI après validation des registres.                                                                                                                                                                                                                                                             |
| Ancienne piste V2.6     | Ajouter le piano droit photoréaliste et comparer les mécanismes au même instant.                                                                                                                                                                                                                                                                          |

La mécanique d’une touche et la synchronisation du premier parcours, auparavant prévues en V2.3 et V2.4, ont été réalisées en V2.0. Ce tableau conserve les hypothèses initiales après V2.1. La feuille de route actuelle place le double échappement avant le piano droit photoréaliste. La V1 et les études précédentes gardent leurs propres points d’entrée.

Pour chaque jalon, vérifier la navigation clavier, le tactile simulé, la lisibilité et la continuité entre modes. Conserver les captures appariées, décisions et limites dans Timeline privée. Avant remplacement de la V1, contrôler la parité des fonctions et des langues ainsi que les solutions de repli.

## Crédits

[Do4 Salamander Grand Piano d’Alexander Holm](assets/audio/credits.txt), [Lucide](assets/lucide.txt), [Source Serif 4](fonts/sourceserif4-OFL.txt), [Inter](fonts/Inter-LICENSE.txt) et [Geist](fonts/Geist-OFL.txt).
