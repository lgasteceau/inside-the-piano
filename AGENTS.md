# Inside the Piano

Inside the Piano est un laboratoire éducatif interactif en 3D. Il permet de suivre le geste du doigt jusqu’au son et de comparer directement le piano à queue et le piano droit. Conserver la même note et la même phase de l’expérience lors d’un changement d’instrument. Respecter l’orientation réelle des cordes et des marteaux pour rendre les différences de mécanique visibles.

## Stack

- `Next.js`, `TypeScript` et `Tailwind CSS` pour l’application et ses commandes.
- `three`, `@react-three/fiber` et `@react-three/drei` pour les scènes côté client, leur caméra et leurs interactions.
- `tone` pour le Salamander Grand Piano et `zustand` pour l’état partagé de l’expérience.
- `vitest` pour vérifier la logique mécanique et les transitions d’état.

Scène 3D, caméra, matériaux ou mise en page des leçons → lire le [système de design 3D](docs/3d-design-system.md). Pour une intégration audio ou MIDI, consulter la section réutilisation de ce document avant de reprendre le code de Behind the Keys.

## Programme pédagogique

### Chapitre 1 — L’impulsion (Touche, Chevalet & Marteau)

Suivre la transmission de la touche pivotante au chevalet de mécanique, puis au bâton d’échappement et au marteau. Montrer le dégagement avant l’impact et le rebond après la frappe. Comparer un piano à queue dont le marteau monte vers les cordes horizontales et revient principalement sous son propre poids à un piano droit dont le marteau frappe des cordes verticales et dont le retour est assisté par un ressort et une lanière. [Mécanique du piano, Yamaha](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism003.html) · [Comparaison du piano à queue et du piano droit, Yamaha](https://www.yamaha.com/en/musical_instrument_guide/piano/selection/) · [Schéma du mécanisme du piano droit](https://www.mbsgb.org.uk/TMB/V12_B2.pdf#page=26)

### Chapitre 2 — La vibration (Cordes, Chevalet de table & Table d’harmonie)

Comparer une note de l’extrême grave sur une grosse corde à âme d’acier filée de cuivre, une note intermédiaire à deux cordes et une note aiguë sur trois cordes fines en acier. Le filage augmente la masse linéique et permet d’atteindre une fréquence basse malgré la longueur disponible. Les trois cordes aiguës forment un chœur à l’unisson qui enrichit la réponse sonore. Suivre la vibration jusqu’au chevalet de table, qui la transmet à la table d’harmonie. [Disposition des cordes, Yamaha](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism004.html) · [Production du son et table d’harmonie, Yamaha](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism002.html)

### Chapitre 3 — Le silence & la résonance (Étouffoirs & Pédale Forte)

Comparer le relâchement d’une touche avec et sans pédale forte. La pédale de droite lève tous les étouffoirs présents, ce qui prolonge la vibration des cordes frappées et permet à d’autres cordes de résonner par sympathie à des fréquences communes. Montrer l’aigu extrême, où certaines cordes sont déjà libres car elles sont dépourvues d’étouffoir. [Fonctionnement des étouffoirs et de la pédale forte, Yamaha](https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/)

### Chapitre 4 — Nuances & Répétition (Pédale Douce & Double Échappement)

Sur le piano à queue, montrer le déplacement latéral du clavier et de la mécanique par la pédale douce, dite *una corda*. Le point de frappe change sur le feutre du marteau et, dans les chœurs concernés, moins de cordes sont frappées. Sur le piano droit conventionnel, la pédale douce rapproche les marteaux des cordes. Pour la répétition, faire relâcher partiellement la touche du piano à queue et montrer comment le levier de répétition soutient le marteau pendant le réarmement du bâton d’échappement. Rejouer au même relâchement sur le droit pour observer la différence. [Pédales et double échappement, Yamaha](https://hub.yamaha.com/pianos/p-acoustic/whats-the-difference-between-a-grand-piano-and-an-upright-piano/) · [Levier de répétition, Steinway](https://www.steinway.com/piano-action)

## Conventions de développement

Chaque message de commit commence obligatoirement par un **Gitmoji en caractère Unicode**, suivi du format `<emoji> type(scope): description`. Le scope est facultatif selon la convention de Behind the Keys. Exemples valides `✨ feat(mecanique): simuler le retour du marteau` et `📝 docs: préciser le rôle des étouffoirs`.
