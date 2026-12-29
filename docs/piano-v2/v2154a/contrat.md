# Préparation pour le lecteur V2.15.3-B

[Retour au bilan](README.md) · [Contrat B](../../../studies/piano-v2/v2153b/CONTRAT.md) et [compilateur](../../../studies/piano-v2/v2153b/score.mjs) lus en `337d7d5`.

**La grille n’est pas une entrée exécutable.** Elle conserve des durées de notation. Le compilateur attend des durées de touche, une carte de tempo et des intervalles de forte décidés. Un champ inconnu doit rester en attente. Une piste vide de pédale signifierait à tort que le morceau se joue sans pédale.

## Projection des notes

[grille.csv](grille.csv) · Source des données musicales, Chopin op. 28 nº 4, [Chicago CHOP112.7](https://www.lib.uchicago.edu/chopin/images/112/chopin112-007r.jpg). University of Chicago Library, Hanna Holborn Gray Special Collections Research Center.

| Champ de travail | Conversion proposée |
|---|---|
| measures, beats, ppq | 26 mesures techniques, 4 noires, 960 subdivisions par noire. Les tiers valent 320, les quarts 240. Aucune quantification des fractions. |
| measure | Mesure éditoriale + 1. La première mesure technique contient seulement la levée à partir de la position 2 880. La mesure écrite 1 commence en mesure technique 2. |
| position | Position écrite × 960, majorée de 2 880 pour la levée seule. La date désigne le contact. |
| id, midi | Identifiant construit avec portée, mesure éditoriale, position technique et hauteur. C4 = 60. Un numéro de touche ne constitue pas un fichier MIDI. |
| origine | L suivi de la ligne physique de partition.csv, en-tête compris, puis occurrence à partir de 1 et hauteur. Le signe + joint les deux têtes d’une prolongation. |
| writtenTicks | Étendue écrite après fusion proposée. Conserver cette colonne dans les données de revue. Construire séparément duration après décision d’articulation et de réarmement. |

**Levée.** L’origine musicale est le tick 2 880, la fin exclusive le tick 99 840. Les 96 960 ticks utiles valent 101 noires. Les 2 880 premiers ticks sont un décalage technique. Commencer le transport près de la levée en laissant la préparation mécanique de 60 ms. Éviter trois noires de silence imposées. Masquer la mesure technique supplémentaire dans les numéros affichés. L’œuvre entière inclut la levée, un passage 1–1 commence en mesure technique 2. Un départ en cours d’œuvre reconstruit les états sans refrappe.

**Liaisons.** Les arcs courts entre têtes de même hauteur en 8–9 et 20 sont proposés comme prolongations réversibles. La partition garde les quatre têtes. La grille joint les deux G♯4 en mesure technique 9 position 2 880, durée écrite 1 920, et les deux F♯4 en mesure technique 21 position 0, durée écrite 3 600. Une entrée en mesure écrite 9 retrouve la tenue. Les autres arcs restent du phrasé. En particulier, l’arc sous la figure de 12 se termine avant la barre. Aucun raccord automatique vers 13.

## Ce qui reste à choisir

Les repères du [registre](signes.csv) sont exprimés en mesures **écrites**. Les décisions ci-dessous restent hors de la partition.

| Objet | Préparation et limite |
|---|---|
| Forte | Deux paires de signes. Pour les futures entrées de type forte, première paire en mesure technique 18 près de 0, deuxième en 19 près de 960. Les deux étoiles sont graphiquement entre les croches 4 et 5 de la basse. Examiner les positions 1 440 et 1 920 comme repères voisins, sans transformer la distance graphique en instant exact. Le CSV de V2.15.3-A proposait 1 920 dans les deux cas. Ne pas l’imposer. Décider de l’ordre avec les attaques, puis calculer duration par différence. |
| Petites notes et tour | En 11 et 19, petit B4 barré avant A4. En 16, signe entre A♯4 et G5. Conserver leurs ancrages séparément. Restent à déterminer le temps pris, les hauteurs auxiliaires, l’ordre et la durée. Aucun événement inventé dans la grille. |
| Nuances | Les indications espress., f, dim., p, smorz., pp, accents et soufflets sont des repères graphiques. Conserver leur portée et leurs limites incertaines à part. B ne traite pas de gain par note. Aucun équivalent numérique imposé. |
| Tempo | Largo sans chiffre. Stretto vers 16–18 et smorz. vers 21–22. Le contrat demande un premier point en mesure technique 1 position 0 puis des points strictement ordonnés, en noires par minute. Si la pulsation retenue est la blanche, doubler son chiffre. B applique des paliers. Garder la vitesse utilisateur indépendante. |
| Points d’orgue | En mesure technique 24 position 1 920, prolonger le silence sans maintenir artificiellement la touche. En 26 position 0, distinguer tenue de l’accord et décroissance après libération. Un seul arrêt commun par signe doublé sur les deux portées. B ne dispose pas de champ d’attente. Examiner une extension ou des paliers de tempo explicitement approuvés. Ne pas ajouter de mesures ni doubler les temps d’arrêt. |

## Vérifications

Les 600 hauteurs donnent **598 lignes** après les deux prolongations proposées, avant ornements. Les identifiants sont uniques, les bornes exactes, les positions entières et les hauteurs comprises entre 28 et 84. La projection utilise 37 touches et 17 racines selon la carte actuelle, hors ornements. Cela ne mesure ni la consommation PCM ni la polyphonie effective.

**436 enchaînements** sur une même touche commencent exactement à la fin de la valeur écrite précédente. Les transmettre tels quels comme durées physiques empêcherait le réarmement. Pour chaque répétition, vérifier après application du tempo que la touche est libérée au plus tard 60 ms de référence avant le contact suivant, avec au moins 120 ms entre contacts. Vérifier également les marges initiale et finale. Ne pas appliquer une soustraction uniforme à toutes les valeurs.

Essai isolé en mémoire sur le compilateur et le transport sauvegardés, sans serveur ni audio. Une grille synthétique de 26 mesures à 120 noires/minute, valeur de test sans lien avec le tempo de Chopin, confirme une première date à 1 500 ms au tick 2 880 et 27 bornes jusqu’à 52 000 ms. L’absence de tempo et deux attaques contiguës sur une touche sont refusées. Une séparation suffisante accepte les deux attaques.

Avant intégration, soumettre à revue la lecture des signes, les durées de touche et les choix expressifs. Mesurer ensuite les voix, le cache et les reprises sous forte dans le moteur. Aucun de ces résultats physiques ne se déduit des contrôles de grille.
