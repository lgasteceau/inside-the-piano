import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DirectionalLight,
  type Group,
  type Mesh,
  Object3D,
  type OrthographicCamera,
  TOUCH,
  WebGLRenderTarget,
} from "three";
import { antialias } from "../grand-d/filter";
import { Studio } from "../grand-d/Studio";
import { footing, silhouette } from "../grand-key/light";
import { ease } from "../grand-key/motion";
import { Director, type Orbit } from "./camera";
import { touch } from "./gestures";
import { attach, casing, type Layout } from "./layers";
import { locate } from "./markers";
import { mechanism } from "./surfaces";
import { frameKey, type Nav, type Visit } from "./visit";

const Cabinet = memo(Studio);
const gestures = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
type StageProps = { v: Visit; n: Nav; ready: () => void };
function underlay() {
  const back = silhouette();
  back.overlay.uniforms.clarity = { value: 0 };
  back.overlay.uniforms.opacity = { value: 1 };
  back.overlay.fragmentShader = `uniform float clarity,opacity;\n${back.overlay.fragmentShader.replace("gl_FragColor=vec4(desaturated*weight*c.a,weight*c.a);", "gl_FragColor=opacity*mix(vec4(desaturated*weight*c.a,weight*c.a),c,clarity);")}`;
  return back;
}
export const Stage = memo(function Stage({ v, n, ready }: StageProps) {
  const {
    gl,
    scene,
    camera: cam,
    invalidate,
    size: { width, height },
  } = useThree();
  const camera = cam as OrthographicCamera;
  const body = useRef<Group>(null),
    base = useRef<Group>(null),
    detail = useRef<Group>(null),
    overlay = useRef<Mesh>(null);
  const controls = useRef<Orbit>(null);
  const deck = useRef<Layout | null>(null);
  const director = useRef<Director | null>(null);
  const gesturesRef = useRef<ReturnType<typeof touch> | null>(null);
  const { open, exposed } = casing({ ...n, mode: "observer" });
  const rig = useMemo(mechanism, []);
  const ground = useMemo(() => {
    const plane = footing();
    plane.uniforms.reveal = { value: 1 };
    plane.fragmentShader = `uniform float reveal;\n${plane.fragmentShader.replace("min(.71,shade)", "reveal*min(.71,shade)")}`;
    return plane;
  }, []);
  const glaze = useMemo(underlay, []);
  const filter = useMemo(antialias, []);
  const center = useMemo(() => {
    const o = new Object3D();
    o.position.set(-0.04, 0.792, 0.432);
    return o;
  }, []);
  const lamp = useRef<DirectionalLight | null>(null);
  const sun = useRef<DirectionalLight>(null);
  const previous = useRef({
    phase: -1,
    selection: "",
    enclosed: false,
    mode: n.mode,
  });
  const [flying, setFlying] = useState(false);
  const flight = useRef(false);
  const cabinetActive =
    n.mode === "observer" || n.reading === "ghost" || flying;
  const frames = useRef(0);
  const c = v.clock;
  useLayoutEffect(() => {
    if (!body.current || !controls.current)
      throw Error("La scène est indisponible.");
    const d = attach(body.current, rig),
      directorObj = new Director(v, controls.current, camera, invalidate);
    const interactions = touch(
      v,
      gl.domElement,
      camera,
      rig,
      body.current,
      d,
      invalidate,
    );
    body.current.traverse((node) => {
      if (node instanceof DirectionalLight && node.castShadow)
        lamp.current = node;
    });
    gl.info.autoReset = false;
    deck.current = d;
    director.current = directorObj;
    gesturesRef.current = interactions;
    c.wake = invalidate;
    void document.fonts.ready.then(invalidateOnce);
    function invalidateOnce() {
      if (director.current === directorObj) invalidate();
    }
    return () => {
      if (c.wake === invalidate) c.wake = () => {};
      interactions.dispose();
      directorObj.dispose();
      d.dispose();
      gl.info.autoReset = true;
      deck.current = null;
    };
  }, [camera, rig, gl, c, invalidate, v]);
  useEffect(
    () => () => {
      rig.dispose();
      filter.dispose();
      glaze.dispose();
      ground.dispose();
    },
    [filter, glaze, ground, rig],
  );
  // Precompile just the detachable supports and their shadow when the piano
  // is idle. Match the final render target's colour space and light set.
  useEffect(() => {
    if (v.capture || !window.requestIdleCallback) return;
    const id = window.requestIdleCallback(() => {
      const d = director.current,
        housing = body.current,
        lighting = detail.current;
      if (
        !d ||
        !housing ||
        !lighting ||
        !base.current ||
        d.moving ||
        d.level !== 0 ||
        v.clock.live ||
        gl.getContext().isContextLost()
      )
        return;
      const previous = gl.getRenderTarget();
      const target = new WebGLRenderTarget(1, 1);
      const caseOn = housing.visible,
        lampsOn = lighting.visible;
      try {
        housing.visible = false;
        lighting.visible = true;
        gl.setRenderTarget(target);
        for (const group of [
          rig.parts.stand,
          rig.guides,
          rig.anchorsOnly,
          base.current,
        ]) {
          void gl.compileAsync(group, camera, scene);
        }
      } finally {
        gl.setRenderTarget(previous);
        target.dispose();
        housing.visible = caseOn;
        lighting.visible = lampsOn;
      }
    });
    return () => window.cancelIdleCallback(id);
  }, [v, gl, camera, scene, rig]);
  useLayoutEffect(() => {
    const d = director.current;
    if (!d) return;
    d.configure(n, width, height);
    const crossing = previous.current.mode !== n.mode;
    if (crossing) gesturesRef.current?.cancel();
    previous.current.mode = n.mode;
    flight.current =
      d.moving && (crossing || (d.level < 1 && n.mode === "comprendre"));
    setFlying(flight.current);
    deck.current?.prepare(n);
    if (cabinetActive && lamp.current) lamp.current.shadow.needsUpdate = true;
    if (sun.current) sun.current.shadow.needsUpdate = true;
    glaze.invalidate();
    invalidate();
    return () => deck.current?.restore();
  }, [n, width, height, invalidate, glaze, cabinetActive]);
  useLayoutEffect(() => {
    v.api.read = () => {
      const el = gl.domElement;
      return {
        frame: frames.current,
        mode: n.mode,
        key: frameKey(n),
        phase: c.p,
        step: v.index,
        travel: c.pose.travel,
        gap: c.pose.gap,
        state: c.state,
        sound: c.sounding,
        seconds: c.seconds,
        lifter: c.pose.lifter,
        clearance: c.pose.clearance,
        moving: director.current?.moving,
        surface: director.current?.level,
        frameData: director.current?.inspect(),
        position: camera.position.toArray(),
        orientation: camera.quaternion.toArray(),
        target: controls.current?.target.toArray(),
        projection: camera.projectionMatrix.toArray(),
        zoom: camera.zoom,
        buffer: [el.width, el.height],
        bounds: el.getBoundingClientRect().toJSON(),
        draws: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        memory: { ...gl.info.memory },
        partWorld: Object.fromEntries(
          Object.entries(rig.parts).map(([name, obj]) => [
            name,
            obj.matrixWorld.toArray(),
          ]),
        ),
        groups: body.current
          ?.getObjectByName("keyboard")
          ?.parent?.children.filter((g) => g.visible)
          .map((g) => g.name),
      };
    };
    return () => {
      v.api.read = undefined;
    };
  }, [v, c, n, rig, gl, camera]);
  useFrame(() => {
    const d = director.current;
    if (
      !d ||
      !body.current ||
      !detail.current ||
      !deck.current ||
      !overlay.current
    )
      return;
    gl.info.reset();
    v.api.before?.();
    const moving = d.tick(performance.now());
    if (moving) invalidate();
    else if (flight.current) {
      flight.current = false;
      setFlying(false);
    }
    if (c.tick()) invalidate();
    const inside = d.level > 0.087;
    const goal = inside ? (n.selected ?? "") : "";
    if (goal !== previous.current.selection) {
      rig.select(goal);
      previous.current.selection = goal;
    }
    if (
      (c.p !== previous.current.phase ||
        inside !== previous.current.enclosed) &&
      lamp.current
    )
      lamp.current.shadow.needsUpdate = true;
    previous.current.phase = c.p;
    previous.current.enclosed = inside;
    rig.move(c.pose, c.seconds);
    const under = inside ? d.level < 0.997 : deck.current.hasUnderlay;
    // Drei rebuilds its contact map once on re-entry. Before the final
    // composite that pass needs to see the case, even at full isolation.
    const returning = inside && moving && n.mode === "observer";
    body.current.visible = !inside || under || returning;
    detail.current.visible = inside && !under && !returning;
    overlay.current.visible = false;
    if (base.current) base.current.visible = false;
    if (returning && !under) deck.current.present(false, false);
    else deck.current.present(under, inside);
  }, -3);
  useFrame(() => {
    if (
      !body.current ||
      !deck.current ||
      !overlay.current ||
      !detail.current ||
      !base.current ||
      !director.current
    )
      return;
    const d = director.current;
    camera.updateMatrixWorld();
    const inside = d.level > 0.087,
      under = inside ? d.level < 0.997 : deck.current.hasUnderlay;
    if (under) {
      glaze.overlay.uniforms.clarity.value = inside
        ? 1 - ease((d.level - 0.087) / 0.585)
        : 0;
      glaze.overlay.uniforms.opacity.value = 1 - ease((d.level - 0.69) / 0.289);
      glaze.draw(gl, scene, camera);
    }
    if (under || inside) {
      deck.current.present(false, inside);
      body.current.visible = !inside;
      detail.current.visible = inside;
    }
    overlay.current.visible = false;
    base.current.visible = false;
    const reveal = ease((d.level - 0.701) / 0.264);
    rig.reveal(reveal);
    ground.uniforms.reveal.value = reveal;
    rig.parts.stand.visible =
      rig.guides.visible =
      rig.anchorsOnly.visible =
        reveal > 0;
    // In the full-sized cutaway the SVG is the visible output. The same
    // clock advances and the armature stays posed, with no hidden GPU pass.
    if (n.mode === "comprendre" && n.reading === "coupe") {
      rig.root.updateMatrixWorld(true);
    } else {
      rig.ao.draw(gl, scene, camera, width, height, inside);
      base.current.visible = reveal > 0;
      overlay.current.visible = under;
      filter.draw(gl, scene, camera);
    }
    frames.current++;
    v.api.after?.(gl.info.render.calls, gl.info.render.triangles);
    if (n.labels && !n.loupe) locate(v, camera, width, height, d.moving);
    if (n.loupe) gesturesRef.current?.magnify(width, height);
    v.api.rendered?.(performance.now());
    if (frames.current === 1) ready();
  }, 1);
  return (
    <>
      <OrbitControls
        ref={controls}
        makeDefault
        enabled={!n.loupe}
        enableDamping={false}
        minPolarAngle={0.001}
        touches={gestures}
      />
      <group ref={body}>
        <Cabinet
          active={cabinetActive}
          camera={camera}
          room={false}
          open={open}
          exposed={
            exposed || (n.mode === "comprendre" && n.reading === "ghost")
          }
          covered={false}
        />
      </group>
      <primitive object={rig.root} />
      <mesh
        ref={overlay}
        material={glaze.overlay}
        renderOrder={-99}
        frustumCulled={false}
        visible={false}
      >
        <planeGeometry args={[2, 2]} />
      </mesh>
      <group ref={detail}>
        <primitive object={center} />
        <primitive object={rig.guides} />
        <primitive object={rig.anchorsOnly} />
        <directionalLight
          ref={sun}
          target={center}
          position={[0.257, 1.73, 0.715]}
          color="#fff5e4"
          intensity={2.52}
          castShadow
          shadow-mapSize={[1536, 1536]}
          shadow-camera-near={0.23}
          shadow-camera-far={2.2}
          shadow-camera-left={-0.349}
          shadow-camera-right={0.349}
          shadow-camera-top={0.348}
          shadow-camera-bottom={-0.348}
          shadow-bias={-0.000033}
          shadow-normalBias={0.00014}
          shadow-radius={2.9}
        />
        <directionalLight
          intensity={0.61}
          color="#e2efff"
          target={center}
          position={[-0.64, 1.1, 0.07]}
        />
        <hemisphereLight args={["#fffef3", "#ad7857", 0.382]} />
        <group ref={base}>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[-0.051, 0.6749, 0.46]}
            material={ground}
          >
            <planeGeometry args={[0.45, 0.95]} />
          </mesh>
        </group>
      </group>
    </>
  );
});
