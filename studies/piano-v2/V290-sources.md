# V2.9.0 · Ce que l’écoute permet de démontrer

[Retour à l’audit acoustique et au tableau de décision](../../docs/piano-v2/audit-acoustique-v2-9-0.md) · [Plan V2.9](../../docs/piano-v2/feuille-de-route-v2-7.md#v29--arbitrer-lacoustique-et-les-fonctions-v1)

**Une même prise de Do4 suffit pour comparer deux durées de tenue.** Pour comparer le timbre de deux frappes, il faut deux prises distinctes ou une simulation identifiée. Les études citées portent sur d’autres pianos que celui de la visite.

## Du geste à l’attaque

**Quand déclencher la note ?** Sur le piano à queue étudié, la touche atteint le fond avant ou après l’impact du marteau selon la nuance. Dans l’exemple de Do4 joué court et fort, le contact dure environ 2 ms. L’étouffoir revient bien après le rebond. [Askenfelt et Jansson, 1990, fig. 3](https://www.speech.kth.se/music/5_lectures/askenflt/measure.html) et [fig. 4–5](https://www.speech.kth.se/music/5_lectures/askenflt/keybott.html).

Retenir le premier contact marteau-cordes comme origine de l’attaque. Distinguer le début du geste, l’impact modélisé et le début audible de la prise. Une répétition manquée ne crée aucune nouvelle attaque. Les délais de cet essai ne fixent pas ceux du modèle.

**Que change une frappe plus vive ?** Sur Do4, le feutre se raidit avec la compression, le contact raccourcit et les composantes aiguës du spectre se renforcent. [Askenfelt et Jansson, fig. 6–8](https://www.speech.kth.se/music/5_lectures/askenflt/stricont.html) et [fig. 20](https://www.speech.kth.se/music/5_lectures/askenflt/nonlinea.html). Avec des marteaux de Steinway D, [Russell et Rossing, 1998, fig. 2, 4 et 7](https://www.acs.psu.edu/drussell/Publications/pianohammer.pdf#page=3) mesurent la vitesse avant impact et la force sur un capteur rigide. On ne peut en déduire la force du doigt ni convertir la vélocité MIDI en newtons.

Un réglage de gain illustre le niveau. Pour faire entendre la couleur d’une nuance, comparer deux frappes de la même touche sur le même instrument, puis rapprocher leurs niveaux d’écoute.

## Pédales et rayonnement

| Question | Ce que montre la source | Conséquence pour la visite |
| --- | --- | --- |
| Pourquoi le Do4 persiste-t-il ? | [Yamaha, 2021, « The Dampers » et « The Pedals »](https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/) décrit la levée individuelle par la touche et collective par la pédale forte. Certaines cordes très aiguës restent libres. | Rejouer la même attaque et relâcher la touche au même instant. Le retour du feutre sur les cordes accélère la décroissance. Relever la pédale pendant que la touche reste tenue laisse le Do4 libre. |
| Quelles autres cordes répondent ? | Sur un Yamaha de concert, [Lehtonen et coll., 2007, § II–III, p. 1788–1791](https://aaltodoc.aalto.fi/server/api/core/bitstreams/45796fb4-439f-4994-9353-c554f63d304c/content#page=4) étouffent le groupe frappé en gardant la pédale enfoncée. Le reste du cordage résonne encore. L’allongement de la décroissance des partiels observé dans le médium ne se retrouve pas sur les graves et aigus étudiés. | Séparer cette expérience de la comparaison des durées. Prolonger la lecture ou ajouter une réverbération ne démontre aucune vibration sympathique. |
| Que déplace la pédale douce ? | Sur le piano à queue décrit par [Yamaha, « The Pedals »](https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/), le décalage de la mécanique change la zone de feutre sollicitée et peut réduire le nombre de cordes frappées. Sur le droit décrit, les marteaux se rapprochent des cordes. [Miranda Valiente et coll., 2024, § 2 et fig. 4–6](https://eprints.soton.ac.uk/499445/1/Valiente_2024_J._Phys._Conf._Ser._2909_012036.pdf#page=2) simulent deux cordes de Do2 couplées. Celle que le marteau évite se met aussi à vibrer. | Montrer le point de contact. Éviter la règle « toujours une corde ». La simulation ne prédit pas le son du Do4 à trois cordes. Réserver l’écoute comparative à des prises avec et sans décalage documenté. |
| Où entend-on la table ? | [Bork, 1997, fig. 1–3 et 5–6](https://www.ioa.org.uk/system/files/proceedings/ingolf_bork_grand_piano_and_upright_piano_differences_in_sound_and_radiation.pdf#page=3) excite le chevalet d’un Bösendorfer de 2 m. Couvercle ouvert, le spectre mesuré près du pianiste diffère de celui mesuré vers l’ouverture. | Suivre la vibration du chevalet à la table puis à l’air. Une prise stéréo fixe ne permet pas de reconstituer les positions d’écoute ni d’isoler l’effet du couvercle. |

## Du grave à l’aigu

[Stulov, 2008, fig. 1 et tableau 1, p. 980](https://homes.ioc.ee/stulov/appl08.pdf#page=4) décrit un plan pour l’Estonia-Minion. Son [calcul du La5, fig. 5 et § 4](https://homes.ioc.ee/stulov/appl08.pdf#page=7) montre l’influence du point de frappe sur le spectre. Il suppose des cordes parfaitement souples et néglige leur couplage et le mouvement du chevalet. Ce plan ne décrit ni la prise de son ni le modèle D de la visite.

| Note · fréquence théorique | Plan Estonia-Minion | Ce que permet la lecture des [fichiers locaux](../../public/piano-samples.json) |
| --- | --- | --- |
| La0 · 27,50 Hz | Une corde à double filage | Ralentir Do3 de 27 demi-tons multiplie les durées par 4,76. Cela ne restitue pas l’attaque du grave. |
| Do3 · 130,81 Hz | Deux cordes filées | Lire Do3 à vitesse normale préserve le timbre de la prise. Le nombre de cordes du piano enregistré reste à établir. |
| La5 · 880 Hz | Trois cordes nues | Accélérer Do5 de 9 demi-tons ramène les durées à 59,5 %. Le changement de vitesse conserve les rapports entre les partiels de la prise, sans reproduire ceux du La5 réel. |

**Calcul.** En tempérament égal avec La4 à 440 Hz, le rapport La5/La0 vaut 32. Pour un décalage de *n* demi-tons obtenu par changement de vitesse, les durées sont multipliées par 2<sup>−n/12</sup> avant toute coupure.

**Accord réel.** L’accord situe la note par rapport à une référence. L’inharmonicité indique à quel point ses partiels s’écartent des multiples entiers de la fondamentale. [Rigaud, David et Daudet, 2013, fig. 7–8](https://www.institut-langevin.espci.fr/biblio/2020/3/5/916/files/2013_a_parametric_model_and_estimation_techniques_for_the_inharmonicity_and_tuning_of_the_piano.pdf) les estiment conjointement sur deux pianos à queue de la base RWC. Garder les 32 cycles comme repère théorique et identifier toute transposition avant l’écoute.
