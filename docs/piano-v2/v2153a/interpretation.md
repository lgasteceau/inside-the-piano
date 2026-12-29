# De la lecture écrite à l’interprétation

[Source et statut](README.md) · Première lecture du nº 4, p. 7, CHOP112.7. University of Chicago Library, Hanna Holborn Gray Special Collections Research Center.

## Couche 1 · Lecture de la gravure

[lecture.csv](lecture.csv) conserve les deux portées séparées. La signature est un C barré. L’unité de calcul est la noire, indépendamment de la pulsation choisie. La mesure 0 désigne la levée d’une noire, puis viennent 25 mesures de quatre noires. Les positions commencent à zéro. Les fractions restent exactes, notamment dans les triolets. Importer les colonnes comme texte avant conversion rationnelle pour éviter les dates automatiques des tableurs.

| Champ | Convention |
|---|---|
| mesure, position | Début écrit dans la mesure. L’origine absolue vaut 0 pour la levée, puis 1 + 4 × (mesure − 1). |
| portee | D pour la portée supérieure, G pour l’inférieure. Ne pas déduire le doigté ni la main réelle. |
| duree, occurrences | Durée unitaire écrite et nombre de groupes consécutifs de même contenu. Pour chaque indice i de 0 à occurrences − 1, l’attaque écrite est à position + i × duree. Un groupe répété n’est pas une longue tenue. |
| notes | Hauteurs simultanées séparées par une espace, avec C4 = do central, # et b explicites après application de l’armure et des altérations. « rest » réserve une durée sans frappe. |
| annotation | Repère de lecture, dont les abréviations développées, petites notes et liaisons provisoires. Ne pas traiter les petites notes comme des attaques supplémentaires avant décision. |

Identifiant proposé pour chaque tête développée · mesure, portée, position rationnelle, hauteur. Conserver le lien à la ligne source et à l’occurrence. Fusionner uniquement les prolongations confirmées dans la projection jouée. Préserver les deux têtes écrites. Pour une même touche simultanée sur deux portées, préserver les deux origines et produire un seul contact physique.

[pedales.csv](pedales.csv) consigne les deux paires observées. 1 signifie enfoncer la forte, 0 la relever. Les positions sont des rattachements proposés aux divisions voisines. Aux mesures 17 et 18, le signe de remontée se situe entre des têtes. L’alignement exact et l’ordre avec les attaques voisines restent ouverts. Aucune pédale ajoutée et aucun mouvement de douce ou de sostenuto.

## Couche 2 · Interprétation à décider

| Indication ou problème | Choix à examiner séparément |
|---|---|
| Largo, espress. au début | Choisir une pulsation de référence après relecture. Aucun chiffre métronomique déduit du mot Largo. |
| Accents et soufflets, notamment m. 8–9, 12 et 16–18 | Reporter les limites graphiques et distinguer accent local et évolution du niveau. Ne pas affecter de vélocité uniforme présentée comme originale. |
| Petites notes m. 11 et 19, ornement m. 16 | Déterminer le type, les hauteurs auxiliaires, l’ordre et le temps emprunté. Aucun développement automatique ni emprunt à une exécution existante. |
| Stretto m. 16–18, f m. 17, dim. m. 18, p m. 19, smorz. vers m. 21, pp m. 24 | Séparer la progression du tempo de celle du gain. Vérifier la fin des tirets de stretto. Ne pas confondre f et pédale forte. |
| Silence m. 23 et accord final m. 25 | Deux points de suspension temporelle à régler, chacun commun aux deux portées. Ne pas doubler une attente parce que le signe est répété en bas. |
| Accords réitérés | Fixer les relâchements physiques dans une couche d’articulation. Conserver les durées écrites intactes, même si le marteau a besoin d’un délai de réarmement. |

## Couche 3 · Données pour V2.15.4

Proposition d’échange à rapprocher du fil parallèle. Les CSV restent documentaires, sans import automatique.

1. Développer les groupes en événements musicaux. Garder mesure, position et durée rationnelles, hauteur, portée, identifiant et provenance. Pour chaque pédale, garder mesure, position, type, état et priorité explicite lors d’une coïncidence.
2. Prévoir une carte de tempo distincte avec mesure, position, unité de pulsation, pulsations par minute et mode de transition. Réserver les prolongations des points d’orgue à une table d’attentes. Aucune valeur de tempo renseignée à ce stade. Refuser un rendu sans choix explicite. Pour une pulsation de deux noires, convertir en noires par minute en doublant le chiffre.
3. Projeter les dates par intégration du tempo puis appliquer les attentes une seule fois. La vitesse de l’utilisateur reste un multiplicateur du transport. Aucun temps en millisecondes dans les fichiers de lecture.
4. Remplacer les sections fixes de 2 s du [prototype V2.15.2](../../../studies/piano-v2/v2152/transport.mjs) par les bornes calculées. L’œuvre entière inclut la levée. Un passage commençant à 1 l’exclut, sauf choix explicite. Inclure le début et exclure la borne suivante. Reconstruire les tenues et la forte avant l’entrée, notamment m. 9.
5. Pour le prototype actuel, prévoir 60 ms de préparation avant le premier impact, 120 ms au moins entre deux contacts de la même touche et la libération précédente avant la nouvelle montée. Réserver la fin du retour au dernier contact. Contrôler les répétitions après projection. Signaler les conflits au lieu de tronquer la partition. Ces chiffres proviennent du prototype silencieux et restent à rapprocher du futur moteur.

**Condition de passage** · Double relecture close, éléments incertains arbitrés, choix d’interprétation versionnés et compatibilité vérifiée avec le contrat commun. Ne pas intégrer les fichiers bruts comme une exécution définitive.
