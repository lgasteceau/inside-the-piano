# Contributing to Inside the Piano

## Set up your environment

Use Node.js 22.12 or a newer LTS release. From the repository root, run `npm ci`, then `npm run dev`.

Read the [architecture guide](docs/architecture.md) to find the entry points and the [3D design system](docs/3d-design-system.md) before changing a scene, camera, or lesson. See [AGENTS.md](AGENTS.md) for the curriculum and commit conventions.

## Verify a change

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

Run `npm run lint` to check the code with Biome. To format a changed file, use `npm run format -- path/to/file.ts`. Check its formatting with `npm run format:check -- path/to/file.ts`. CI fails on lint errors and displays warnings for review.

To test a flow in the browser, install Chromium with `npx playwright install chromium`, then run `npm run test:e2e` after building. Playwright starts the production server and uses desktop and mobile profiles.

For changes to a lesson, verify the affected chapter in both languages and on both instruments. Switching instruments must preserve the note and phase. For scene changes, also verify the fallback diagram without WebGL.

## Propose a change

When reporting a problem, include the chapter, instrument, note, phase, and pedal when they help reproduce it. A screenshot can clarify what you see.

When opening a pull request, summarize the change, list your checks, and add screenshots for visual changes. Start each commit message with a Unicode Gitmoji, followed by the type, optional scope, and description. For example, `📝 docs(repo): clarify the verification steps`.
