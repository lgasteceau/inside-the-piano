# V2.14.2 · Préparer la consolidation vers develop

Relevé local du 29 décembre 2026. **Aucune branche cible n’a bougé.** Le test distingue les versions sauvegardées jusqu’à V2.14.1 et le contenu local proposé pour V2.14.2. Les références `origin/*` sont celles déjà disponibles sur le poste, sans actualisation réseau.

## Décision proposée

Après revue de V2.14.2, conserver ensemble le clavier, les études, la provenance des échantillons et les preuves de validation. Les 15 commits sauvegardés peuvent rejoindre `develop` par avance directe dans le graphe observé. Les derniers jalons V2.8.3 et V2.8.4 utilisent un commit de fusion dédié. Je recommande de conserver ce repère lors d’une intégration ultérieure autorisée. Une intégration limitée à V2.14.1 garderait le sélecteur A/B/C et l’ancienne barre de jeu.

Le contenu de travail de V2.14.2 n’est pas encore un commit. Avant toute intégration réelle, il reste à décider de sa validation, à vérifier les nouvelles pointes distantes, à actualiser la simulation si les références changent et à confirmer le déclenchement de la CI.

## Références et écarts

| Référence locale | Pointe | Conclusion |
|---|---|---|
| `develop` et `origin/develop` | `4fb0055` | V2.8.4, base commune exacte de la cible et de la source |
| `codex/piano-v2-14-1` et sa référence distante locale | `07ebc674` | 15 commits propres, aucun commit propre à develop |
| `codex/piano-v2-14-2` | `07ebc674` | Changements V2.14.2 présents uniquement dans le dossier de travail |
| `main` et `origin/main` | `b47a62f` | Hors cible. Un commit propre à main, 50 propres à la source. La modification d’AGENTS.md a la même empreinte de patch que `c387cc2` |

| Périmètre sauvegardé | Commits, du plus ancien au plus récent |
|---|---|
| Audits acoustiques, règles de contrôle, échantillon de Do3 | `f9cdb33` · `c387cc2` · `653f517` |
| Pédales, rayonnement, cinq parcours | `1812950` · `abacd53` · `96af823` · `440208d` · `81b1ec0` |
| Cadrage, coupes et vues jouables | `14fc326` · `7e8a3e8` · `9cc0d6d` |
| Convergence, 88 hauteurs et intégration de Jouer | `eb1eee4` · `3ce5d16` · `b27a2b2` · `07ebc674` |

## Résultats de la simulation

La première simulation utilise `git merge-tree --write-tree` sur les deux commits. L’arbre obtenu est exactement celui de `07ebc674`, soit `d5e8bb9fff5e4a1a6b4e947cf66b79b5f5c5f5fb`. Les 239 fichiers concernés représentent 193 ajouts et 46 modifications, 26 696 lignes ajoutées et 678 retirées. Les 51 fichiers binaires sont des captures JPEG et PNG.

La seconde simulation part de cet arbre, y applique les seuls fichiers V2.14.2 de la visite et du dossier documentaire de cette itération, puis compare les trois arbres avec `git read-tree -i -m` sur la base commune, la cible et la projection. Le résultat ne comporte aucune entrée non résolue. Son arbre est identique à la projection. Cela vérifie le contenu local tel qu’il est proposé, sans créer d’objet commit.

| Écart | Ajouts de fichiers | Modifications | Suppressions | Total | Conflits |
|---|---:|---:|---:|---:|---:|
| develop → V2.14.1 | 193 | 46 | 0 | 239 | 0 |
| V2.14.1 → dossier V2.14.2, périmètre retenu | 8 | 21 | 0 | 29 | — |
| develop → projection V2.14.2 | 201 | 46 | 0 | **247** | **0** |

Les 21 modifications locales concernent des chemins déjà présents dans le premier écart. Les huit ajouts sont les deux notes de revue et de consolidation, le contrôle du registre, son test de comparaison et quatre captures. La projection complète se répartit ainsi.

| Dossier ou famille | Fichiers |
|---|---:|
| Visite et preuves dans `studies/piano-v2/` | 108 |
| Études du jeu dans `jouer/`, `jouer-d/` et `jouer-studio/` | 82 |
| Audits et échantillonnage dans `acoustique/`, `convergence/` et `clavier88/` | 39 |
| Modèles, clavier, registres et répétition dans `grand-d/`, `grand-key/`, `registers/` et `reprise/` | 8 |
| Documentation du projet, README et AGENTS | 10 |

Les deux opérations utilisent un répertoire d’objets et un index temporaires distincts. Les objets du dépôt sont accessibles en lecture par `GIT_ALTERNATE_OBJECT_DIRECTORIES`. Les pointes et l’empreinte de l’index réel ont été contrôlées avant et après. Les inventaires par fichier restent localement dans `build/revue2142` avec `validated.tsv`, `local.tsv`, `combined.tsv` et les mesures de `simulation.json`.

## Exclusions et CI

- Aucun fichier de `src/`, `public/`, `.github/`, aucun manifeste ou verrou de dépendances modifié. Les chemins des données de construction et les prises privées restent hors Git. Les sources et manifestes de provenance des études restent inclus.
- La liste de 29 chemins est explicite. Sont exclus le document de recherche anatomique non suivi, les dossiers du fil parallèle, dont `docs/piano-v2/v2150/` et `studies/piano-v2/v2152/`, les travaux non sauvegardés du chantier acoustique et les autres dossiers de travail. Aucune opération Timeline.
- Le [workflow existant](../../.github/workflows/ci.yml) lance les vérifications sur demande d’intégration et sur les envois de branches hors `codex/piano-**`. La vérification V2 supplémentaire s’applique aux demandes d’intégration, aux tags et à la branche par défaut. Un envoi vers develop déclencherait des contrôles distants. Aucune demande d’intégration, publication, création de tag ni écriture distante n’a été faite.

[Revue de la version](../../studies/piano-v2/V2142.md) · [Feuille de route](feuille-de-route-v2-7.md)
