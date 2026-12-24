# V2.5 · Du grave à l’aigu

**Étude pour Loïc · 24 décembre 2026 · validée**

[Sources, calculs et audit audio](sources-v2-5.md) · [Feuille de route et critères](feuille-de-route-v2-5.md) · [Pédale forte validée](http://127.0.0.1:5686/?mode=comprendre&parcours=pedale) · [Étude dans Timeline](http://127.0.0.1:5469/?page=history&id=pianocadre25)

## Pourquoi ne peut-on pas simplement allonger toutes les cordes graves ?

Je recommande **La0, Do3 et La5**, dans une comparaison libre et silencieuse au départ. Le [plan de cordage étudié par Stulov](https://homes.ioc.ee/stulov/appl08.pdf#page=5) donne pour ces trois notes les longueurs, les masses et les tensions nécessaires à une explication quantitative. Le Do4 reste le point de retour aux trois expériences existantes.

L’instrument de référence est le **petit piano à queue Estonia-Minion** étudié avec la manufacture de Tallinn, dans la version du plan proposée en 2008. Il s’agit d’un dimensionnement publié, pas d’un relevé acoustique d’un piano de série. La variante graphique D du projet sert à s’orienter sur le clavier. Elle ne représente pas ce plan à l’échelle. Une planche distincte, titrée « Exemple de construction · Estonia-Minion », évite de confondre les deux instruments.

## Trois notes, trois constructions

| Note · MIDI · touche | Hauteur théorique | Cordes par touche | Longueur vibrante | Acier et filage | Masse linéique | Tension |
|---|---:|---:|---:|---|---:|---:|
| La0 · A0 · 21 · 1 | 27,50 Hz | 1 | 1 239,2 mm | Âme de 1,500 mm, cuivre en deux couches | 290,6 g/m | 1 350 N |
| Do3 · C3 · 48 · 28 | 130,81 Hz | 2 | 1 007,4 mm | Âme de 0,975 mm, fil de cuivre de 0,20 mm | 10,8 g/m | 747 N |
| La5 · A5 · 81 · 61 | 880,00 Hz | 3 | 208,3 mm | Acier nu de 0,900 mm | 5,0 g/m | 672 N |

Les dimensions sont données par corde. Diamètres, masses et tensions proviennent du tableau 1 de Stulov, les fréquences de la convention du projet. Les valeurs d’accord réelles et la carte des étouffoirs de cet instrument restent inconnues. [Détail des preuves et des arrondis](sources-v2-5.md#le-plan-de-cordage).

**Ce que l’élève peut découvrir**

- De La0 à Do3, la longueur diminue de moins d’un cinquième, mais la fréquence est multipliée par 4,76. La masse par mètre est divisée par près de 27. Le cuivre permet une corde grave assez courte pour tenir dans la caisse.
- De La0 à La5, cinq octaves séparent les deux notes. La fréquence est multipliée par 32 pour un rapport de longueurs proche de 6. L’élève peut expliquer pourquoi la longueur seule ne suffit pas.
- Trois cordes associées à une touche visent le même unisson. Leur nombre ne multiplie pas la fréquence. Un seul marteau frappe le groupe. Les écarts d’accord et le couplage peuvent modifier le timbre et la décroissance. [Explication du constructeur](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism004.html)

## Arbitrer avec les notes du projet

Le nom français suit le numéro scientifique du projet. Le Do central est Do4, C4, MIDI 60. Les colonnes de cordes comparent les conventions du code avec la distribution de la référence. La colonne étouffoir décrit **uniquement** le code V1 et D.

| Note | MIDI | Hz théoriques | Origine du choix | Cordes V1 et D → Estonia | Étouffoir V1 et D | Données du tableau 1 |
|---|---:|---:|---|---|---|---|
| La0 | 21 | 27,50 | Proposition grave | 1 → 1 | Oui | Complètes |
| La1 | 33 | 55,00 | V1 leçon et Anatomie, hypothèse | 1 → 2 | Oui | Pas de ligne individuelle |
| La2 | 45 | 110,00 | V1 leçon, bouton Médium | 2 → 2 | Oui | Pas de ligne individuelle |
| Do3 | 48 | 130,81 | Proposition intermédiaire | 2 → 2 | Oui | Complètes |
| Do4 | 60 | 261,63 | V1 Anatomie et V2.4.1, hypothèse | 3 → 3 | Oui | Pas de ligne individuelle |
| La4 | 69 | 440,00 | Alternative audio | 3 → 3 | Oui | Complètes |
| La5 | 81 | 880,00 | Proposition aiguë | 3 → 3 | Oui | Complètes |
| Do6 | 84 | 1 046,50 | V1 leçon, hypothèse | 3 → 3 | Oui | Pas de ligne individuelle |
| Do7 | 96 | 2 093,00 | V1 Anatomie | 3 → 3 | Non | Pas de ligne individuelle |

- **La1, Do4, Do6** privilégie le repère familier du Do4. La distribution est 1/3/3 dans D et 2/3/3 dans la référence. Le groupe de deux manque dans D, celui d’une corde manque dans la référence.
- **La1, La2, Do6** reproduit les trois boutons V1. La2 reste une note grave dans beaucoup de contextes. Sur ce plan les deux La ont deux cordes. Aucun des trois fichiers n’existe à hauteur native.
- **La1, Do4, Do7** reprend Anatomie V1 et permet d’interroger la limite des étouffoirs selon le code. Cette question introduit une deuxième variable que l’étude ne peut pas documenter touche par touche sur l’Estonia.
- **La0, Do3, La4** offre deux fichiers natifs et le repère de 440 Hz. La5 offre une corde presque deux fois plus courte que La4 et un contraste plus net en vue commune. Choisir La4 si l’écoute native de deux exemples prime sur le contraste visuel.

**Décision validée** · La0, Do3 et La5 pour le prototype silencieux. La variante La4 est écartée. Le Do4 conserve son écoute dans les parcours existants.

## Une expérience de deux minutes

1. **Situer.** Depuis Anatomie → Cordes ou Comprendre → Du grave à l’aigu, choisir l’une des trois touches librement. Montrer les trois positions sur un clavier commun. Conserver la caméra de départ pour le retour. Aucun démarrage automatique.
2. **Comparer.** Épingler une note, en choisir une autre. Aligner les extrémités parlantes sur une même règle. Mettre la portion vibrante en évidence entre appui avant et chevalet de table. Afficher les prolongements en gris, hors cote. La longueur montrée reste indépendante du zoom.
3. **Regarder de près.** Basculer en macro commune pour compter les cordes et distinguer l’âme de la ou des couches de cuivre. Donner un repère de 1 mm. Séparer la coupe explicative du dessin coté si les diamètres individuels sont inconnus. Le diamètre apparent, la longueur et le nombre de cordes ont chacun leur légende.
4. **Essayer.** Sur une corde idéale, conserver longueur et tension puis doubler la masse par mètre. Lire la fréquence calculée avant et après. Réinitialiser en un geste. Le calcul ne déplace aucune pièce dans D. [Exemple et graphique](feuille-de-route-v2-5.md#graphiques-et-accessibilité).
5. **Revenir.** « Retrouver le Do4 » ouvre Après la frappe sur ses trois cordes sans attaque. Retour restaure le duo comparé, le zoom et la provenance. Aucune évaluation imposée.

**Limites de la première livraison** · Pas de nouvelle mécanique à trois notes, de modélisation intégrale de l’Estonia, de prise de son, d’accordage interactif, de levée collective ou de résonance sympathique. Le présent jalon ne contient que l’étude.
