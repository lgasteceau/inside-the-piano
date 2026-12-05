# Inside the Piano

Un laboratoire interactif en 3D pour suivre le geste du doigt jusqu’au son. Compare le piano à queue et le piano droit en gardant la même note et la même phase du mouvement quand tu changes d’instrument.

[Ouvrir la démo en ligne](https://inside-the-piano.vercel.app/)

## Explorer la mécanique

1. **L’impulsion** — Suis le mouvement de la touche jusqu’au chevalet de mécanique, au bâton d’échappement et au marteau. Observe le dégagement avant l’impact et le rebond après la frappe. Le marteau du piano à queue monte vers des cordes horizontales. Celui du piano droit frappe des cordes verticales et son retour est assisté par un ressort et une lanière.
2. **La vibration** — Compare une corde grave filée de cuivre, deux cordes dans le registre intermédiaire et trois cordes aiguës en acier accordées à l’unisson. Suis la transmission de la vibration des cordes à la table d’harmonie par le chevalet de table.
3. **Le silence et la résonance** — Relâche la touche avec et sans pédale forte. Observe la levée des étouffoirs, la résonance sympathique et les cordes de l’extrême aigu qui vibrent librement en l’absence d’étouffoir.
4. **Nuances et répétition** — Compare le déplacement latéral de la mécanique du piano à queue et le rapprochement des marteaux sur le piano droit sous l’effet de la pédale douce. Relâche partiellement la touche pour observer le rôle du levier de répétition et comparer le réarmement des deux mécaniques.

Joue depuis les commandes à l’écran, au clavier de l’ordinateur ou avec un clavier MIDI dans un navigateur compatible Web MIDI. Utilise le mode pas à pas pour examiner chaque phase. Un schéma interactif prend le relais quand WebGL est indisponible.

## Lancer le projet

Installe Node.js 22.12 ou une version LTS plus récente, puis exécute ces commandes à la racine du dépôt.

```sh
npm ci
npm run dev
```

Le laboratoire est accessible sur [localhost:3000](http://localhost:3000).

```sh
npm run typecheck  # Générer les types Next.js et vérifier TypeScript
npm test           # Exécuter les tests Vitest
npm run build      # Compiler l’application pour la production
npm run start      # Servir le build de production en local
```

Pour lancer les tests de bout en bout, installe Chromium pour Playwright et utilise le build de production.

```sh
npx playwright install chromium
npm run build
npx playwright test
```

## Installer sur un téléphone

Ouvre la démo dans Safari sur iOS et choisis **Partager → Sur l’écran d’accueil**. Sur Android, ouvre le menu de Chrome et choisis **Installer l’application** ou **Ajouter à l’écran d’accueil**. Laisse la page ouverte pendant le premier chargement pour que les ressources et les sons soient disponibles hors ligne.

## Stack et contribution

- **Next.js, React, TypeScript et Tailwind CSS** pour les routes et l’interface.
- **Three.js, React Three Fiber et Drei** pour les modèles, les scènes et la caméra.
- **Zustand et Tone.js** pour l’état partagé et la lecture des échantillons, avec **Web MIDI** pour les claviers compatibles.
- **Vitest et Playwright** pour les tests unitaires et de bout en bout.

Les leçons et traductions se trouvent dans `src/data/`, la cinématique dans `src/lib/mechanics/` et l’audio et le MIDI dans `src/lib/audio/`. Les règles de rendu et d’interaction figurent dans le [système de design 3D](docs/3d-design-system.md). Le programme pédagogique et la convention de commit Gitmoji figurent dans [AGENTS.md](AGENTS.md).

## Licence et crédits audio

Le code est sous [licence MIT](LICENSE), © 2026 Loïc Gasteceau.

Le **Salamander Grand Piano** a été enregistré par **Alexander Holm** et est sous licence [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/). Le projet inclut neuf MP3 distribués par Tone.js, copiés sans modification. [Source des échantillons](https://github.com/Tonejs/audio/tree/master/salamander) · [Crédits des fichiers inclus](public/audio/salamander/credits.txt)
