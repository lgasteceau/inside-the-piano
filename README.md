<div align="center">

<img src="./src/app/icon.svg" width="84" alt="Inside the Piano">

# Inside the Piano

<p>Follow a keystroke from motion to sound.<br>Compare grand and upright piano actions in 3D at the same note and phase.</p>

<p>
  <strong><a href="https://inside-the-piano.sourceae.dev/">Open the live demo</a></strong><br>
  <a href="https://inside-the-piano.sourceae.dev/en">English</a> · <a href="https://inside-the-piano.sourceae.dev/fr" lang="fr">Français</a>
</p>

<p>
  <a href="https://github.com/lgasteceau/inside-the-piano/actions/workflows/ci.yml"><img src="https://github.com/lgasteceau/inside-the-piano/actions/workflows/ci.yml/badge.svg?branch=main" alt="Continuous integration status"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-625d52" alt="MIT License"></a>
</p>

<p>
  <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.5.0-000000?logo=nextdotjs&amp;logoColor=white" alt="Next.js 16.5.0"></a>
  <a href="https://threejs.org/"><img src="https://img.shields.io/badge/Three.js-0.187.0-000000?logo=threedotjs&amp;logoColor=white" alt="Three.js 0.187.0"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-7.0.2-2f6db3?logo=typescript&amp;logoColor=white" alt="TypeScript 7.0.2"></a>
  <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind%20CSS-4.3.5-0c6d86?logo=tailwindcss&amp;logoColor=white" alt="Tailwind CSS 4.3.5"></a>
  <a href="https://tonejs.github.io/"><img src="https://img.shields.io/badge/Tone.js-15.1.22-6a3d8f?logo=data%3Aimage%2Fpng%3Bbase64%2CiVBORw0KGgoAAAANSUhEUgAAABEAAAARCAMAAAAMs7fIAAAA7VBMVEUA3MAC2sD5JtkA4b%2F%2FG9oB28AA5776Jdn3J9n4Jtn5JdkD2sB%2Fgs0D2cAA478A28D8Idn%2FGtr%2BHtoA5L%2F3Jtn%2FHdoA4L8B2sBCsMadbs%2F5JNnKTNMB3b8M18F2i8sA5r%2F2KNklxcPpM9chyML%2BIdn9H9kA5r7lN9akas%2F3J9j8IdoL2cAC2cDITNMC3cAA4r9HrMYA6L5AscZvj8oB3MD%2FGdqAgM1%2Bgs2ha8%2FcPdUA5b4G2MBDsMYU0sEJ2sAD4b8A674E2cDHUNN6iMv%2FHdl9hMxwj8r%2FHNovvsTJTdP0Kdj6JNn%2FF9r2KtiFfM3DrqX2AAAACXBIWXMAABYlAAAWJQFJUiTwAAAAo0lEQVQY013I5RaCQBhF0Y8YZEAa7O7u7m59%2F8fRBYMi589dd0PAH5DF%2BF9oXi3SHhGqwnDaLNBfwaaFJ8u9xhOhM7XDbrHejFhXYlq5vzLmszERDDiaLw2oLRe0BfM6ROSQBCDaIvAqGwcZhYGIKbC5VBIoBRw536x7JZtOgJPIHR%2F6tdNmJERE6r6ep7pBUeCGmN6Fa%2F3%2BJ4VhGgj%2BQr7v6Q13wA%2F4NAxSrgAAAABJRU5ErkJggg%3D%3D" alt="Tone.js 15.1.22"></a>
  <a href="https://vitest.dev/"><img src="https://img.shields.io/badge/Vitest-4.1.12-4d682f?logo=vitest&amp;logoColor=white" alt="Vitest 4.1.12"></a>
  <a href="https://playwright.dev/"><img src="https://img.shields.io/badge/Playwright-1.65.2-286b37?logo=data%3Aimage%2Fpng%3Bbase64%2CiVBORw0KGgoAAAANSUhEUgAAABEAAAARCAMAAAAMs7fIAAABL1BMVEVMaXEvbz8qP1UilSYinjAurTIurDIurDQuoi4zf0wAf3%2FgUVEtqzMekCMrRFAvrDMulzourTMuRVwimicyiDEtrjMurTIiliIsVEguRVEtojUzTEwkii%2FWU0gkSEgtoTUqqjgtrTOSTU1TfS8trDPcVk3EUkrhVU0gkSUekSMekCQdjiNtWEXWU0jaVEnVUke5UUvJU0nZVUlXS1MhlCfWUkfXU0gqiiXWU0m2UUutWkPRU0q7T0jaSEgqXEYmnisejiMgkSUurDIocjwekCQlgTYtojYtrDIsqTIuekAjjS0ulDourDMrVE4unDcuqTMurDItqjMtrTIurDMdjSIurTPWU0gejSPbVErXVEgyiCfJV0XTUUe7WUJ6bjcpoy4djiMooi4jmigsqzIfkSQTG%2FRmAAAAVHRSTlMAIAzZJYR%2BXQsKAhm%2B%2FSk7g58LorBPdBaUFskK2vQHzBKHdv2tjqBF8%2Fn9%2Fsrz0P6p18493vz9%2FvSz6t%2FWDpfB%2Fvd%2Fg%2FqbqPuysd%2FA%2FoLEx%2FPe%2FPi5%2F6XsAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAo0lEQVQY02NgoAAwMrOgiYiE8AqLwzjcDLbqqsohISHaHopirOwMDFyyYWGREVFaGiEpoUDABlRjHWahGx1i4uqV5BMQGioKFDHQNzKLBWoKT3Tz9Q5WAIoYm4aFWYW4OIYnhwYFqoCNtgzTszF3cLbz9HMP5QeLSBqGxcSFJNg7%2BYcKQu2XVlLT0QyJDw3l4UC4UE5CRl5KgBPF1UJ8TMR7GgCilR0Efwf9dgAAAABJRU5ErkJggg%3D%3D" alt="Playwright 1.65.2"></a>
