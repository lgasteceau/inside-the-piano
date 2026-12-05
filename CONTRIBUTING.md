# Contribuer à Inside the Piano

## Préparer l’environnement

Utilise Node.js 22.12 ou une version LTS plus récente. Depuis la racine du dépôt, lance `npm ci`, puis `npm run dev`.

Lis l’[architecture](docs/architecture.md) pour repérer les points d’entrée et le [système de design 3D](docs/3d-design-system.md) avant de modifier la scène, la caméra ou une leçon. Le programme pédagogique et les conventions de commit figurent dans [AGENTS.md](AGENTS.md).

## Vérifier une modification

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

Biome vérifie le code avec `npm run lint`. Pour formater les fichiers d’un changement, exécute `npm run format -- chemin/du/fichier.ts`. Pour contrôler leur format, utilise `npm run format:check -- chemin/du/fichier.ts`. La CI bloque sur les erreurs de lint et affiche les avertissements pour examen.

Pour vérifier un parcours dans le navigateur, installe Chromium avec `npx playwright install chromium`, puis exécute `npm run test:e2e` après le build. Playwright démarre le serveur de production et utilise des profils ordinateur et mobile.

Pour une modification pédagogique, vérifie le chapitre concerné dans les deux langues et sur les deux instruments. Le changement d’instrument doit conserver la note et la phase. Pour une modification de la scène, vérifie aussi le schéma de secours sans WebGL.

## Proposer une modification

Pour signaler un problème, indique le chapitre, l’instrument, la note, la phase et la pédale si ces éléments aident à le reproduire. Une capture peut préciser ce que tu observes.

Pour ouvrir une pull request, résume le changement, indique comment tu l’as vérifié et ajoute des captures pour les changements visuels. Commence chaque message de commit par un Gitmoji Unicode, suivi du type, du scope facultatif et de la description. Par exemple, `📝 docs(repo): préciser les étapes de validation`.
