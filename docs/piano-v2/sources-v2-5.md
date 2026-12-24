# Du grave à l’aigu · Sources et audit

[Note de décision](cadrage-v2-5.md) · [Feuille de route](feuille-de-route-v2-5.md) · Vérifications du 24 décembre 2026

## Le plan de cordage

**Publié** désigne un paramètre explicitement donné par l’auteur. **Calculé** désigne un résultat dérivé sous hypothèses. **Observé** s’applique au code ou à un fichier local. **Illustratif** désigne une convention de représentation. Une case inconnue reste sans valeur, y compris si un autre instrument offre une donnée plausible.

1. [A. Stulov, *Physical modelling of the piano string scale*, Applied Acoustics 69, 977–984, 2008](https://homes.ioc.ee/stulov/appl08.pdf#page=4). Source de dimensionnement retenue. La figure 1 et le texte associé décrivent l’Estonia-Minion. Les touches 1–10 ont une corde, 11–29 deux et les suivantes trois. Les touches 1–26 terminent leurs cordes sur le chevalet des basses. Do3, touche 28, a donc encore deux cordes filées sur l’autre chevalet. Le changement de chevalet et celui du nombre de cordes ne coïncident pas.
2. [Même étude, tableau 1 et commentaire, p. 981](https://homes.ioc.ee/stulov/appl08.pdf#page=5). Les lignes 1, 28, 61 fondent le [tableau comparatif](cadrage-v2-5.md#trois-notes-trois-constructions). L est la longueur parlante. La petite lettre l désigne la distance de frappe. Le diamètre de 3,70 mm indiqué pour le filage de La0 additionne les diamètres des deux fils de cuivre. Leur répartition reste inconnue. Ne pas l’utiliser comme diamètre extérieur ou diamètre d’un seul fil. L’auteur part des longueurs prescrites, calcule masses linéiques et tensions et rapporte un contrôle expérimental de la masse pour les cordes 27 à 29. Le tableau décrit une proposition optimisée pour la modélisation, sans relevé de l’accord d’un exemplaire livré. Pour La4, la variante proposée, on lit 399,3 mm, acier nu de 0,950 mm, 5,6 g/m et 687 N par corde.
3. [J. Engelbrecht, A. Mägi et A. Stulov, *Grand piano manufacturing in Estonia: the problem of piano scaling*, § 2 et tableau 2](https://homes.ioc.ee/stulov/Engart.pdf#page=3). Étude avec la manufacture de Tallinn sur un autre format. Les auteurs comparent des mesures et des calculs de masse et de diamètre. Ils tiennent compte des parties non filées et des longueurs distinctes des couches. Ne pas compléter les lignes du Minion avec ces dimensions.
4. [Yamaha, conception des cordes](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism004.html). Le constructeur explique la variabilité selon le modèle, le filage en cuivre et les unissons. Une tendance générale ne fixe pas une frontière MIDI. [Steinway, guide de l’acheteur, p. 9](https://www.steinway.com/steinway.com-japan/en/dam/jcr%3Ac94babcc-fa76-4b8c-b1a6-8e8dac935aac/Steinway%20%26%20Sons%20Buyers%20Guide.pdf#page=9) décrit l’absence de feutres dans l’extrême aigu. [Kawai](https://www.kawai-global.com/support/faq/why-do-the-upper-18-notes-of-my-kawai-digital-piano-sustain-without-using-the-damper-pedal/) évoque environ 18 touches dans son explication du comportement numérique et hybride. Ce nombre ne permet pas de fixer la dernière note étouffée de l’Estonia. Do6 ne signifie pas automatiquement « sans étouffoir ».

## Fréquence, accord et rigidité

- **Nomenclature.** Dans le [projet](../../src/types/piano.ts#L79), numéro d’octave = partie entière de MIDI/12 moins 1. Sur 88 touches, rang = MIDI − 20. Do4 est C4, MIDI 60, touche 40. Une autre numérotation francophone peut appeler cette touche Do3. Conserver Do4 et le numéro MIDI dans les légendes.
- **Référence théorique.** Tempérament égal à douze demi-tons, La4 à 440 Hz. Pour la note MIDI m, f = 440 × 2^((m − 69)/12) Hz. Période théorique en ms = 1 000/f. La0, Do3 et La5 donnent 36,36, 7,64 et 1,14 ms. La [V1](../../src/components/LessonInspector.tsx#L112) calcule cette référence.
- **Corde idéale.** f = √(T/μ)/(2L), avec L en m, T en N et μ en kg/m, par corde. À tension et masse linéique fixes, doubler la longueur divise la fréquence par deux. À longueur et tension fixes, quadrupler μ divise la fréquence par deux. Pour un fil nu homogène, μ = ρπd²/4. Un filage hélicoïdal demande la masse du cuivre par longueur axiale, en plus de celle de l’âme. La totalité de la corde n’est pas un cylindre plein en cuivre.
- **Contrôle numérique.** En réinjectant les valeurs publiées arrondies, on obtient 27,50, 130,53 et 880,00 Hz. Les 0,28 Hz d’écart de Do3 sont compatibles avec les arrondis. À 130,81 Hz la formule inverse μ = T/(2Lf)² donne 10,754 g/m environ. Aucun écart d’accord mesuré ici. À 1 350 N et 5 g/m, le modèle idéal demanderait 9,45 m pour 27,5 Hz. Cette expérience de pensée ne garantit pas la résistance d’un fil.
- **Accord observé.** Comparer un pic estimé au repère théorique par 1 200 log₂(f estimée / f théorique) en cents. Plusieurs cordes proches, le choix de fenêtre, l’attaque et les battements modifient l’estimation. Ne pas présenter le pic le plus fort du spectre comme nécessairement le premier partiel.
- **Inharmonicité.** La rigidité peut décaler les partiels vers le haut par rapport aux multiples entiers du premier. Pour une corde raide idéalisée, fₙ/f₁ ≈ n √((1+B n²)/(1+B)). B est sans unité. B = 0 redonne les rapports harmoniques. Ne pas ajuster B sur un seul pic ou attribuer une valeur au Minion à partir de la banque audio. [R. W. Young, *Inharmonicity of Piano Bass Strings*, résumé expérimental](https://pubs.aip.org/asa/jasa/article-pdf/26/1_Supplement/144/11762251/144_1_online.pdf#page=2) compare des formats et discute la rigidité du filage. [Rigaud, David et Daudet, 2013](https://pubmed.ncbi.nlm.nih.gov/23654413/) distinguent accord et inharmonicité en les estimant conjointement. [Giordano, 2015](https://pubmed.ncbi.nlm.nih.gov/26520317/) confronte un modèle perceptif aux spectres d’un piano réel. L’étirement des octaves relève d’un choix d’accord lié aux partiels. Leurs écarts et l’écart d’une note au tempérament égal sont deux grandeurs différentes. Les deux dernières références ont été vérifiées sur leurs résumés.

## Audit du code

V1 sur `main` à `5f70e06` et [V2.4.1 à 2ceb7f1](https://github.com/lgasteceau/inside-the-piano/commit/2ceb7f1f9330762ec70f77c5f709d26db3641011). Aucun écart de contenu sous `src` et `public`. L’étude V2 possède son propre assemblage.

| Élément observé | Conséquence pour V2.5 |
|---|---|
| [Boutons V1](../../src/components/PianoLab.tsx#L128) et [Anatomie](../../src/components/anatomy/anatomy.ts#L95) | Le chapitre 2 offre 33/45/84. Le sélecteur du chapitre 3 expose aussi Mi4 et Do7. Anatomie pointe vers 33/60/96. Conserver les liens par MIDI au lieu du libellé de registre. |
| [Règles V1](../../src/types/piano.ts#L69) et [inspecteur](../../src/components/LessonInspector.tsx#L109) | Une corde avant MIDI 40, deux de 40 à 53, trois ensuite. Filage affiché avant 54. Étouffoir avant 89. Ces seuils sont des conventions du logiciel. |
| [Plan de D](../../studies/grand-d/strings.ts#L66) et [filage](../../studies/grand-d/strings.ts#L489) | D reprend ces effectifs et les feutres, mais le filage s’arrête avant MIDI 47. Do3 y a deux cordes nues. L’inspecteur V1 et le tableau Estonia indiquent un filage. Superposer ces trois descriptions sans préciser leur origine créerait une contradiction. |
| [Mécanique](../../studies/grand-key/motion.ts#L9), [animation](../../studies/grand-key/unison.ts#L5) et [tests](../../studies/grand-key/motion.test.ts#L207) | Le geste suit uniquement MIDI 60 et ses trois brins. L’enveloppe de déplacement est pédagogique. Les contacts et le réglage de ce Do4 ne se transfèrent pas automatiquement aux autres marteaux. |

**Estimation géométrique de contrôle.** Prolonger la convention du Do4 de D entre le guide z = 347 et la première pointe indexée z = bz − 9. Longueur projetée = (356 − bz) × √(1 + pente²) en mm. On obtient environ 948, 849 et 483 mm pour La0, Do3 et La5, contre 1 239,2, 1 007,4 et 208,3 dans le plan publié. Pour Do4, environ 720 mm dans D. Ce calcul compare des coordonnées de dessin. Il ne valide ni les points de terminaison réels ni les dimensions d’un piano construit. Garder la macro séparée de D.

## Les neuf fichiers disponibles

[Manifeste V1](../../public/piano-samples.json) · [Crédits locaux](../../public/audio/salamander/credits.txt) · [Moteur](../../src/lib/audio/audioEngine.ts#L21) · [Filtre de compilation V2.4.1](../../studies/piano-v2/build.mjs#L40)

Alexander Holm, Salamander Grand Piano, CC BY 3.0 selon les crédits conservés. Neuf MP3 stéréo à 44,1 kHz dans le dépôt. Seul C4.mp3 est livré par cette étude V2. Les autres demanderaient un élargissement explicite de la compilation. Aucun fichier audio externe consulté ou ajouté.

| Fichier | MIDI | Durée indicative en s | Pic proche de la fréquence théorique, cents · fenêtre 1 / 2 |
|---|---:|---:|---:|
| C3.mp3 | 48 | 16,04 | −5 / −7 |
| Ds3.mp3 | 51 | 16,12 | −2 / −2 |
| Fs3.mp3 | 54 | 16,17 | −7 / −7 |
| A3.mp3 | 57 | 15,65 | +1 / +1 |
| C4.mp3 | 60 | 16,22 | −3 / −2 |
| Ds4.mp3 | 63 | 15,86 | 0 / 0 |
| Fs4.mp3 | 66 | 14,73 | −3 / −3 |
| A4.mp3 | 69 | 13,37 | 0 / +1 |
| C5.mp3 | 72 | 15,60 | +3 / +3 |

**Méthode.** Métadonnées par afinfo. Décodage local en mémoire, canal gauche, fenêtres de Hann de 0,20 à 0,80 s et de 0,90 à 1,50 s. Maximum de la puissance de projection sinusoïdale autour de la fréquence théorique, de −40 à +40 cents par pas d’un cent. Le pas de recherche ne garantit pas cette précision physique. Les pics dépendent de la fenêtre et du mixage des unissons. Durée de fichier et durée audible diffèrent. Aucune écoute générée, aucun enregistrement exporté. Ces valeurs ne décrivent ni le Minion ni le mixage réverbéré de V2.4.1.

### Transposition envisageable sur le papier

Le Sampler Tone 15.1.22 installé, fichier `Tone/instrument/Sampler.ts`, lignes 172–222, cherche le voisin disponible puis modifie la vitesse de lecture selon 2^(écart en demi-tons / 12). La durée théorique varie en sens inverse. Les chiffres ci-dessous supposent les neuf fichiers de V1 et ne constituent pas des essais sonores.

| Destination | Fichier voisin | Demi-tons | Vitesse |
|---|---|---:|---:|
| La0 | C3 | −27 | × 0,210 |
| La1 | C3 | −15 | × 0,420 |
| La2 | C3 | −3 | × 0,841 |
| Do3, Do4, La4 | Fichier correspondant | 0 | × 1 |
| La5 | C5 | +9 | × 1,682 |
| Do6 | C5 | +12 | × 2 |
| Do7 | C5 | +24 | × 4 |

La vitesse change aussi l’attaque et la décroissance. Un Do3 ralenti de 27 demi-tons durerait théoriquement près de 76 s à lecture complète et ne donnerait aucune preuve du comportement d’une basse doublement filée. Une transposition ne recrée ni les partiels du registre ni le groupe de cordes voulu. **Règle éditoriale proposée** · Réserver les comparaisons de timbre aux fichiers natifs identifiés. Ne jamais déduire d’un fichier Salamander la construction du piano de référence.