</p>

<img src="./docs/images/lab-preview.webp" width="850" alt="The 3D lab shows grand and upright piano actions side by side, with horizontal strings on the grand and vertical strings on the upright.">

</div>

---

## Explore both instruments

Choose **Anatomy** to compare detailed grand and upright pianos at the same scale. Use the slider to open the cabinet and separate the layers from 0% to 100%, choose a three-quarter, side, or top view, and isolate a part to locate it on each instrument. Play one of three reference notes to trace the vibration from the string through the bridge to the soundboard. **Explore the action** opens the first mechanics lesson at the chosen note.

Open the **Observatory** from either instrument card or press `F` in Anatomy. The full-screen view lets you switch instruments, change the camera and exploded view, cycle each system through Visible, Ghost, and Hidden, and play the reference notes. Press `Escape` or use **Exit observatory** to return to the comparison with the same settings.

Anatomy and the Observatory share procedural studio lighting. Open the cabinet to see the copper-wound bass strings and polished steel strings resting on curved maple bridges. Zoom in on the keyboard to compare hammer sizes and see where the damper row ends.

## 🎹 Explore the piano action

| Chapter | Mechanical focus | Grand Piano | Upright Piano |
| --- | --- | --- | --- |
| **From key to hammer** | The key lifts the wippen. The jack drives the hammer, then slips clear before impact so the hammer can rebound. | The hammer rises to strike and returns mainly by gravity. | The hammer strikes forward. A spring and bridle strap help it return. |
| **Vibration** | One copper-wound bass string, two in the middle, three steel treble strings in unison. The bridge transfers vibration to the soundboard. | Horizontal strings and soundboard. | Vertical strings and soundboard. |
| **Silence and resonance** | Compare key release with and without sustain. Struck strings keep ringing and others can resonate in sympathy. The highest treble includes undamped strings. | Dampers lift above the strings. | Dampers move forward, away from the strings. |
| **Dynamics and repetition** | Soft pedal and repetition after a partial key release. | The soft pedal shifts the action sideways. The repetition lever lets the jack reset before the key rises fully. | The soft pedal brings hammers closer to the strings. The key must rise farther to reset the jack. |

Use the on-screen controls or step-by-step mode to examine each phase. An interactive diagram takes over when WebGL is unavailable.

> [!TIP]
> Use the arrow keys to orbit and `+` / `-` to zoom. Pan with the same physical keys on either layout, `WASD` on QWERTY or `ZQSD` on AZERTY. Press `T` to toggle Top view, `R` to reset the view, and `Space` to play the note.
>
> Connect a MIDI keyboard in a browser that supports Web MIDI. The lab accepts `CC64` for the sustain pedal.

The home page uses your saved language choice or the first supported language from your browser, with English as the fallback. You can switch between English and French in the lab.

## 🚀 Run locally

Install Node.js 22.12 or a newer LTS release, then run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

<details>
<summary>Development commands and source tree</summary>

```sh
npm run lint       # Check the code with Biome
npm run typecheck  # Generate Next.js types and check TypeScript
npm test           # Run the Vitest suite
npm run build      # Build the application for production
npm run start      # Serve the production build locally
```

To run the end-to-end tests, install Chromium for Playwright and create a production build.

```sh
npx playwright install chromium
npm run build
npm run test:e2e
```

The application source is organized as follows.

```text
src/
├── app/          Routes, metadata, and styles
├── components/   Lab interface and 3D scenes
├── data/         Lessons and translations
├── lib/          Mechanics, audio, and MIDI
├── store/        Shared lab state and preferences
├── types/        Piano domain types
└── proxy.ts      Route locale for server rendering
```

</details>

The separate V2 preview has its own [local build and five-lesson review](studies/piano-v2/V296.md), [V1 feature comparison](docs/piano-v2/bilan-v1-v296.md), [sostenuto study](studies/piano-v2/V295.md), [sound radiation study](studies/piano-v2/V294.md), [silent soft pedal study](studies/piano-v2/V293.md), [sustain pedal checks](studies/piano-v2/V292.md), [register listening guide](studies/piano-v2/V291.md) and [roadmap](docs/piano-v2/feuille-de-route-v2-7.md). The commands above run V1.

## 📱 Install on your phone

On iOS, open the demo in Safari and choose **Share → Add to Home Screen**. On Android, open Chrome’s menu and choose **Install app** or **Add to Home screen**. Leave the page open during the first load to make the assets and sounds available offline.

## Stack and contributing

- **Next.js, React, TypeScript, and Tailwind CSS** for routing and the interface.
- **Three.js, React Three Fiber, and Drei** for models, scenes, and cameras.
- **Zustand and Tone.js** for shared state and sample playback, with **Web MIDI** for supported keyboards.
- **Vitest and Playwright** for unit and end-to-end tests.

The [contributing guide](CONTRIBUTING.md) covers checks and pull requests. To explore the code, see the [lab architecture](docs/architecture.md) and [3D design system](docs/3d-design-system.md).

## License and audio credits

The code is available under the [MIT License](LICENSE), © 2026 Loïc Gasteceau.

**Alexander Holm** recorded the **Salamander Grand Piano** under the [Creative Commons Attribution 3.0 License](https://creativecommons.org/licenses/by/3.0/). The project includes nine unmodified MP3s distributed by Tone.js. [Sample source](https://github.com/Tonejs/audio/tree/master/salamander) · [Credits for the included files](public/audio/salamander/credits.txt)
