# Feuille de double relecture

[Retour au dossier](README.md) · Première saisie provisoire. **Aucune des deux validations indépendantes n’est acquise.** Repartir de la [page 7 de Chicago](https://www.lib.uchicago.edu/chopin/images/112/chopin112-007r.jpg). University of Chicago Library, Hanna Holborn Gray Special Collections Research Center.

## Ordre de travail

1. **Lecture A, gravure.** Relever séparément les deux portées depuis la vue couleur, sans consulter les CSV. Compter les barres et les groupes, vérifier clefs, armure, octaves, altérations, silences, valeurs, abréviations, arcs et indications. Comparer ensuite avec la saisie.
2. **Lecture B, indépendante.** Un autre lecteur reprend le témoin sans les décisions de A. Lire verticalement les accords et les simultanéités, contrôler chaque ligne en remontant depuis sa dernière barre, puis les jonctions entre systèmes. Inclure les deux portées, les pédales et les marques expressives.
3. **Réconciliation.** Localiser chaque différence par système, mesure, position et portée. Inscrire les lectures A et B, la justification tirée du témoin, la décision, les initiales et la date. Si la gravure ne tranche pas, conserver l’incertitude et proposer une option d’exécution séparée. Ne jamais corriger depuis une autre édition.
4. **Gel.** Après résolution, recalculer les contrôles et les empreintes, versionner la saisie puis la carte d’interprétation séparément. Toute correction réouvre les contrôles des mesures et liaisons touchées.

| Système sur la page | Étendue | A | B | Points de contrôle prioritaires |
|---|---|---|---|---|
| 3 | Levée et 1–5 | À faire | À faire | Exclure la fin du nº 3. Valeurs pointées, changements d’altérations internes, accords serrés et début des abréviations. |
| 4 | 6–12 | À faire | À faire | Répétitions abrégées, prolongation supposée 8–9, petite note 11, groupe de trois et silences 12. |
| 5 | 13–17 | À faire | À faire | Comparer les altérations 14–15 à la gravure sans recopier 2–3. Ornement 16, hauteur sur lignes supplémentaires à 17 position 1, octaves et voix intérieures de la main gauche, remontée de forte. |
| 6 | 18–25 | À faire | À faire | Triolet et forte 18, petite note 19, prolongation supposée 20, accords serrés 23–24, distinction des hampes et des barres, valeurs finales et points d’orgue. |

### Registre à compléter

| Repère | Lecture initiale à vérifier | Lecture A | Lecture B | Arbitrage et visa |
|---|---|---|---|---|
| 8–9 et 20, D | Deux prolongations proposées | — | — | Ouvert |
| 11, 16, 19, D | Petites notes et ornement non développés | — | — | Ouvert |
| 17, D et G | Registres du saut et des accords | — | — | Ouvert |
| 17–18, pédale | Deux remontées rattachées à la position 2 | — | — | Ouvert |
| 23–25, G | Densité et disposition des voix graves | — | — | Ouvert |

## N1 documentaire et vérification des données

Vérification locale du 29 décembre 2026. Consultation directe de CHOP112, CHOP112.1 et CHOP112.7 en Chromium sans fenêtre, profil temporaire isolé. Comparaison avec la copie de 1839 déjà identifiée. Aucun essai de restitution sonore ou mécanique.

- 145 lignes de lecture hors en-tête. Les 52 couples mesure–portée couvrent sans lacune ni chevauchement la levée puis 25 mesures, soit 101 noires par portée. Vérification en fractions exactes.
- 600 hauteurs après développement des occurrences, dont 79 sur la portée supérieure et 521 sur l’inférieure. Ce décompte inclut les fins de liaison et exclut le développement des ornements. Les 189 positions de début distinctes ne préjugent pas du nombre final de frappes.
- Étendue calculée de 28 à 84 selon la numérotation MIDI, sans fichier MIDI. Aucun chevauchement strict sur une même touche. Les deux prolongations proposées rejoignent une tête de même hauteur à la borne exacte.
- Quatre événements de forte ordonnés et alternés, retour au repos. Cohérence interne uniquement. Ces tests ne certifient ni les hauteurs lues ni le placement des signes.

| Fichier initial | SHA-256 |
|---|---|
| [lecture.csv](lecture.csv) | `1a887e631875553694a9c5f9a6f2efa44af42ab4da48f39250b77800fee837cb` |
| [pedales.csv](pedales.csv) | `d75d4d01c4c8ea61ccc363bc980d562e1bf17b331b3b79991a3ce5eb1f2ae556` |
