<div align="center">

<img src="./src/app/icon.svg" width="72" height="72" alt="">

<h1>Inside the Piano</h1>

<p>Follow a keystroke from motion to sound.<br>Compare grand and upright piano actions in 3D at the same note and phase.</p>

<p>
  <strong><a href="https://inside-the-piano.vercel.app/">Open the live demo</a></strong><br>
  <a href="https://inside-the-piano.vercel.app/en">English</a> · <a href="https://inside-the-piano.vercel.app/fr">French</a>
</p>

<p>
  <a href="https://github.com/lgasteceau/inside-the-piano/actions/workflows/ci.yml"><img src="https://github.com/lgasteceau/inside-the-piano/actions/workflows/ci.yml/badge.svg?branch=main" alt="Continuous integration status"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-625d52" alt="MIT License"></a>
</p>

</div>

![The 3D lab shows grand and upright piano actions side by side, with horizontal strings on the grand and vertical strings on the upright.](docs/images/lab-preview.webp)

## 🎹 Explore the piano action

1. **From key to hammer** — Follow the motion of the key through the wippen and jack to the hammer. See the jack slip clear before impact and the hammer rebound after the strike. A grand piano hammer rises toward horizontal strings. An upright hammer strikes vertical strings, and a spring and bridle strap help it return.
2. **Vibration** — Compare a copper-wound bass string, two strings in the middle register, and three steel strings tuned in unison in the treble. Follow the vibration from the strings through the bridge to the soundboard.
3. **Silence and resonance** — Release a key with and without the sustain pedal. See the dampers lift, explore sympathetic resonance, and find the highest treble strings that vibrate freely because they have no dampers.
4. **Dynamics and repetition** — Compare how the soft pedal shifts the grand piano action sideways and brings the upright hammers closer to the strings. Release a key partway to see how the repetition lever works and compare how the two actions reset.

Play with the on-screen controls, your computer keyboard, or a MIDI keyboard in a browser that supports Web MIDI. Use step-by-step mode to examine each phase. An interactive diagram takes over when WebGL is unavailable.

The home page uses your saved language choice or the first supported language from your browser, with English as the fallback. You can switch between English and French in the lab.

## 🚀 Run locally

Install Node.js 22.12 or a newer LTS release, then run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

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
