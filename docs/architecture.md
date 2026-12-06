# Inside the Piano architecture

## Routing and interface

The [lab route group](../src/app/(lab)) serves `/`, `/fr`, and `/en`. The [proxy](../src/proxy.ts) passes the route locale to the layout. The server renders the home page in English. On the client, [LocalePreference](../src/components/LocalePreference.tsx) resolves the language in order from the explicit URL to the saved preference to the first supported language in the browser’s list. It falls back to English. Interface labels and lesson copy live in [i18n.ts](../src/data/i18n.ts) and [lesson-copy.ts](../src/data/lesson-copy.ts).

[PianoLab](../src/components/PianoLab.tsx) assembles the navigation, board, inspector, and playback controls. [PianoBoard](../src/components/PianoBoard.tsx) displays both instruments on wide screens and the selected one in portrait. [PianoCanvas](../src/components/PianoCanvas.tsx) coordinates the scene and camera, with [PianoDiagram](../src/components/PianoDiagram.tsx) as the fallback when WebGL is unavailable. See the [3D design system](3d-design-system.md) for rendering decisions.

The [anatomy workspace](../src/components/anatomy/AnatomyLab.tsx) displays the two complete instruments using the [same dimensions and part roles](../src/components/anatomy/anatomy.ts) in WebGL and in its diagram. It loads the [3D canvas](../src/components/anatomy/AnatomyCanvas.tsx) on demand. A shared orthographic camera rig applies controls to both scenes. See the [anatomy specification](full-piano-anatomy.md) for the comparison and selection rules.

## State and motion

The [Zustand store](../src/store/usePianoStore.ts) holds the chapter, MIDI note, phase, pedals, selected part, and view settings. The browser persists the language choice and user preferences. Changing chapters sets the note for the new lesson. Switching instruments preserves the note, phase, and pedals, and maps the selected part to its counterpart if one exists.

[useActionPlayback](../src/lib/mechanics/useActionPlayback.ts) coordinates note playback, step-by-step mode, phase scrubbing, and audio events. The [kinematics functions](../src/lib/mechanics/kinematics.ts) calculate the mechanical state from the phase, instrument, pedals, and chapter. The 3D model and diagram share these functions. See [AGENTS.md](../AGENTS.md) for the teaching goals of each chapter.

[useAnatomy](../src/components/anatomy/useAnatomy.ts) keeps presentation, system visibility, selection, isolation, and the reference note for the session. Instrument choice and settings are shared with Mechanics. A direct jump to Mechanics sets the opening chapter and its note at rest.

## Audio and MIDI

The [audio engine](../src/lib/audio/audioEngine.ts) initializes Tone.js on demand and plays the files listed in the [sample manifest](../public/piano-samples.json). The [Web MIDI hook](../src/lib/audio/useMidi.ts) passes note-on, note-off, and sustain pedal events to the lab controls. The [decoder](../src/lib/audio/midiMessage.ts) normalizes MIDI messages.

## Production and offline use

[ServiceWorker](../src/components/ServiceWorker.tsx) registers the [service worker](../public/sw.js) in production. The [precache route](../src/app/pwa-precache.js/route.ts) generates a versioned list of pages, static assets, and audio samples at build time for offline startup.

[Vitest](../vitest.config.mts) covers kinematics, store transitions, and MIDI decoding, among other behavior. [Playwright](../playwright.config.ts) serves the existing production build and tests desktop and mobile flows, including language switching, touch gestures, and offline startup.
