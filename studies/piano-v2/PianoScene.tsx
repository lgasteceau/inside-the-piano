import { Canvas } from "@react-three/fiber";
import { lazy, Suspense } from "react";
import { Stage } from "./Stage";
import { Flags } from "./markers";
import type { Visit, Nav } from "./visit";

const RepeatStage = lazy(() => import("./RepeatStage"));

export default function PianoScene({
  v,
  n,
  repeat,
  largeText,
  ready,
  fail,
}: {
  v: Visit;
  n: Nav;
  repeat: boolean;
  largeText: boolean;
  ready: () => void;
  fail: () => void;
}) {
  return (
    <>
      <Canvas
        orthographic
        shadows="percentage"
        frameloop="demand"
        dpr={[1, 1.5]}
        style={{ touchAction: "none", position: "absolute" }}
        camera={{ near: 0.012, far: 20, position: [3, 3, 4] }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        }}
        onCreated={({ gl }) => {
          // R3F releases the old context after leaving the scene for the welcome page.
          const canvas = gl.domElement;
          canvas.addEventListener(
            "webglcontextlost",
            () => {
              if (canvas.isConnected) fail();
            },
            { once: true },
          );
        }}
        fallback="Le schéma du Do4 est disponible sans WebGL."
        aria-label="Piano à queue en 3D"
      >
        {repeat ? (
          <Suspense fallback={null}>
            <RepeatStage v={v} ready={ready} />
          </Suspense>
        ) : (
          <Stage v={v} n={n} ready={ready} />
        )}
      </Canvas>
      {!repeat && (n.mode !== "comprendre" || n.reading !== "coupe") && (
        <Flags key={String(largeText)} v={v} n={n} list={largeText} />
      )}
    </>
  );
}
