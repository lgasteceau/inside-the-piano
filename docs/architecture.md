# Architecture d’Inside the Piano

## Routes et interface

[Le groupe de routes du laboratoire](../src/app/(lab)) dessert `/`, `/fr` et `/en`. Le [proxy](../src/proxy.ts) indique au layout la langue de la route. [LocalePreference](../src/components/LocalePreference.tsx) gère la préférence de langue côté client. Les libellés de l’interface et le texte des leçons se trouvent dans [i18n.ts](../src/data/i18n.ts) et [lesson-copy.ts](../src/data/lesson-copy.ts).

[PianoLab](../src/components/PianoLab.tsx) assemble la navigation, la planche, l’inspecteur et les commandes de lecture. [PianoBoard](../src/components/PianoBoard.tsx) affiche les deux instruments sur écran large et l’instrument sélectionné en portrait. [PianoCanvas](../src/components/PianoCanvas.tsx) orchestre la scène et la caméra, avec [PianoDiagram](../src/components/PianoDiagram.tsx) comme solution de secours lorsque WebGL est indisponible. Les choix de rendu figurent dans le [système de design 3D](3d-design-system.md).

## État et mouvement

[Le store Zustand](../src/store/usePianoStore.ts) contient le chapitre, la note MIDI, la phase, les pédales, la sélection de pièce et les paramètres de vue. Seules la langue et les préférences sont persistées dans le navigateur. Un changement de chapitre initialise la note de la nouvelle leçon. Un changement d’instrument conserve la note, la phase et les pédales, et associe la pièce sélectionnée à son équivalent lorsqu’il existe.

[useActionPlayback](../src/lib/mechanics/useActionPlayback.ts) coordonne les commandes de jeu, le pas à pas, le défilement de la phase et les événements audio. Les fonctions de [cinématique](../src/lib/mechanics/kinematics.ts) calculent l’état mécanique à partir de la phase, de l’instrument, des pédales et du chapitre. Le modèle 3D et le schéma exploitent ces fonctions. Les règles pédagogiques par chapitre figurent dans [AGENTS.md](../AGENTS.md).

## Audio et MIDI

[Le moteur audio](../src/lib/audio/audioEngine.ts) initialise Tone.js à la demande et lit les fichiers du [manifeste d’échantillons](../public/piano-samples.json). Le [hook Web MIDI](../src/lib/audio/useMidi.ts) transmet les attaques, relâchements et changements de pédale forte aux commandes du laboratoire. Le [décodeur](../src/lib/audio/midiMessage.ts) normalise les messages MIDI.

## Production et hors ligne

[ServiceWorker](../src/components/ServiceWorker.tsx) inscrit [le service worker](../public/sw.js) en production. La [route de précache](../src/app/pwa-precache.js/route.ts) produit au build une liste versionnée des pages, des ressources statiques et des échantillons audio à conserver pour un démarrage hors ligne.

[Vitest](../vitest.config.mts) couvre notamment la cinématique, les transitions du store et le décodage MIDI. [Playwright](../playwright.config.ts) lance le build de production déjà compilé et teste les parcours sur ordinateur et mobile, dont le changement de langue, les gestes tactiles et le démarrage hors ligne.
