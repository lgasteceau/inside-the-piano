# Inside the Piano V2.12 · Reprise locale

Le 27 décembre 2026, reprise dans le dossier principal sur codex/piano-v2-11-c. L’objectif de cette itération est la synchronisation de quatre prises au clavier 3D. La lecture autonome prévue sous ce numéro dans la feuille de route acoustique est reportée. Les deux feuilles de route restent intactes.

| Témoin             | Base Git                                 | Travail local conservé                                                                                                                              |
| ------------------ | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Clavier V2.11-C    | 9cc0d6d7562a9e1e78a417df8a9b9cef7a6445c5 | studies/jouer-studio et build/jouer-studio                                                                                                          |
| Acoustique V2.10.1 | febdac70d000a1b91b34ad327faac239be1d0e67 | codex/piano-v2-10-1, studies/acoustique, V2101.md, README de l’étude, docs/piano-v2 et build/acoustique-v2101 avec notice, résultats et huit prises |

Ancêtre commun 81b1ec08f6c200635967308e64d50e8e64168111. Le fil acoustique 01a2a80a-b64c-7b13-b94b-c1ef889f5ec6 et son worktree 5c26 restent disponibles. Les bases Git conservent les dépendances suivies. Aucune fusion. Les chemins identiques sont séparés dans la copie privée locale sous build/convergence/sources/{2101,211c}, hors Git. Ne pas publier ni nettoyer ce dossier. Les originaux restent la référence.

Avant raccord, 181 fichiers copiés en création exclusive et relus octet par octet. SHA-256 de sha256.json vérifié lors de la reprise, 06d9ffd3d88eea7c0b5a0c868cfeb7ff7542bceb5c809d5f90d47e877c6dcfaa. Relancer uniquement `python3 studies/convergence/conserver.py` pour comparer les deux témoins à la copie. Les huit empreintes concordent avec prises.json.

## Décisions

- Garder le clavier, les vues et la mécanique du studio. Le piano 3D illustre le geste. Les prises proviennent du Yamaha C5 Salamander V3 v8. Aucun changement de hauteur, aucune substitution MP3 ou transposition. Les 84 autres notes restent visuelles.
- FLAC témoin, AAC candidat. Les 980 156 octets AAC réduisent le transfert, les deux lots occupent chacun 24,80 Mio décodés dans le banc précédent. Un seul format actif, gain commun, activation volontaire. Comparaison humaine encore ouverte.
- Le banc V2.10.1 obtenait 7,8 et 7,6 ms au p95 entre repère et sortie estimée, puis 32,3 et 33,2 ms en espaçant les images. Mesurer maintenant la pose du marteau avec rendu 3D et le signal rendu. Distinguer estimation logicielle, affichage et sortie physique.
- La forte garde les prises libres jusqu’à amortissement ou fin naturelle. Pas de nouvelle couche, de résonance synthétique, de MIDI, de morceau ni d’intégration à la visite. Timeline reste suspendue.
