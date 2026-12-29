# V2.10.0 · Quelle prise joue chaque touche ?

[Choix de banque](../../docs/piano-v2/etude-88-notes-v2-10-0.md) · [Droits](V2100-droits.md) · [Protocole proposé](V2100.md)

**Pour lire la carte**, choisir une ligne. Pour Ré4 (62), le Yamaha joue Ré♯4 un demi-ton plus bas. Sur le Steinway de Versilian, Ré4 possède sa propre prise. Sur celui de l’Iowa, les trois nuances de Ré4 sont référencées. Les trois instruments ne sont pas interchangeables pour une comparaison de timbre.

- **Direct** indique que le centre déclaré du fichier correspond à la touche. Le signe indique le nombre de demi-tons appliqués **à la source** pour atteindre la cible. Un tiret dans la colonne de poids renvoie à la ligne de la racine déjà comptée. Do4 = C4 = MIDI 60, La4 = A4 = 69. Le tableau décrit les cartes publiées, sans mesure de fréquence, d’accord ni d’attaque.
- **Yamaha** regroupe la [carte du C5 Salamander](https://github.com/sfzinstruments/SalamanderGrandPiano/blob/3382bf9496bba2486f5ab0de55a264d1dfc38404/Data/region.txt#L4-L35) et celle du [C3 Headroom](https://github.com/sfzinstruments/BengtNilsson.HeadroomPiano/blob/2a7df3f7252227a3484202c1d61bc1bfe352a971/Data/region.txt) qui ont les mêmes 30 centres et bornes. Le [Steinway D de bitKlavier](https://archive.org/metadata/bitKlavierGrand_HarpOmni_44k16b) déclare les mêmes 30 hauteurs d’attaque. La règle du voisin le plus proche lui donnerait la même colonne. Les poids concernent exclusivement la couche **v8 de Salamander** en [MP3 Piano](https://api.github.com/repos/tambien/Piano/git/trees/0cd2c034f820c53e83ab22f5c13bd490b9e4de85?recursive=1) puis en [FLAC sfzinstruments](https://api.github.com/repos/sfzinstruments/SalamanderGrandPiano/git/trees/3382bf9496bba2486f5ab0de55a264d1dfc38404?recursive=1), en octets, sans additionner ces deux éditions. La racine d’un fichier n’établit pas l’identité de deux transferts.
- **VCSL** suit les deux jeux d’attaques du [Steinway B de Versilian](https://github.com/sgossner/VCSL/blob/b6e6ac82d22248edee98a0bde185eb9ef6d439ad/Chordophones/Zithers/Grand%20Piano%2C%20Steinway%20B.sfz), trois nuances chacun. Les trois couches de fin couvrent 21–87 avec les mêmes centres dans cet intervalle. **Iowa** compte les liens AIFF dans le [catalogue du Steinway B](https://theremin.music.uiowa.edu/MISpiano.html). Les fichiers n’ont pas été ouverts. Pour Fa♯7, le libellé Sol♭7 en mf pointe sur une [page d’erreur](https://theremin.music.uiowa.edu/oops.html).
- **Deux autres couvertures uniformes** évitent deux colonnes identiques. [Meta Piano](https://github.com/facebookincubator/Meta-open-sound/blob/a35af6ccc89efbb119778d41d12db03ecafb3889/systems/instruments/meta-piano/meta-piano.sfz) affecte chaque touche à quatre fichiers à sa hauteur sur un droit. [BiVib](https://www.mdpi.com/2076-3417/9/5/914) documente chaque touche à dix commandes de vélocité par configuration sur deux instruments. Le statut des prises et les droits diffèrent.

| MIDI | Touche | Yamaha | v8 MP3 / FLAC (o) | VCSL | Iowa |
| ---: | --- | --- | ---: | --- | --- |
| 21 | La0 · A0 | direct | 317 747 / 2 685 849 | La♯0 −1 | ff |
| 22 | La♯0 · A#0 | La0 +1 | — | direct | pp · ff |
| 23 | Si0 · B0 | Do1 −1 | — | La♯0 +1 | pp · mf · ff |
| 24 | Do1 · C1 | direct | 288 101 / 2 514 395 | direct | pp · mf · ff |
| 25 | Do♯1 · C#1 | Do1 +1 | — | Do1 +1 | pp · mf · ff |
| 26 | Ré1 · D1 | Ré♯1 −1 | — | direct | pp · mf · ff |
| 27 | Ré♯1 · D#1 | direct | 345 891 / 2 889 777 | Ré1 +1 | pp · mf · ff |
| 28 | Mi1 · E1 | Ré♯1 +1 | — | direct | pp · mf · ff |
| 29 | Fa1 · F1 | Fa♯1 −1 | — | Mi1 +1 | pp · mf · ff |
| 30 | Fa♯1 · F#1 | direct | 304 678 / 2 694 821 | direct | pp · mf · ff |
| 31 | Sol1 · G1 | Fa♯1 +1 | — | Fa♯1 +1 | pp · mf · ff |
| 32 | Sol♯1 · G#1 | La1 −1 | — | direct | pp · mf · ff |
| 33 | La1 · A1 | direct | 307 723 / 2 707 617 | Sol♯1 +1 | pp · mf · ff |
| 34 | La♯1 · A#1 | La1 +1 | — | direct | pp · mf · ff |
| 35 | Si1 · B1 | Do2 −1 | — | La♯1 +1 | pp · mf · ff |
| 36 | Do2 · C2 | direct | 314 035 / 2 561 685 | direct | pp · mf · ff |
| 37 | Do♯2 · C#2 | Do2 +1 | — | Do2 +1 | pp · mf · ff |
| 38 | Ré2 · D2 | Ré♯2 −1 | — | direct | pp · mf · ff |
| 39 | Ré♯2 · D#2 | direct | 317 075 / 2 577 675 | Ré2 +1 | pp · mf · ff |
| 40 | Mi2 · E2 | Ré♯2 +1 | — | direct | pp · mf · ff |
| 41 | Fa2 · F2 | Fa♯2 −1 | — | Mi2 +1 | pp · mf · ff |
| 42 | Fa♯2 · F#2 | direct | 292 012 / 2 331 259 | direct | pp · mf · ff |
| 43 | Sol2 · G2 | Fa♯2 +1 | — | Fa♯2 +1 | pp · mf · ff |
| 44 | Sol♯2 · G#2 | La2 −1 | — | direct | pp · mf · ff |
| 45 | La2 · A2 | direct | 239 448 / 1 901 758 | Sol♯2 +1 | pp · mf · ff |
| 46 | La♯2 · A#2 | La2 +1 | — | direct | pp · mf · ff |
| 47 | Si2 · B2 | Do3 −1 | — | La♯2 +1 | pp · mf · ff |
| 48 | Do3 · C3 | direct | 212 578 / 1 741 485 | direct | pp · mf · ff |
| 49 | Do♯3 · C#3 | Do3 +1 | — | Do3 +1 | pp · mf · ff |
| 50 | Ré3 · D3 | Ré♯3 −1 | — | direct | pp · mf · ff |
| 51 | Ré♯3 · D#3 | direct | 225 299 / 1 770 977 | Ré3 +1 | pp · mf · ff |
| 52 | Mi3 · E3 | Ré♯3 +1 | — | direct | pp · mf · ff |
| 53 | Fa3 · F3 | Fa♯3 −1 | — | Mi3 +1 | pp · mf · ff |
| 54 | Fa♯3 · F#3 | direct | 227 534 / 1 805 025 | direct | pp · mf · ff |
| 55 | Sol3 · G3 | Fa♯3 +1 | — | Fa♯3 +1 | pp · mf · ff |
| 56 | Sol♯3 · G#3 | La3 −1 | — | direct | pp · mf · ff |
| 57 | La3 · A3 | direct | 231 394 / 1 787 465 | Sol♯3 +1 | pp · mf · ff |
| 58 | La♯3 · A#3 | La3 +1 | — | direct | pp · mf · ff |
| 59 | Si3 · B3 | Do4 −1 | — | La♯3 +1 | pp · mf · ff |
| 60 | Do4 · C4 | direct | 219 187 / 1 774 472 | direct | pp · mf · ff |
| 61 | Do♯4 · C#4 | Do4 +1 | — | Do4 +1 | pp · mf · ff |
| 62 | Ré4 · D4 | Ré♯4 −1 | — | direct | pp · mf · ff |
| 63 | Ré♯4 · D#4 | direct | 197 277 / 1 652 067 | Ré4 +1 | pp · mf · ff |
| 64 | Mi4 · E4 | Ré♯4 +1 | — | direct | pp · mf · ff |
| 65 | Fa4 · F4 | Fa♯4 −1 | — | Mi4 +1 | pp · mf · ff |
| 66 | Fa♯4 · F#4 | direct | 176 999 / 1 495 175 | direct | pp · mf · ff |
| 67 | Sol4 · G4 | Fa♯4 +1 | — | Fa♯4 +1 | pp · mf · ff |
| 68 | Sol♯4 · G#4 | La4 −1 | — | direct | pp · mf · ff |
| 69 | La4 · A4 | direct | 173 442 / 1 382 828 | Sol♯4 +1 | pp · mf · ff |
| 70 | La♯4 · A#4 | La4 +1 | — | direct | pp · mf · ff |
| 71 | Si4 · B4 | Do5 −1 | — | La♯4 +1 | pp · mf · ff |
| 72 | Do5 · C5 | direct | 172 477 / 1 516 971 | direct | pp · mf · ff |
| 73 | Do♯5 · C#5 | Do5 +1 | — | Do5 +1 | pp · mf · ff |
| 74 | Ré5 · D5 | Ré♯5 −1 | — | direct | pp · mf · ff |
| 75 | Ré♯5 · D#5 | direct | 142 556 / 1 276 573 | Ré5 +1 | pp · mf · ff |
| 76 | Mi5 · E5 | Ré♯5 +1 | — | direct | pp · mf · ff |
| 77 | Fa5 · F5 | Fa♯5 −1 | — | Mi5 +1 | pp · mf · ff |
| 78 | Fa♯5 · F#5 | direct | 130 413 / 1 164 441 | direct | pp · mf · ff |
| 79 | Sol5 · G5 | Fa♯5 +1 | — | Fa♯5 +1 | pp · mf · ff |
| 80 | Sol♯5 · G#5 | La5 −1 | — | direct | pp · mf · ff |
| 81 | La5 · A5 | direct | 135 673 / 1 109 347 | Sol♯5 +1 | pp · mf · ff |
| 82 | La♯5 · A#5 | La5 +1 | — | direct | pp · mf · ff |
| 83 | Si5 · B5 | Do6 −1 | — | La♯5 +1 | pp · mf · ff |
| 84 | Do6 · C6 | direct | 95 919 / 695 617 | direct | pp · mf · ff |
| 85 | Do♯6 · C#6 | Do6 +1 | — | Do6 +1 | pp · mf · ff |
| 86 | Ré6 · D6 | Ré♯6 −1 | — | direct | pp · mf · ff |
| 87 | Ré♯6 · D#6 | direct | 104 470 / 778 561 | Ré6 +1 | pp · mf · ff |
| 88 | Mi6 · E6 | Ré♯6 +1 | — | direct | pp · mf · ff |
| 89 | Fa6 · F6 | Fa♯6 −1 | — | Mi6 +1 | pp · mf · ff |
| 90 | Fa♯6 · F#6 | direct | 83 193 / 655 340 | direct | pp · mf · ff |
| 91 | Sol6 · G6 | Fa♯6 +1 | — | Fa♯6 +1 | pp · mf · ff |
| 92 | Sol♯6 · G#6 | La6 −1 | — | direct | pp · mf · ff |
| 93 | La6 · A6 | direct | 73 955 / 681 474 | Sol♯6 +1 | pp · mf · ff |
| 94 | La♯6 · A#6 | La6 +1 | — | direct | pp · mf · ff |
| 95 | Si6 · B6 | Do7 −1 | — | La♯6 +1 | pp · mf · ff |
| 96 | Do7 · C7 | direct | 48 513 / 412 115 | direct | pp · mf · ff |
| 97 | Do♯7 · C#7 | Do7 +1 | — | Do7 +1 | pp · mf · ff |
| 98 | Ré7 · D7 | Ré♯7 −1 | — | direct | pp · mf · ff |
| 99 | Ré♯7 · D#7 | direct | 57 956 / 485 801 | Ré7 +1 | pp · mf · ff |
| 100 | Mi7 · E7 | Ré♯7 +1 | — | direct | pp · mf · ff |
| 101 | Fa7 · F7 | Fa♯7 −1 | — | Mi7 +1 | pp · mf · ff |
| 102 | Fa♯7 · F#7 | direct | 84 955 / 582 250 | direct | pp · ff |
| 103 | Sol7 · G7 | Fa♯7 +1 | — | Fa♯7 +1 | pp · mf · ff |
| 104 | Sol♯7 · G#7 | La7 −1 | — | direct | pp · mf · ff |
| 105 | La7 · A7 | direct | 44 296 / 392 082 | Sol♯7 +1 | pp · mf · ff |
| 106 | La♯7 · A#7 | La7 +1 | — | Sol♯7 +2 | pp · mf · ff |
| 107 | Si7 · B7 | Do8 −1 | — | Sol♯7 +3 | pp · mf · ff |
| 108 | Do8 · C8 | direct | 56 836 / 428 472 | Sol♯7 +4 | pp · mf · ff |

## Contrôles de couverture

| Plan | Directes | Transpositions vers le grave | Vers l’aigu | Touches exclues si on limite à ±1 |
| --- | ---: | ---: | ---: | --- |
| Yamaha | 30 | 29 de −1 | 29 de +1 | Aucune |
| VCSL, pour chacun des deux états de pédale | 42 | La0, de −1 | 42 de +1, puis +2, +3 et +4 | La♯7, Si7, Do8 |
| Iowa, sans substitution | 88 ff, 87 pp, 85 mf | Aucune proposée | Aucune proposée | Absentes en pp pour La0 et en mf pour La0, La♯0 et Fa♯7 |

**Recomptage.** Pour chacune des 88 cibles, lire les bornes inclusives `lokey` et `hikey` et soustraire le `pitch_keycenter` de la cible. Pour Headroom, lire `$KEY`. Contrôler une seule région par état et nuance. Recouper le nom des prises avec les chemins et les tailles des arbres Git. Pour l’Iowa, ne compter que les attributs `href` d’AIFF, en ramenant les bémols à leur numéro MIDI. Pour Meta, contrôler les quatre régions `key` et les quatre noms par touche. Il y a 30 fichiers distincts par édition v8, **5 621 632** et **46 453 374** octets. La [carte VCSL](https://github.com/sgossner/VCSL/blob/b6e6ac82d22248edee98a0bde185eb9ef6d439ad/Chordophones/Zithers/Grand%20Piano%2C%20Steinway%20B.sfz) utilise 252 attaques et 99 fins. Aucune valeur de cette table n’autorise à déduire la présence physique d’un étouffoir, d’une sourdine ou d’une prise avec pédale sur un autre piano.

**Limites de la visite actuelle.** La [V2.9.6](V296.md) dispose de Do3 et Do4 dans des usages différents. Aucun des fichiers v8 ci-dessus n’a été ajouté. Ni le statut « direct » ni la convention d’octave ne transforment le plan de cordes Estonia-Minion en relevé du modèle D.
