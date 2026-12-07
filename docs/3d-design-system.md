# Inside the Piano — 3D design system

## Reference audit

The audit took place on December 5, 2026 in the in-app browser with the light theme. The first lessons were reviewed on desktop (1280 × 720 for How It’s Wired and 1440 × 900 for Electronics 101) and in a 390 × 844 portrait viewport for both. The implementation details come from public scripts identified in the browser. The audit tested mouse controls and mobile buttons. The two-finger gestures were identified in the scripts.

| Area | How It’s Wired | Electronics 101 |
| --- | --- | --- |
| Scene and materials | Grid on cream paper, matte plastic power supply and switch, ochre wood-like bases, brass-like contacts, and steel-gray screws. The bulb shows its filament. The first lesson shows the switch with its cover removed. | Same warm grid and dark outlines. Colored cylindrical battery, matte insulation, metal blade on an ochre base, and a translucent bulb that glows when the circuit closes. Animated dashes in the wires and a reading in mA show the circuit state. |
| Parts and selection | Labels anchored to the scene, contextual tooltips for interactive parts, and turquoise rings around the highlighted part. Clicking the switch label toggles the switch and opens its control in Circuit. The Switch row reflects the new state in Components. | Battery, Switch, and Bulb labels, turquoise rings around the selected part, and a corresponding control in Circuit. The diagram and its Switch closed control show the blade’s position. |
| Tabs | Overview explains the circuit loop, Components lists parts and their states, Circuit handles wiring and switching, and Maths relates power, voltage, and current. | Same structure. Overview introduces the principle, Components shows values such as voltage, resistance, and switch state, Circuit offers an interactive diagram, and Maths calculates current. A collapsible measurements panel is available on desktop. |
| Bottom navigation | Illustrated lesson rail with a category and previous and next controls. Power and interaction controls are available in Circuit. “Switch on · Trip · Understand” appears below the title. | Similar rail with more lessons and horizontal scrolling. “Discover · Experiment · Build” appears below the title. |
| Desktop | Vertical navigation, board on the left, inspector on the right, and lesson rail below the board. The camera toolbar floats at the bottom of the scene. | Same layout. The canvas measured 947 × 779 px in the 1440 × 900 viewport, beside a separate inspector. |
| Mobile | Header and progress, a 366 × 282 px framed scene, a horizontal lesson rail, then the inspector and tabs in the page flow. General navigation occupies the fixed footer. The keyboard shortcut legend is hidden. | Same stacking and camera buttons. The scene measures 366 × 490 px. Scroll past the board and lesson rail to reach the inspector. |

