# Inside the Piano V2 · Ivoire & Papier

Loïc a validé la deuxième itération de la direction artistique. Le fond ivoire, le bordeaux, le laiton et les caractères de la piste A accompagnent les annotations et la coupe technique de la piste C. Les vues du piano proviennent des rendus de la variante D. Les liens privés de revue ont été remplacés par des liens vers ce document.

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

## V2.5 · Du grave à l’aigu · étude validée

Depuis [V2.4.1 validée et sauvegardée](https://github.com/lgasteceau/inside-the-piano/commit/2ceb7f1f9330762ec70f77c5f709d26db3641011), le [cadrage scientifique](cadrage-v2-5.md) propose de comparer La0, Do3 et La5 sur le plan publié de l’Estonia-Minion. [Sources et audit audio](sources-v2-5.md) · [Feuille de route](feuille-de-route-v2-5.md) · [Étude privée](http://127.0.0.1:5469/?page=history&id=pianocadre25). Aucune évolution de l’application dans ce jalon.

## V2.5 · Prototype isolé validé

Depuis le [cadrage sauvegardé](https://github.com/lgasteceau/inside-the-piano/commit/bfeae5f3c4b81fbde090efa9da2666aa46456b54), Loïc a retenu La0, Do3 et La5. [Manipuler les trois registres](http://127.0.0.1:5690/) · [Voir les filages](http://127.0.0.1:5690/?vue=macro) · [Comparer les captures](http://127.0.0.1:5690/review/index.html) · [Méthode et recette](https://github.com/lgasteceau/inside-the-piano/blob/b483a9c081206b31f4b3357789014f5d7eda43c4/studies/registers/README.md). L’étude suit le plan de l’Estonia-Minion et reste séparée de D2.

## V2.5.1 · Matières et mouvement · validée

Depuis le [prototype V2.5 validé](https://github.com/lgasteceau/inside-the-piano/commit/b483a9c081206b31f4b3357789014f5d7eda43c4), [examiner le cuivre](http://127.0.0.1:5691/?vue=macro), [comparer les cycles](http://127.0.0.1:5691/), [faire varier la masse](http://127.0.0.1:5691/?vue=experience) ou [situer Do3 sur le modèle D](http://127.0.0.1:5691/?vue=piano&note=C3). Le plan chiffré reste celui de l’Estonia-Minion. [Comparaison V2.5 et V2.5.1](http://127.0.0.1:5691/review/index.html) · [Sources, limites et recette](../../studies/registers/README.md). Prototype silencieux indépendant de D2.

## Feuille de route historique de la V2.1

Le tableau conserve les intentions de l’époque. Pour les décisions à venir, consulter le cadrage V2.3 ci-dessus. L’intégration des registres reste à arbitrer.

| Étape                   | Résultat et critère de passage                                                                                                                                                                                                                                                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V2.0 · validée          | Observer le piano à queue D, le tourner et choisir directement trois quarts, profil ou dessus. Passer du clavier à sa mécanique isolée. Suivre le Do4 dans Comprendre avec la coupe, le son et huit phases nommées. Vérifier la frappe, le rebond, le retour de l’étouffoir, la restitution du cadrage et la distinction entre pression et rotation.      |
| V2.1 · validée         | Examiner six photographies à trois grossissements chacune. Comparer les pièces et leurs appuis, le bois, les garnitures et les métaux. Contrôler les réglages et l’enchaînement des configurations, jouer depuis l’éclaté et retrouver la même vue. Distinguer les huit phases des durées simulées. Comparer la fluidité et la synchronisation à la V2.0. |
| Vérifications sur place | Avec un technicien, relever le modèle et la position du Do4, la course, l’échappement, la chute statique, l’attrape et les points de levée et de repos de l’étouffoir. Tester la manipulation et la latence audible sur appareils physiques.                                                                                                              |
| V2.2                    | Étendre l’anatomie aux familles complètes et aux correspondances de la V1. Tester chaque visibilité et chaque isolation dans toutes les configurations.                                                                                                                                                                                                   |
| V2.3                    | Après validation de la note médium, étudier les registres et leurs variantes de cordes, de marteaux et d’étouffoirs.                                                                                                                                                                                                                                      |
| V2.4                    | Étendre les parcours à la vibration, à la résonance et à la répétition. Contrôler les gestes et l’écoute avec les pédales.                                                                                                                                                                                                                                |
| V2.5                    | Généraliser le clavier, les nuances, la polyphonie et le MIDI après validation des registres.                                                                                                                                                                                                                                                             |
| V2.6                    | Ajouter le piano droit photoréaliste et comparer les mécanismes au même instant.                                                                                                                                                                                                                                                                          |

La mécanique d’une touche et la synchronisation du premier parcours, auparavant prévues en V2.3 et V2.4, ont été réalisées en V2.0. Les étapes après la V2.1 restent des propositions. La V1 et les études précédentes gardent leurs propres points d’entrée.

Pour chaque jalon, vérifier la navigation clavier, le tactile simulé, la lisibilité et la continuité entre modes. Conserver les captures appariées, décisions et limites dans Timeline privée. Avant remplacement de la V1, contrôler la parité des fonctions et des langues ainsi que les solutions de repli.

## Crédits

[Do4 Salamander Grand Piano d’Alexander Holm](assets/audio/credits.txt), [Lucide](assets/lucide.txt), [Source Serif 4](fonts/sourceserif4-OFL.txt), [Inter](fonts/Inter-LICENSE.txt) et [Geist](fonts/Geist-OFL.txt).
