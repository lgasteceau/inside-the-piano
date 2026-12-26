# Inside the Piano

Inside the Piano is an interactive 3D learning lab. It follows the motion of a finger all the way to sound and lets users compare grand and upright pianos directly. Preserve the note and phase when switching instruments. Match the real orientation of strings and hammers so the differences in the actions stay visible.

## Risk-based testing

Use `sourceae-lab/QUALITE.md#quatre-niveaux-de-tests` when available. N1 exploration 15–30 s (minimal proof), N2 iteration 30–90 s (affected paths), N3 integration 2–4 min (broader regression), N4 release (full applicable coverage, no cap). Local budgets are indicative. Preserve mandatory checks and CI.

Show an early preview. Reuse valid evidence under unchanged conditions. Retest failures and dependent paths after fixes. Target affected mechanisms and Vitest files. Expand coverage for shared controls. Report level, results, deferred checks and test time separately from total time.

## Optional shared guidance

Start with the [local README](README.md) and any instructions for the affected directory. Local commands and conventions take precedence. If you already have access to `sourceae-lab`, consult `README.md#référentiel-interne` on its `main` branch in read-only mode. In a worktree, use the known checkout without assuming a sibling directory. Otherwise continue with local documentation alone. No extra clone or data transfer is needed.

- Preserve work in progress, sources and credits. Test affected paths and record decisions, results and gaps. Keep representative screenshots. Skip videos and intermediate sequences by default.
- Run browser tests headlessly with isolated test profiles. Distinguish simulation from physical device testing. Report unavailable hardware as a coverage gap without blocking delivery.
- Keep Timeline imports and synchronization paused. Preserve private catalogs and existing captures. Obtain explicit approval before remote writes, publication, deployment, spending or irreversible operations.

## Stack

- `Next.js`, `TypeScript`, and `Tailwind CSS` for the application and its controls.
- `three`, `@react-three/fiber`, and `@react-three/drei` for client-side scenes, cameras, and interactions.
- `tone` for the Salamander Grand Piano and `zustand` for shared lab state.
- `vitest` for mechanics and state transitions.

**3D scenes, cameras, materials, and lesson layouts.** Read the [3D design system](docs/3d-design-system.md). **Audio or MIDI integration.** Read its [reuse section](docs/3d-design-system.md#reuse-from-behind-the-keys) before reusing code from Behind the Keys.

## Instrument anatomy

**Full-instrument models, anatomy controls, part homology, or the anatomy-to-mechanics link.** Read the [anatomy specification](docs/full-piano-anatomy.md) for the comparison scale, supported interactions, and acceptance checks.

## Curriculum

### Chapter 1 — From key to hammer (Key, Wippen, and Hammer)

Follow the motion from the pivoting key to the wippen, then to the jack and hammer. Show the jack clearing the hammer before impact and the hammer rebounding after the strike. Compare the grand piano hammer, which rises toward horizontal strings and returns mainly under its own weight, with the upright hammer, which strikes vertical strings and returns with help from a spring and bridle strap. [Piano action, Yamaha](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism003.html) · [Grand and upright piano comparison, Yamaha](https://www.yamaha.com/en/musical_instrument_guide/piano/selection/) · [Upright action diagram](https://www.mbsgb.org.uk/TMB/V12_B2.pdf#page=26)

### Chapter 2 — Vibration (Strings, Bridge, and Soundboard)

Compare a very low note on a thick copper-wound steel string, a middle-register note on two strings, and a high note on three thin steel strings. Winding increases the mass per unit length, allowing a lower frequency within the available string length. The three treble strings are tuned in unison and enrich the sound. Follow the vibration to the bridge, which transfers it to the soundboard. [String layout, Yamaha](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism004.html) · [Sound production and the soundboard, Yamaha](https://www.yamaha.com/en/musical_instrument_guide/piano/mechanism/mechanism002.html)

### Chapter 3 — Silence and resonance (Dampers and Sustain Pedal)

Compare releasing a key with and without the sustain pedal. The right pedal lifts all the dampers, keeping the struck strings free to vibrate and allowing other strings to resonate sympathetically at shared frequencies. Show the highest treble range, where some strings can already vibrate freely because they have no dampers. [Dampers and the sustain pedal, Yamaha](https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/)

### Chapter 4 — Dynamics and repetition (Soft Pedal and Double Escapement)

On a grand piano, show how the soft pedal, or *una corda*, shifts the keyboard and action sideways. The strike moves to a different area of the hammer felt and strikes fewer strings in the affected string groups. On a conventional upright, the soft pedal brings the hammers closer to the strings. For repetition, release the grand piano key partway and show how the repetition lever supports the hammer while the jack resets. Try playing the upright again after releasing the key by the same amount to see the difference. [Pedals and double escapement, Yamaha](https://hub.yamaha.com/pianos/p-acoustic/whats-the-difference-between-a-grand-piano-and-an-upright-piano/) · [Repetition lever, Steinway](https://www.steinway.com/piano-action)

## Development conventions

Write every commit message in English. Start with a **Unicode Gitmoji** and use the format `<emoji> type(scope): English description`. The scope is optional, following the Behind the Keys convention. For example, use `✨ feat(kinematics): simulate hammer return` or `📝 docs: explain what dampers do`.