[How It’s Wired](https://how-its-wired.vercel.app/) · [Electronics 101](https://electronics-101-six.vercel.app/)

### Rendering and camera findings

- Both boards use Three.js with an orthographic camera. The canvas is transparent over the paper background. A procedural grid sits on a 3D plane. A compositor adds a midnight-blue outline. The scenes use technical illustration with clear volumes and flat colors.
- Both use a hemisphere light (sky `#fffaf3`, ground `#c2ae90`, intensity 0.5), a warm main directional light (1.2), and a second directional light for shadows (0.001, 2048 × 2048 map). A plane receives brown shadows at 32% opacity. A scene generates the reflection environment in memory, and the renderer applies it at an intensity of 0.4.
- The meshes are built from volumes and curves. The scripts use standard materials, flat colors, and canvas-generated textures. The observed scenes loaded no external 3D models or texture images. Small details and reflections work without large texture files.
- A custom controller handles panning by dragging or WASD, rotation with Q/E or a middle-button drag, and zoom with the wheel. Buttons rotate left and right, zoom in and out, reset the view, and switch to top view. How It’s Wired labels the R and T shortcuts. Touch input combines pinch zoom, two-finger panning, and stepped rotation once the twist passes 40°. The reset framing depends on the lesson.
- Raycasting targets groups of parts. In the first lessons reviewed, the Components rows provide information. The scene highlights parts, and Circuit provides editing controls. The transparent bulbs and the exposed switch let users see inside. The camera toolbar provides a top view. Cutaway and global transparency controls were absent from the observed toolbar.

[How It’s Wired script](https://how-its-wired.vercel.app/assets/app-BFSXYimz.js) · [Electronics 101 script](https://electronics-101-six.vercel.app/assets/index-D5regKeS.js)

## Inside the Piano board

Use the Behind the Keys palette. The main background is `#f3f0e9`, the board is `#f8f6f0`, and light surfaces are `#fffdf9`. Ink is `#1f1d1a`, secondary text is `#625d52`, and **1 px** rules use `#d5cfc2`. The reference grid uses 24 px cells with a major line every 120 px. Use Geist Sans for text and Geist Mono for measurements, markers, and phases. Keep tabs flat with an underline for the active tab and a 2 px focus outline. Reserve the selection color for active parts and controls, and pair it with a label or outline. [Behind the Keys design system](https://github.com/lgasteceau/behind-the-keys/blob/main/docs/design-system.md)

### Camera and comparison

- Use a client-side R3F `Canvas`, an orthographic camera, and Drei’s `OrbitControls`. Use a three-quarter angle for the overview. Provide **Side** and **Top** presets and a **Reset view** control. Each preset sets the position, target, and zoom for its chapter and board size. Anatomy frames both instruments at the same scale for each preset and presentation. Limit zoom and vertical rotation to keep parts legible.
- Mouse and trackpad support rotation, panning, and zooming. On touchscreens, one finger rotates and two fingers zoom and pan. Keep labeled DOM controls for rotation, zoom, and reset. In portrait, gestures control the camera as soon as the user touches the scene. Users scroll from the header or from below the scene, including the inspector. Dragging on the model moves the camera. A click or brief tap inspects a part. On the keyboard, arrow keys orbit the camera, physical WASD keys (ZQSD on AZERTY) pan, and +/− zoom. R resets the view, T toggles the top view, and Space plays the note. Settings lets users customize shortcuts and assign arrow keys to panning. Holding an arrow, zoom, or pan key continues the movement.
- Compare the same note and phase. On wide screens, show **Grand Piano** and **Upright Piano** side by side on one board and at comparable scales. On narrow screens, the selector switches models while preserving the note, phase, and counterpart of the selected part when one exists. Use separate presets and the real axes for each model. The side view shows the grand hammer rising and the upright hammer striking forward.

[Three.js OrbitControls documentation](https://threejs.org/docs/pages/OrbitControls)

### Lighting, geometry, and materials

Use a paper background and a subtle grid. Use soft ambient or hemisphere lighting, a warm directional light with shadows, and a shadow-receiving plane. Frame the shadow map around the visible action. Start at 1024 px and measure on a phone before increasing to 2048 px. The shadows should give the escapement, hammer, and dampers depth while keeping their points of contact visible.

| Material | Suggested procedural rendering |
| --- | --- |
| Maple for action parts and the bridge | Dense pale wood, `#cda675`, roughness 0.65–0.8, metalness 0. Beveled forms with subtle color variation along each part. |
| Spruce for the soundboard | Pale wood, `#e5c992`, roughness 0.75–0.9, metalness 0. Subtle parallel boards or grain lines scaled to the view. |
| White and red felt | Warm white `#f3e8d8` for the strike surface and muted red `#9b3d42` for underfelt or trim. Roughness 0.9–1, metalness 0. On the grand, the extruded hammer profile forms a rounded point toward the strings, with a wooden core, red underfelt, and white crown. |
| Brass | `#b58a46`, roughness 0.35–0.55, metalness 0.65–0.85 for pedals and suitable small parts. Use generated environment lighting for a soft reflection if needed. |
| String steel and copper | Steel wire `#939aa0`, roughness 0.3–0.45, metalness 0.7–0.9. Copper `#ac6947` for winding around the steel core in the bass. Suggest the winding pitch through the material or with close-up geometry. |

Use these colors and PBR values as starting points. Build with primitives, extruded profiles, thin tubes, and explicit pivots. Share geometry and materials across repeated parts. Start with `MeshStandardMaterial` and subtle color variation. Give thin strings a larger hit target than their rendered width. Control group visibility by chapter and reserve transparency for surrounding parts. For a teaching cutaway, remove the panel or isolate a slice of the action first. Make surrounding parts translucent on demand if needed. Dark wooden uprights connect the key frame to the pinblock and hammer pivots on the side opposite the initial three-quarter view. Hide them in the side view and cutaway mode. The grand piano strings run from front to back, perpendicular to the keyboard, and pass over the bridge.

Anatomy and the Observatory share a 64 px cubemap generated from procedural light panels at scene mount. The satin cabinet and spruce use clearcoat. Small textures give the spruce its grain, the cast iron its relief and the copper strings their winding pattern. A cached directional shadow gives the assembled instrument depth and fades as the exploded layers separate. Ghost surfaces use translucent color and let users select opaque parts behind them.

### Interaction and animation

- Give each part a stable identifier and an entry in **Parts**. Hovering shows a light outline and a label. A click, tap, or button in the list selects the part and highlights it in the scene and list. Clicking an entry in **Parts** gradually recenters each 3D camera on the selected part or its counterpart while preserving orientation and zoom. Provide a clear-selection action and DOM equivalents for canvas actions.
- Model the action with deterministic phases linked to pivots. Drive the 3D view, diagram, and step-by-step mode from the same progress value. Trigger sound at the strike and provide a separate control for inspection. Zustand holds the chapter, displayed instrument, note, phase, pedals, and selection. Keep continuous transforms in scene refs. Label any deliberately exaggerated movement or speed.
- Render on demand when idle and invalidate as the camera moves, the action animates, or the strings vibrate. Cap rendering resolution on mobile and measure render time on a real device during implementation. With reduced motion enabled, prefer successive poses and instant view changes. Provide a diagram, part list, and HTML controls when WebGL is unavailable. [On-demand rendering in Three.js](https://threejs.org/manual/pages/rendering-on-demand.html)

### Settings

The gear next to MIDI opens a drawer with an ivory background and the board’s rules, fonts, and focus states. Save keyboard, audio, playback, and display preferences in the browser. MIDI events and the current phase are session state. Reduced motion follows the system preference until the user overrides it. Restoring defaults restores that system preference.

## Three interface areas

| Area | Wide screen | Mobile portrait |
| --- | --- | --- |
| **1. 3D board** | Main area with the comparison, reference note, camera framing, and cutaway control. The title and chapter provide context above it. | One instrument is visible at a time, with the Grand/Upright selector above and camera controls grouped at the bottom of the scene. |
| **2. Lesson inspector** | On the right. **Overview** introduces the lesson question. **Parts** connects names and roles to the 3D model. **Mechanism** shows the phases and diagram. **Measurements** explains quantities such as string mass per unit length and frequency. | Below the board in the page flow. Tabs stay keyboard-accessible, show the selected state, and provide comfortable touch targets. |
| **3. Bottom action bar** | Below the board and inspector, separated by a 1 px rule. **Play the note**, **Step by step**, and **Replay** control the experiment. Show the relevant pedal in its chapter and provide controls for the previous and next chapters. | A compact bar keeps the play action within reach. Group the other controls on two lines if needed and reserve space for the bar and safe area so the content remains accessible. |

## Reuse from Behind the Keys

| Source | Reuse | Adapt for Inside the Piano |
| --- | --- | --- |
| [Audio engine](https://github.com/lgasteceau/behind-the-keys/blob/main/src/lib/audioEngine.ts) and [manifest](https://github.com/lgasteceau/behind-the-keys/blob/main/public/piano-samples.json) | Salamander Grand Piano through `Tone.Sampler`, nine MP3s from C3 to C5, Web Audio startup on user interaction, shared loading with retry after errors, gain, and reverb. Keep conversion from MIDI numbers to note names. | Decouple the engine from `useMusicStore` and harmonic sequences. The reference `playNote` plays for a fixed 0.28 s. Expose attack and release to represent damping and pedal use. Use the same reference timbre for both actions. Faithful demonstrations of sympathetic resonance and the timbre change from una corda require dedicated audio. |
| [Web MIDI hook](https://github.com/lgasteceau/behind-the-keys/blob/main/src/lib/useMidi.ts) | Explicit connection, access states, connection and disconnection events, held notes tracked by port and channel, and normalized velocity. Keep compatibility with `useEffectEvent`. | Link the note and velocity to the key and strike. The reference hook exposes held notes and a note-on callback. Add a note-off event and sustain pedal control through CC64 for the MIDI demonstration. Keep the computer keyboard and on-screen controls available when MIDI is unavailable. |
| [Design system](https://github.com/lgasteceau/behind-the-keys/blob/main/docs/design-system.md) and [repository conventions](https://github.com/lgasteceau/behind-the-keys/blob/main/AGENTS.md) | Warm paper, grid, 1 px rules, Geist typography, visible focus, and Unicode Gitmoji. | Apply the board’s design tokens and the commit convention in the [project guide](../AGENTS.md). |

## Implementation checks

- In side view, hold the key after the strike and check that the hammer moves clear before the string vibrates freely.
- Play the same note on both actions and compare how they return to rest and how far the key must rise before each action resets.
- With and without the sustain pedal, observe what happens after releasing the key. Show the treble strings that have no dampers in the selected model.
- In portrait, reach all four tabs, play a note, select a part, switch instruments, and confirm the current phase is preserved. Verify the equivalent keyboard flow and diagram playback without WebGL.
