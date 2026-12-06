"use client";

import { Component, useEffect, useEffectEvent, useLayoutEffect, useRef, type ComponentRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Box3, MathUtils, type OrthographicCamera, Spherical, TOUCH, Vector3 } from "three";
import { useTranslations } from "./LocalePreference";
import { usePianoStore } from "../store/usePianoStore";
import type { CameraPreset, InstrumentType } from "../types/piano";
import { PianoModel } from "./PianoModel";
import { partForInstrument, partObjectName } from "./piano-view";
import { CAMERA_ORBIT, CAMERA_PAN, type CameraAction } from "../lib/preferences";
import type { CameraNavigation } from "./camera-navigation";

type FocusMove = { from: Vector3; to: Vector3; current: Vector3; start: number };
const FOCUS_DURATION_MS = 350;
const MIN_POLAR_ANGLE = 0.0001;
const MAX_POLAR_ANGLE = Math.PI * 0.52;
const CAMERA_TOUCHES = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };

const presets: Record<CameraPreset, [number, number, number]> = {
  "three-quarter": [5.45, 4.65, 7.6],
  profile: [9, 0.24, 0],
  top: [0, 9, 0.002],
};

function SceneControls({ preset, navigation, onContextLost, instrument }: {
  preset: CameraPreset; navigation: CameraNavigation; onContextLost: () => void;
  instrument: InstrumentType;
}) {
  const ref = useRef<ComponentRef<typeof OrbitControls>>(null);
  const partFocus = usePianoStore((state) => state.partFocus);
  const appliedFocus = useRef(partFocus);
  const focusMove = useRef<FocusMove | null>(null);
  const scene = useThree((state) => state.scene);
  const size = useThree((state) => state.size);
  const camera = useThree((state) => state.camera) as OrthographicCamera;
  const invalidate = useThree((state) => state.invalidate);
  const canvas = useThree((state) => state.gl.domElement);
  const chapter = usePianoStore((state) => state.chapter);
  const baseZoom = Math.min(size.width / 5.3, size.height / 5.35);
  const grand = instrument === "grand";

  const moveCamera = useEffectEvent((action: CameraAction, distance: number) => {
    const controls = ref.current;
    if (!controls || baseZoom <= 0) return;
    focusMove.current = null;
    if (action === "reset") {
      const target = new Vector3(0, grand ? (chapter === 2 ? 1.57 : 1.18) : 1.65, grand ? -0.28 : -0.42);
      controls.target.copy(target);
      camera.position.copy(target).add(new Vector3(...presets[preset]));
      camera.zoom = baseZoom * (preset === "profile" ? 0.95 : 1);
      camera.updateProjectionMatrix();
    } else if (action === "zoom-in" || action === "zoom-out") {
      const multiplier = 1.20 ** (action === "zoom-in" ? distance : -distance);
      camera.zoom = MathUtils.clamp(camera.zoom * multiplier, baseZoom * 0.65, baseZoom * 2.4);
      camera.updateProjectionMatrix();
    } else if (action === "left" || action === "right" || action === "up" || action === "down") {
      const spherical = new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      const [azimuth, inclination] = CAMERA_ORBIT[action];
      const step = Math.PI / 12 * distance;
      spherical.theta += azimuth * step;
      spherical.phi = MathUtils.clamp(spherical.phi + inclination * step, MIN_POLAR_ANGLE, MAX_POLAR_ANGLE);
      camera.position.copy(controls.target).add(new Vector3().setFromSpherical(spherical));
    } else {
      const [x, y] = CAMERA_PAN[action];
      camera.updateMatrixWorld();
      const step = 54 * distance / camera.zoom;
      const offset = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(x * step)
        .addScaledVector(new Vector3().setFromMatrixColumn(camera.matrixWorld, 1), y * step);
      controls.target.add(offset);
      camera.position.add(offset);
    }
    controls.update();
    invalidate();
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: Camera framing must reset when these inputs change, even though the Effect Event reads them.
  useLayoutEffect(() => {
    moveCamera("reset", 1);
  }, [baseZoom, camera, chapter, grand, preset]);

  useLayoutEffect(() => navigation.subscribe((action, distance) => {
    moveCamera(action, distance);
  }), [navigation]);

  useLayoutEffect(() => {
    if (appliedFocus.current === partFocus) return;
    appliedFocus.current = partFocus;
    const controls = ref.current;
    const part = partForInstrument(partFocus?.part ?? null, instrument);
    const object = part && scene.getObjectByName(partObjectName(part));
    if (!object || !controls) return;
    object.updateWorldMatrix(true, true);
    const bounds = new Box3().setFromObject(object);
    if (bounds.isEmpty()) return;
    focusMove.current = {
      from: controls.target.clone(),
      to: bounds.getCenter(new Vector3()),
      current: new Vector3(),
      start: performance.now(),
    };
    invalidate();
  }, [instrument, invalidate, partFocus, scene]);

  useFrame(() => {
    const controls = ref.current;
    const move = focusMove.current;
    if (!controls || !move) return;
    const t = Math.min(1, (performance.now() - move.start) / FOCUS_DURATION_MS);
    move.current.lerpVectors(move.from, move.to, 1 - (1 - t) ** 3);
    camera.position.add(move.current).sub(controls.target);
    controls.target.copy(move.current);
    controls.update();
    if (t < 1) invalidate();
    else focusMove.current = null;
  });

  useEffect(() => usePianoStore.subscribe((state, previous) => {
    if (state.phase !== previous.phase || state.pedals !== previous.pedals || state.repeatFrom !== previous.repeatFrom
      || state.preferences.amplified !== previous.preferences.amplified) invalidate();
  }), [invalidate]);

  useEffect(() => {
    canvas.addEventListener("webglcontextlost", onContextLost);
    return () => canvas.removeEventListener("webglcontextlost", onContextLost);
  }, [canvas, onContextLost]);

  return <OrbitControls ref={ref} makeDefault enableRotate enableZoom enablePan touches={CAMERA_TOUCHES}
    enableDamping dampingFactor={0.14} onChange={() => invalidate()}
    onStart={() => { focusMove.current = null; }}
    minZoom={baseZoom * 0.65} maxZoom={baseZoom * 2.4} minPolarAngle={MIN_POLAR_ANGLE} maxPolarAngle={MAX_POLAR_ANGLE} />;
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onFailure: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function PianoCanvas({ instrument, preset, navigation, onContextLost, fallback }: {
  instrument: InstrumentType; preset: CameraPreset; navigation: CameraNavigation;
  onContextLost: () => void; fallback: ReactNode;
}) {
  const t = useTranslations();
  const shadowSize = usePianoStore((state) => state.preferences.shadowSize);
  return (
    <SceneBoundary fallback={fallback} onFailure={onContextLost}>
      <Canvas orthographic shadows="percentage" dpr={[1, 1.65]} frameloop="demand"
        style={{ touchAction: "none" }}
        camera={{ near: 0.1, far: 45, position: [5, 5, 7] }}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
        aria-label={`${t.view3d} · ${t.instruments[instrument]}`}
        onPointerMissed={(event) => {
          if (event.type === "click") usePianoStore.getState().selectPart(null);
        }}
        fallback={fallback}
      >
        <hemisphereLight args={["#fffaf3", "#c2ae90", 2.15]} />
        <directionalLight key={shadowSize} position={[3.8, 7, 4.5]} color="#fff4e6" intensity={2.25}
          castShadow shadow-mapSize={[shadowSize, shadowSize]}
          shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={5} shadow-camera-bottom={-5}
          shadow-camera-near={0.5} shadow-camera-far={18} shadow-normalBias={0.025} />
        <directionalLight position={[-5, 3, -5]} intensity={0.75} color="#fff9f0" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[80, 80]} />
          <shadowMaterial color="#66503a" opacity={0.24} />
        </mesh>
        <PianoModel instrument={instrument} preset={preset} />
        <SceneControls {...{ preset, navigation, onContextLost, instrument }} />
      </Canvas>
    </SceneBoundary>
  );
}
