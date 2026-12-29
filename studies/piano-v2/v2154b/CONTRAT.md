# V2.15.4-B · Passer de la lecture à l’exécution

Deux entrées sont disponibles. [compile](score.mjs) reçoit une interprétation en temps musical. [fromGrid](grid.mjs) adapte les têtes développées de la [grille de revue A](../../../docs/piano-v2/v2154a/contrat.md). Aucun lecteur CSV automatique. Les deux fonctions ont été vérifiées sur des exemples techniques inventés. Le studio ne charge aucun fichier de l’étude A.

## De la grille A au lecteur

Pour une grille technique avec levée, donner à fromGrid les paramètres measures, beats, ppq et pickupTicks, les lignes grille et les décisions d’interprétation. Les nombres doivent être convertis explicitement en entiers avant appel. Garder les références d’origine sous forme de chaînes.

| Champ | Règle |
|---|---|
| measures, beats, ppq | Nombre de mesures techniques, nombre de noires par mesure complète, subdivisions par noire |
| pickupTicks | Longueur utile de la première mesure en subdivisions. Strictement comprise entre zéro et une mesure complète |
| grille[] | Une tête par ligne avec id unique, measure technique à partir de 1, position entière, writtenTicks, midi 21–108 et origine |
| decisions[id] | portee D ou G, duration physique entière en subdivisions, gain facultatif. La durée physique doit être positive et ne pas dépasser la durée écrite |
| liaisons[] | Objets de, vers utilisant les identifiants de grille. Une prolongation déjà fusionnée conserve son origine composée et ne reçoit aucune deuxième liaison |
| tempo, nuances, pedales, attentes | Pistes séparées en coordonnées **éditoriales** selon les règles ci-dessous |

La mesure technique 1 devient la levée 0. Le retrait sur sa position vaut beats × ppq − pickupTicks. La mesure technique 2 devient la mesure écrite 1. Par exemple, avec 4 noires, 960 subdivisions et une levée de 960, la position technique 2 880 devient la position écrite 0. Seule la marge mécanique de 60 ms précède le premier contact placé à cette origine. Le test à 120 noires/minute place le début de la mesure 1 à 560 ms. La plage 1–1 exclut la levée et restitue les tenues antérieures.

Un identifiant ne suffit pas pour décider de la durée, du niveau, du doigté ou d’une pédale. L’appelant conserve le registre des décisions et des signes en attente. L’adaptateur exige une portée explicite, y compris si elle est encodée dans l’identifiant. Une piste absente est une erreur. Donner une liste vide constitue un choix explicite. Les ornements doivent être résolus en têtes avant projection.

## Temps musical de compile

Le scénario [short](score.mjs) fournit un exemple complet. Les durées, positions, longueur de levée et unités sont des entiers ou des fractions positives ou nulles écrites sous forme de texte, par exemple `"1/3"`. La noire vaut 1. Les opérations de placement restent entières sur un dénominateur commun, plafonné à un milliard. La conversion en millisecondes utilise ensuite des nombres flottants.

| Piste | Convention |
|---|---|
| Cadre | label, mesures complètes de 1 à 2 000, largeur constante de 4 noires par défaut, levee plus courte et facultative |
| lecture | id, mesure, position à partir de zéro, portee D ou G, duree, occurrences, notes séparées par une espace ou rest, source facultative. C4 vaut 60, # et b sont explicites. Une occurrence répète le groupe à chaque duree |
| Articulation | articulation facultative en noires dans la lecture directe, sinon la durée écrite est utilisée pour les scénarios. La grille de revue exige une décision distincte. Un conflit de réarmement est signalé, sans raccourcissement automatique |
| liaisons | de et vers au format id/indice/hauteur, indice d’occurrence à partir de zéro. Hauteur identique et têtes consécutives obligatoires. Les deux origines restent présentes dans heads et les identifiants du contact |
| tempo | mesure, position, unite en noires, bpm positif et transition palier ou lineaire. Premier point à l’origine et dernier palier. Une rampe est linéaire en pulsations par minute selon la position musicale. La durée s’obtient en intégrant l’inverse du tempo |
| attentes | mesure, position, duree en noires au tempo local. Une seule attente commune par position. La phase avant décale aussi les événements exactement à cette position. La phase apres conserve le contact à cette date et retarde les événements suivants. Utiliser apres au début d’une tenue ou d’un silence. Aucun allongement de la prise au-delà de sa durée naturelle |
| nuances | mesure, position et gain dans ]0, 1]. Premier point à l’origine, valeurs par paliers. Un gain local de ligne remplace celui de la piste. Pour un unisson le gain maximal et la dernière libération sont retenus |
| pedales | mesure, position, pedale forte, etat 1 puis 0, priorite entière croissante en cas de simultanéité. Les fronts doivent être ordonnés et appariés. La levée effective est l’union des intervalles de touche et de forte. Une reprise sans intervalle de repos ne crée aucun amortissement intermédiaire |

La carte de tempo, les attentes et les gains ne dépendent pas de la vitesse utilisateur. À 0,5×, 0,75× et 1×, la transposition de la prise reste celle de sa zone. La position écrite désigne l’impact. Le geste commence 60 ms de référence avant, le contact dure 28 ms puis le retour jusqu’à 92 ms. Il faut au moins 120 ms entre deux contacts de la même touche et la libération précédente doit précéder ou coïncider avec la prochaine montée. La dernière mesure doit laisser le temps du retour.

## Validation avant intégration

1. Confirmer les têtes, prolongations, petites notes et références d’origine. Conserver la lecture écrite à part.
2. Versionner les durées physiques, niveaux, tempi, attentes et ordres des pédales. Résoudre chaque conflit de réarmement.
3. Vérifier la charge sur chaque départ de passage. La capacité dépend des voix tenues, queues d’amortissement, prises encore naturelles, accords à venir et changements de fenêtre. La démonstration actuelle ne qualifie aucune partition particulière.
4. Vérifier les attaques et fondus sur les sorties physiques. Le moteur ne synthétise ni résonance sympathique, ni nouvelle couleur de timbre, ni pédalisation continue.
