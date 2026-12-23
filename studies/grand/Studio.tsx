import { useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Box3,
  CanvasTexture,
  Frustum,
  Matrix4,
  Vector3,
  WebGLRenderTarget,
  HalfFloatType,
  type DirectionalLight,
  type Camera,
} from "three";
import { aperture, lidPivot } from "./cabinet";
import { legs, casterContact } from "./hardware";
import { instrument } from "./instrument";
import { studioMap, type Reflections, type Mirror } from "./surfaces";
type Lens = Camera & { near: number };

const reflectors = {
  fall: new Box3(
    new Vector3(-0.64, 0.745, 0.548),
    new Vector3(0.64, 0.931, 0.585),
  ),
  lyre: new Box3(
    new Vector3(-0.135, 0.041, 0.4),
    new Vector3(0.135, 0.108, 0.486),
  ),
  lid: new Box3(
    new Vector3(-0.76, 0.95, -0.756),
    new Vector3(0.533, 1.77, 0.33),
  ),
};

// Keep the virtual camera registered to the main image but cull objects
// outside the actual mirror. Integer viewports preserve subpixel sampling.
function cropMirror(
  target: WebGLRenderTarget,
  virtual: Lens,
  clip: Matrix4,
  box: Box3,
  projected: Box3,
  transform: Matrix4,
) {
  const { width: w, height: h } = target;
  const e = clip.elements;
  const { min, max } = box;
  const minW =
    e[15] +
    Math.min(e[3] * min.x, e[3] * max.x) +
    Math.min(e[7] * min.y, e[7] * max.y) +
    Math.min(e[11] * min.z, e[11] * max.z);
  if (minW <= virtual.near) {
    // At very close range the plane can cross the eye.
    target.viewport.set(0, 0, w, h);
    return;
  }
  projected.copy(box).applyMatrix4(clip);
  // X reverses at the mirror. Include the bilinear filter footprint.
  const x0 = Math.max(0, Math.floor((w * (1 - projected.max.x)) / 2) - 4);
  const x1 = Math.min(w, Math.ceil((w * (1 - projected.min.x)) / 2) + 4);
  const y0 = Math.max(0, Math.floor((h * (1 + projected.min.y)) / 2) - 4);
  const y1 = Math.min(h, Math.ceil((h * (1 + projected.max.y)) / 2) + 4);
  if (x0 >= x1 || y0 >= y1) {
    target.viewport.set(0, 0, w, h);
    return;
  }
  const rw = x1 - x0,
    rh = y1 - y0;
  transform
    .makeScale(w / rw, h / rh, 1)
    .setPosition((w - x0 - x1) / rw, (h - y0 - y1) / rh, 0);
  virtual.projectionMatrix.premultiply(transform);
  virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert();
  target.viewport.set(x0, y0, rw, rh);
}

// Reflect the active camera in the actual supporting plane. The reflected
// basis reverses X. Only the matching layer can enter each offscreen pass.
function Mirrors({
  camera,
  maps,
  open,
  active,
}: {
  camera: Lens;
  maps: Reflections;
  open: boolean;
  active: boolean;
}) {
  const virtual = useMemo<Lens>(() => camera.clone(), [camera]);
  const frustum = useMemo(() => new Frustum(), []);
  const clip = useMemo(() => new Matrix4(), []);
  const crop = useMemo(() => new Matrix4(), []);
  const projected = useMemo(() => new Box3(), []);
  const targets = useMemo(
    () => ({
      fall: new WebGLRenderTarget(1, 1, { type: HalfFloatType }),
      lid: new WebGLRenderTarget(1, 1, { type: HalfFloatType }),
      lyre: new WebGLRenderTarget(1, 1, { type: HalfFloatType }),
    }),
    [],
  );
  useEffect(
    () => () => {
      for (const t of Object.values(targets)) t.dispose();
    },
    [targets],
  );
  useFrame(({ gl, scene }) => {
    if (!active) return;
    const eye = camera.getWorldDirection(new Vector3());
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const point = new Vector3();
    function pass(id: Mirror, layer: number, normal: Vector3, origin: Vector3) {
      const map = maps[id];
      map.mirrorNormal.value.copy(normal);
      gl.getDrawingBufferSize(map.canvasSize.value);
      if (
        eye.dot(normal) > -0.025 ||
        (id === "lid" && !open) ||
        !frustum.intersectsBox(reflectors[id])
      ) {
        map.reflected.value = null;
        return;
      }
      const target = targets[id];
      const { x, y } = map.canvasSize.value;
      const scale =
        Math.min(1, 2048 / Math.max(x, y)) *
        (id === "lyre" ? 0.65 : id === "lid" ? 0.78 : 1);
      target.setSize(Math.ceil(x * scale), Math.ceil(y * scale));
      virtual.copy(camera);
      virtual.layers.set(layer);
      virtual.position.sub(origin).reflect(normal).add(origin);
      virtual.up
        .set(0, 1, 0)
        .applyQuaternion(camera.quaternion)
        .reflect(normal);
      virtual.lookAt(point.copy(eye).reflect(normal).add(virtual.position));
      cropMirror(target, virtual, clip, reflectors[id], projected, crop);
      gl.setRenderTarget(target);
      gl.render(scene, virtual);
      gl.setRenderTarget(null);
      map.reflected.value = target.texture;
    }
    pass(
      "fall",
      1,
      new Vector3(0, Math.sin(0.052), Math.cos(0.052)),
      new Vector3(0, 0.838, 0.579),
    );
    pass("lyre", 3, new Vector3(0, 0, 1), new Vector3(0, 0.074, 0.485));
    pass(
      "lid",
      2,
      new Vector3(Math.sin(aperture), -Math.cos(aperture), 0),
      new Vector3(...lidPivot).multiplyScalar(0.001),
    );
  });
  return null;
}

