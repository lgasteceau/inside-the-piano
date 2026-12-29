# V2.15.4-A · Double relecture du Prélude nº 4

**29 décembre 2026 · Deux passes réalisées. Partition corrigée pour revue. Interprétation et intégration en attente.**

Deux corrections de hauteur concernent la portée grave aux mesures 16 et 19. Elles modifient huit occurrences après développement des répétitions. La levée et les 25 mesures sont couvertes. Le tempo, les durées physiques, les ornements, les remontées de pédale et les suspensions ne sont pas figés.

| Fichier | Usage |
|---|---|
| [Partition relue](partition.csv) | Valeurs écrites, silences et abréviations, selon les [conventions de V2.15.3-A](../v2153a/interpretation.md). |
| [Passe A](passe-a.txt) et [passe B](passe-b.md) | Relevés avant arbitrage. Leurs divergences sont conservées pour vérification. |
| [Signes](signes.csv) | Indications de la gravure et questions d’exécution, en numérotation éditoriale. |
| [Grille de travail](grille.csv) et [contrat](contrat.md) | Projection exacte en subdivisions musicales avec deux prolongations proposées. Aucune durée de touche imposée. |

## Source et indépendance

Frédéric Chopin, *Vingt-quatre préludes pour le piano*, op. 28 nº 4, Leipzig, Breitkopf & Härtel [1839], cotage 6088, M25.C54P8 c.1. [Notice 112](https://pi.lib.uchicago.edu/1001/dig/chopin/112) · [seule vue musicale consultée, CHOP112.7, p. 7](https://www.lib.uchicago.edu/chopin/images/112/chopin112-007r.jpg). University of Chicago Library, Hanna Holborn Gray Special Collections Research Center.

L’identité du témoin et les conditions de réemploi sont documentées dans le [dossier sauvegardé en 1395603](../v2153a/README.md). Vue couleur de 2 000 × 2 318 pixels, 815 548 octets, SHA-256 `eac02326959256fcaa20acc6cbfa84647481b3783426e26cae93f977451bb618`. Image temporaire retirée après examen. Aucun autre témoin musical, enregistrement ou MIDI tiers.

- **A** · Parcours horizontal, portée supérieure puis inférieure. Le premier relevé rejoint la saisie antérieure sur les 257 groupes développés, silences compris. La vérification agrandie a ensuite révélé deux erreurs reprises de cette saisie. L’historique de V2.15.3-A restait connu du lecteur A. Cette passe n’était donc pas aveugle.
- **B** · Second contexte de lecture, sans l’historique, le CSV antérieur ni A. Parcours vertical de la fin vers le début sur la même vue. Le relevé a été établi avant communication des résultats. Les unités sont différentes pour les deux passes.
- **Confrontation** · Conversion des valeurs en douzièmes de noire, développement des répétitions puis comparaison par mesure et portée. La superposition de valeurs proposée par B en 25 G a été contrôlée visuellement à part. Les désaccords ont été revus à fort grossissement sur la même image. Les deux lectures sont automatisées, de la même famille de modèles. Elles ne valent ni deux avis humains ni deux sources indépendantes.

| Système depuis le haut | Couverture des deux passes | Contrôle particulier |
|---|---|---|
| 3 | Levée puis 1–5 | Départ après le premier Fine, valeurs pointées, altérations et secondes serrées. |
| 4 | 6–12 | Abréviations, arc 8–9, petite note 11, triolet et silences 12. |
| 5 | 13–17 | Altérations 14–16, ornement, lignes supplémentaires et première pédale. |
| 6 | 18–25 | Triolet, seconde pédale, arc 20, accords finaux et points d’orgue. |

## Corrections et arbitrages

Positions en noires depuis zéro. G désigne la portée inférieure, D la supérieure. Les décisions viennent de la position des têtes et des signes sur la gravure, sans complément harmonique.

| Repère | Écart | Décision documentée |
|---|---|---|
| **16 G, 2 et 3** | La saisie et le premier relevé A donnaient G♯3 puis G3. B et le contrôle agrandi de A donnent A♯3 puis A3. | **Corriger** les deux groupes de deux croches. La tête supérieure est traversée par la ligne supérieure de la portée de fa. Dièse puis bécarre. |
| **19 G, 2** | B2 dans la saisie et le relevé A initial. B et le contrôle agrandi donnent C3. | **Corriger** la basse de la seconde blanche barrée, quatre occurrences. La tête monte de la ligne du si à l’interligne suivant. |
| 10 G, 2 | B prolonge B2 D♯3 A3. | Garder C3 E3 A3. Les deux têtes basses du groupe barré remontent chacune d’un degré dans les interlignes. |
| 12 D, 2 | B lit C♯4. | Garder D♯4. La tête est sous la première ligne de la portée, au-dessus du trait supplémentaire qui traverse le C4 précédent. |
| 15 G, 1 | B fait descendre la basse à E3 dès la troisième croche. | Garder F3 pendant les quatre premières croches. Les quatre têtes basses sont sur la même ligne. E3 apparaît avec le groupe barré. |
| 22 G | B lit D3 à l’intérieur des accords. | Garder E3. La voix intérieure est entre les lignes de ré et de fa sur les trois groupes. |
| 23 G, 0 | B lit E3 au sommet. | Garder G3, immédiatement sous la ligne supérieure. Les deux têtes graves décalées donnent B♭2 et C3. |
| 25 D et G | B propose des blanches au-dessus des deux rondes graves. | Garder les rondes. À fort grossissement, les hampes de 24 s’arrêtent avant la barre. Aucune hampe visible sur les têtes finales des deux portées. La durée du point d’orgue reste ouverte. |

Les deux passes convergent sur **C6 en 17 D**, traversé par la deuxième ligne supplémentaire, et sur **les deux accords de 24 G**, de cinq puis six têtes. Le CSV change uniquement leurs annotations de contrôle. Les traits de 16–18 sont relevés avec le texte *stretto*, sans en déduire d’attaques. Le [registre des signes](signes.csv) conserve les réserves. Les limites exactes des grands arcs figurent comme observations dans la passe B, sans conversion en durées.

## Contrôles et limite de livraison

- 145 lignes de partition, 52 couples mesure–portée. Durées rationnelles vérifiées, une noire de levée puis 25 × 4 noires sur chaque portée. Les 600 hauteurs développées se répartissent en 79 et 521, hors petites notes et ornement.
- Trois lignes de hauteurs corrigées et trois annotations mises à jour par rapport à `1395603`. Les fichiers d’origine restent intacts.
- [Projection et tests de contrat](contrat.md) sur la version `337d7d5`. Aucun essai acoustique, aucune lecture de banque privée, aucun raccord au produit. Une validation humaine ciblée des arbitrages et des choix expressifs reste recommandée avant écoute.
