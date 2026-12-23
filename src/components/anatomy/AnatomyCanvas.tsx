"use client";

import { Component, createContext, type ComponentRef, type ReactNode, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, type DirectionalLight, ExtrudeGeometry, InstancedMesh,
  LatheGeometry, Matrix4, Mesh, type OrthographicCamera, Path, Quaternion, Shape, Spherical, TOUCH, Vector2, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { type AnatomyPart, PARTS, PRESENTATION_AMOUNTS, separationProgress } from "./anatomy";
import { getAnatomyFrame, type SceneFrame } from "./anatomy-framing";
import { type AnatomyCamera, type AnatomyView, MAX_PHI, MIN_PHI } from "./anatomy-camera";
import { GEOMETRY, jointAngle, PALETTE, type Finish, type Piece, type Plate } from "./anatomy-geometry";
import { type ModelState, shownParts } from "./anatomy-render";
import { createSurfaceTextures, SURFACES } from "./anatomy-materials";
import { useScenePick } from "../use-scene-pick";

const INSTANCED_GEOMETRY = {
  box: new BoxGeometry(),
  roundedBox: new RoundedBoxGeometry(1, 1, 1, 1, 0.085),
  rod: new CylinderGeometry(1, 1, 1, 8),
  turned: new LatheGeometry([
    [0, -0.5], [0.42, -0.5], [0.42, -0.44], [0.51, -0.38],
    [0.52, -0.32], [0.68, 0.06], [0.88, 0.33], [0.99, 0.38],
    [0.91, 0.42], [1, 0.45], [1, 0.5], [0, 0.5],
  ].map(([x, y]) => new Vector2(x, y)), 14),
};
const UP = new Vector3(0, 1, 0);
const NO_PICK = () => undefined;
const TOUCHES = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
const CAMERA_DISTANCE = 5;
const SurfaceTextures = createContext<ReturnType<typeof createSurfaceTextures> | null>(null);
const GHOST_TINT = new Color("#e5d5bf");
const GHOST_COLORS = Object.fromEntries(Object.entries(PALETTE).map(([finish, color]) =>
  [finish, new Color(color).lerp(GHOST_TINT, 0.55)]));

function makeMatrix(piece: Exclude<Piece, Plate>, enlarged: boolean) {
  const matrix = new Matrix4();
  if (piece.kind === "box") {
    return matrix.compose(new Vector3(...piece.center), new Quaternion(), new Vector3(...piece.size));
  }
  const start = new Vector3(...piece.start);
  const end = new Vector3(...piece.end);
  const axis = end.clone().sub(start);
  const radius = enlarged ? Math.max(0.011, piece.radius) : piece.radius;
  return matrix.compose(start.lerp(end, 0.5), new Quaternion().setFromUnitVectors(UP, axis.clone().normalize()),
    new Vector3(radius, axis.length(), radius));
}

type Batch = {
  finish: Finish; kind: keyof typeof INSTANCED_GEOMETRY; joint?: Piece["joint"]; pieces: Exclude<Piece, Plate>[];
};

function acquireBatches(pieces: Piece[]) {
  const batches = new Map<string, Batch>();
  const joints = new Map<Piece["joint"], number>();
  for (const piece of pieces) {
    if (piece.kind === "plate") continue;
    if (!joints.has(piece.joint)) joints.set(piece.joint, joints.size);
    const kind = piece.kind === "box" && piece.rounded ? "roundedBox" : piece.kind;
    const key = `${kind}-${piece.finish}-${joints.get(piece.joint)}`;
    const batch = batches.get(key);
    if (batch) batch.pieces.push(piece);
    else batches.set(key, { finish: piece.finish, kind, joint: piece.joint, pieces: [piece] });
  }
  return batches;
}

function SurfaceMaterial({ finish, ghost, selected, acoustic, hit }: {
  finish: Finish; ghost: boolean; selected: boolean; acoustic: boolean; hit?: boolean;
}) {
  const textures = useContext(SurfaceTextures);
  const color = acoustic ? "#ce7e35" : selected ? "#aa503c" : PALETTE[finish];
  if (hit) return <meshBasicMaterial visible={false} />;
  if (ghost) return <meshBasicMaterial color={acoustic || selected ? color : GHOST_COLORS[finish]}
    transparent opacity={acoustic || selected ? 0.30 : 0.18} depthWrite={false} />;

  const { clearcoat, clearcoatRoughness, ...surface } = SURFACES[finish];
  const bumpMap = finish === "cast" ? textures?.cast : finish === "copper" ? textures?.winding : undefined;
  const properties = {
    ...surface, color,
    map: finish === "spruce" ? textures?.spruce : undefined,
    bumpMap,
    bumpScale: finish === "cast" ? 0.18 : 0.085,
    emissive: acoustic || selected ? color : "#000000",
    emissiveIntensity: acoustic ? 0.27 : selected ? 0.11 : 0,
  };
  return clearcoat
    ? <meshPhysicalMaterial {...properties} clearcoat={clearcoat} clearcoatRoughness={clearcoatRoughness} />
    : <meshStandardMaterial {...properties} />;
}

function Instances({ batch, ghost, selected, acoustic, hit, ignorePick }: {
  batch: Batch;
  ghost: boolean; selected: boolean; acoustic: boolean; hit?: boolean; ignorePick?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    batch.pieces.forEach((piece, i) => {
      mesh.setMatrixAt(i, makeMatrix(piece, Boolean(hit)));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [batch, hit]);

  const thinWire = batch.finish === "copper" || batch.finish === "wire";
  return <instancedMesh ref={ref} args={[INSTANCED_GEOMETRY[batch.kind], undefined, batch.pieces.length]}
    castShadow={!ghost && !hit && batch.kind !== "rod"} receiveShadow={!ghost && !hit && !thinWire}
    raycast={ghost || ignorePick ? NO_PICK : InstancedMesh.prototype.raycast}>
    <SurfaceMaterial {...{ ghost, selected, acoustic, hit }} finish={batch.finish} />
  </instancedMesh>;
}

function JointTransform({ joint, amount, children }: { joint?: Piece["joint"]; amount: number; children: ReactNode }) {
  if (!joint) return children;
  const angle = jointAngle(joint, amount);
  const [x, y, z] = joint.pivot;
  return <group position={joint.pivot} rotation={joint.axis === "x" ? [angle, 0, 0] : [0, 0, angle]}>
    <group position={[-x, -y, -z]}>{children}</group>
  </group>;
}

function PlateMesh({ piece, ghost, selected, acoustic }: {
  piece: Plate; ghost: boolean; selected: boolean; acoustic: boolean;
}) {
  const geometry = useMemo(() => {
    const shape = new Shape(piece.points.map(([x, y]) => new Vector2(x, y)));
    for (const hole of piece.holes) shape.holes.push(new Path(hole.map(([x, y]) => new Vector2(x, y))));
    return new ExtrudeGeometry(shape, { depth: piece.depth, bevelEnabled: false });
  }, [piece]);
  const outline = useMemo(() => new BufferGeometry().setFromPoints(
    piece.points.map(([x, y]) => new Vector3(x, y, piece.plane === "xz" ? -0.003 : piece.depth + 0.003)),
  ), [piece]);
  useEffect(() => () => {
    geometry.dispose();
    outline.dispose();
  }, [geometry, outline]);

  const { plane, level } = piece;
  const position = plane === "xz" ? [0, level, 0] : plane === "yz" ? [level, 0, 0] : [0, 0, level];
  return <group position={position as [number, number, number]}
    rotation={[plane === "xz" ? Math.PI / 2 : 0, plane === "yz" ? -Math.PI / 2 : 0, 0]}>
    <mesh geometry={geometry} castShadow={!ghost} receiveShadow={!ghost} raycast={ghost ? NO_PICK : Mesh.prototype.raycast}>
      <SurfaceMaterial {...{ ghost, selected, acoustic }} finish={piece.finish} />
    </mesh>
    {acoustic && <lineLoop geometry={outline} renderOrder={5} raycast={NO_PICK}>
      <lineBasicMaterial color="#a94423" transparent opacity={ghost ? 0.36 : 0.84} depthTest={false} depthWrite={false} />
    </lineLoop>}
  </group>;
}

function GeometryPart({ pieces, part, amount, ghost, selected, acoustic, onSelect }: {
  pieces: Piece[]; part: AnatomyPart; amount: number; ghost: boolean;
  selected: boolean; acoustic: boolean; onSelect?: (part: AnatomyPart) => void;
}) {
  const batches = useMemo(() => acquireBatches(pieces), [pieces]);

  const pick = useScenePick(!ghost && onSelect ? () => onSelect(part) : undefined);
  const stringRank = PARTS[part] === "strings";

  return <group {...pick}>
    {Array.from(batches, ([key, batch]) => <JointTransform key={key} joint={batch.joint} amount={amount}>
      <Instances {...{ batch, ghost, selected, acoustic }} ignorePick={stringRank} />
      {stringRank && !ghost && onSelect && <Instances {...{ batch, ghost, selected, acoustic }} hit />}
    </JointTransform>)}
    {pieces.map((piece) => piece.kind === "plate" &&
      <JointTransform key={`${piece.finish}-${piece.level}-${piece.points[0]?.join(",")}`} joint={piece.joint} amount={amount}>
        <PlateMesh {...{ piece, ghost, selected, acoustic }} />
      </JointTransform>)}
  </group>;
}

function Model({ model, onSelect }: { model: ModelState; onSelect?: (part: AnatomyPart) => void }) {
  const pieces = GEOMETRY[model.instrument];
  const textures = useMemo(createSurfaceTextures, []);
  useEffect(() => () => {
    for (const map of Object.values(textures)) map.dispose();
  }, [textures]);

  return <SurfaceTextures.Provider value={textures}>
    {model.isolated && <>
      {(["shell", "cover", "lowerPanel", "topLid"] as const).map((part) => {
        if (part === model.isolated || !pieces[part]) return null;
        return <GeometryPart key={`outline-${part}`} pieces={pieces[part]} part={part} amount={0} ghost selected={false} acoustic={false} />;
      })}
    </>}
    {shownParts(model).map(({ part, offset, amount, ghost, selected, acoustic }) => {
      const geometry = pieces[part];
      if (!geometry) return null;
      return <group key={part} position={offset}>
        <GeometryPart pieces={geometry} {...{ part, amount, ghost, selected, acoustic, onSelect }} />
      </group>;
    })}
  </SurfaceTextures.Provider>;
}

function Camera({ rig, model, onLost, frame }: {
  rig: AnatomyCamera; model: ModelState; onLost: () => void; frame?: SceneFrame;
}) {
  const ref = useRef<ComponentRef<typeof OrbitControls>>(null);
  const isApplying = useRef(false);
  const invalidate = useThree((state) => state.invalidate);
  const size = useThree((state) => state.size);
  const camera = useThree((state) => state.camera) as OrthographicCamera;
  const canvas = useThree((state) => state.gl.domElement);
  const amount = model.isolated === "prop" && model.amount === 0 ? PRESENTATION_AMOUNTS.open : model.amount;
  const { width, height } = size;
  const { instrument } = model;

  useLayoutEffect(() => {
    const controls = ref.current;
    if (!controls || width === 0 || height === 0) return;

    function apply(view: AnatomyView) {
      if (!controls) return;
      const bounds = getAnatomyFrame(amount, view.preset);
      const scale = Math.min((frame?.width ?? width) / bounds.width, (frame?.height ?? height) / bounds.height);
      const [x, y, z] = bounds.target[instrument];
      isApplying.current = true;
      controls.minZoom = scale * 0.65;
      controls.maxZoom = scale * 2.4;
      controls.target.set(x + view.pan[0], y + view.pan[1], z + view.pan[2]);
      camera.position.copy(controls.target).add(new Vector3().setFromSpherical(new Spherical(CAMERA_DISTANCE, view.phi, view.theta)));
      camera.zoom = scale * view.zoom;
      if (frame) {
        camera.setViewOffset(width, height, (width - frame.width) / 2 - frame.x, (height - frame.height) / 2 - frame.y, width, height);
      } else {
        camera.clearViewOffset();
      }
      controls.update();
      isApplying.current = false;
      invalidate();
    }

    apply(rig.getView());
    return rig.subscribe(apply);
  }, [camera, amount, frame, height, instrument, invalidate, rig, width]);

  useEffect(() => {
    canvas.addEventListener("webglcontextlost", onLost);
    return () => canvas.removeEventListener("webglcontextlost", onLost);
  }, [canvas, onLost]);

  function sync() {
    invalidate();
    const controls = ref.current;
    if (!controls || isApplying.current || width === 0 || height === 0) return;
    const { preset } = rig.getView();
    const bounds = getAnatomyFrame(amount, preset);
    const scale = Math.min((frame?.width ?? width) / bounds.width, (frame?.height ?? height) / bounds.height);
    const [x, y, z] = bounds.target[instrument];
    rig.publish({
      preset, theta: controls.getAzimuthalAngle(), phi: controls.getPolarAngle(), zoom: camera.zoom / scale,
      pan: [controls.target.x - x, controls.target.y - y, controls.target.z - z],
    });
  }

  return <OrbitControls ref={ref} touches={TOUCHES}
    minPolarAngle={MIN_PHI} maxPolarAngle={MAX_PHI} onChange={sync} enableDamping={false} />;
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode; onLost: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onLost(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

// Environment captures these panels once per canvas. The paper board stays visible behind the model.
const STUDIO_PANELS = <>
  <Lightformer position={[-3, 5, 3]} scale={[5, 2.8, 1]} color="#fff4e3" intensity={3.2} />
  <Lightformer position={[-2.3, 4, -3.3]} scale={[4.5, 2.7, 1]} color="#fff3e1" intensity={1.6} />
  <Lightformer position={[3.6, 2.8, -2.7]} scale={[1.3, 5, 1]} color="#eef4ff" intensity={2.2} />
  <Lightformer position={[-1.4, -0.5, 4]} scale={[4.2, 1.8, 1]} color="#fff9ee" intensity={1.45} />
  <Lightformer position={[-2, 0.1, -3.2]} scale={[2.8, 2, 1]} color="#f0d7b4" intensity={0.9} />
</>;

function StudioLighting({ amount, instrument, isolated, masks }: Pick<ModelState, "amount" | "instrument" | "isolated" | "masks">) {
  const key = useRef<DirectionalLight>(null);
  const spread = separationProgress(amount);
  const shadowBounds = 1.58 + spread * 1.55;
  const shadowIntensity = Math.min(1, Math.max(0, (0.9 - spread) / 0.3));
  const groundShadow = 0.19 * (1 - spread);
  // biome-ignore lint/correctness/useExhaustiveDependencies: These changes move, hide or restore shadow casters.
  useLayoutEffect(() => {
    const shadow = key.current?.shadow;
    if (!shadow) return;
    shadow.camera.updateProjectionMatrix();
    shadow.needsUpdate = true;
  }, [amount, instrument, isolated, masks]);

  return <>
    <Environment resolution={64} frames={1} environmentIntensity={0.62}>{STUDIO_PANELS}</Environment>
    <hemisphereLight args={["#fff8ed", "#c5a17e", 0.4]} />
    <directionalLight ref={key} position={[-2.2, 8.6, 2.75]} color="#fff1df" intensity={2.85} castShadow={shadowIntensity > 0}
      shadow-autoUpdate={false} shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-shadowBounds} shadow-camera-right={shadowBounds}
      shadow-camera-top={shadowBounds} shadow-camera-bottom={-shadowBounds}
      shadow-camera-near={5} shadow-camera-far={13} shadow-radius={4.5}
      shadow-intensity={shadowIntensity} shadow-normalBias={0.006} shadow-bias={-0.00015} />
    <directionalLight position={[3, 3, -4]} color="#eff2ff" intensity={0.66} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.003, 0]} visible={shadowIntensity > 0} receiveShadow raycast={NO_PICK}>
      <planeGeometry args={[15, 15]} />
      <shadowMaterial color="#66503a" opacity={groundShadow} />
    </mesh>
  </>;
}

export function AnatomyCanvas({ model, rig, label, onSelect, onLost, fallback, frame }: {
  model: ModelState; rig: AnatomyCamera; label: string; onSelect?: (part: AnatomyPart) => void;
  onLost: () => void; fallback: ReactNode; frame?: SceneFrame;
}) {
  return <SceneBoundary fallback={fallback} onLost={onLost}>
    <Canvas orthographic shadows="percentage" frameloop="demand" dpr={[1, 1.5]}
      style={{ touchAction: "none" }} camera={{ near: 0.1, far: 20, position: [3, 3, 4] }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }} aria-label={label}>
      <StudioLighting {...model} />
      <Model {...{ model, onSelect }} />
      <Camera {...{ model, rig, onLost, frame }} />
    </Canvas>
  </SceneBoundary>;
}