function Signature() {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Canvas 2D");
    ctx.fillStyle = "white";
    ctx.font = "100px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("S O U R C E A E", 512, 164);
    ctx.strokeStyle = "white";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(512, 4);
    ctx.lineTo(549, 33);
    ctx.lineTo(512, 62);
    ctx.lineTo(475, 33);
    ctx.closePath();
    ctx.stroke();
    const texture = new CanvasTexture(canvas);
    texture.anisotropy = 8;
    return texture;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[0, 0.838, 0.57915]} rotation={[-0.052, 0, 0]}>
      <planeGeometry args={[0.167, 0.03131]} />
      <meshStandardMaterial
        map={map}
        transparent
        color="#ffc46f"
        roughness={0.26}
        metalness={0.57}
        emissive="#ce9445"
        emissiveIntensity={0.29}
        depthWrite={false}
      />
    </mesh>
  );
}

// Reset Drei's finite shadow passes when the instrument changes pose.
// The two render targets are reused even after several switches.
const Ground = memo(function Ground({ pose }: { pose: string }) {
  return (
    <group name={`ground-${pose}`}>
      <ContactShadows
        frames={pose ? 1 : 0}
        position={[0, -0.002, 0]}
        resolution={256}
        scale={4.5}
        color="#2a1c12"
        far={1.6}
        opacity={0.55}
        blur={10}
      />
      <ContactShadows
        frames={pose ? 1 : 0}
        position={[0, -0.001, 0]}
        resolution={512}
        scale={3}
        color="#261a15"
        far={0.34}
        opacity={0.83}
        blur={2.2}
      />
      {legs.map((leg) => (
        <mesh
          key={leg[0]}
          position={new Vector3(...casterContact(leg)).multiplyScalar(0.001)}
          rotation={[-Math.PI / 2, 0, leg[2]]}
        >
          <planeGeometry args={[0.13, 0.09]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            vertexShader="varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
            fragmentShader="varying vec2 v;void main(){gl_FragColor=vec4(.074,.05,.03,.92*exp(-dot(v,v)*27.));}"
          />
        </mesh>
      ))}
    </group>
  );
});

export function Studio({
  camera,
  open,
  exposed,
  active,
}: {
  camera: Lens;
  open: boolean;
  exposed: boolean;
  active: boolean;
}) {
  const model = useMemo(() => instrument(innerWidth < 800 ? 448 : 768), []);
  const gl = useThree((s) => s.gl);
  const env = useMemo(studioMap, []);
  const key = useRef<DirectionalLight>(null);
  const scene = useThree((s) => s.scene);
  const prepared = useRef("");
  const pose = exposed ? "atelier" : open ? "open" : "closed";
  useLayoutEffect(() => {
    if (!active || pose === prepared.current) return;
    model.pose(open, exposed);
    model.ao.update(gl, model.piano);
    prepared.current = pose;
    if (key.current) {
      key.current.shadow.camera.layers.enableAll();
      key.current.shadow.camera.updateProjectionMatrix();
      key.current.shadow.needsUpdate = true;
    }
  }, [model, open, gl, exposed, active, pose]);
  useLayoutEffect(() => {
    const intensity = scene.environmentIntensity;
    scene.environment = env;
    scene.environmentIntensity = 0.54;
    scene.traverse((o) => {
      if (o.type.endsWith("Light")) o.layers.enableAll();
    });
    return () => {
      scene.environment = null;
      scene.environmentIntensity = intensity;
    };
  }, [env, scene]);
  useEffect(
    () => () => {
      model.dispose();
      env.dispose();
    },
    [model, env],
  );
  return (
    <>
      <directionalLight
        ref={key}
        position={[4.5, 7.8, 1.3]}
        intensity={2.38}
        color="#fff4e8"
        castShadow
        shadow-autoUpdate={false}
        shadow-mapSize={innerWidth < 800 ? [1024, 1024] : [2048, 2048]}
        shadow-camera-near={5}
        shadow-camera-far={12}
        shadow-camera-left={-1.28}
        shadow-camera-right={1.28}
        shadow-camera-top={1.54}
        shadow-camera-bottom={-1.02}
        shadow-normalBias={0.00095}
        shadow-bias={-0.00006}
        shadow-radius={2.2}
      />
      <directionalLight
        position={[-3, 4, -3]}
        color="#e2ecff"
        intensity={0.34}
      />
      <hemisphereLight args={["#fff6e8", "#dbbd9b", 0.29]} />
      <primitive object={model.piano} />
      <Signature />
      <Ground pose={active ? pose : ""} />
      <Mirrors
        camera={camera}
        active={active}
        maps={model.mirrors}
        open={open && !exposed}
      />
    </>
  );
}
