import { useStore } from "zustand";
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
  Mesh,
  Object3D,
  type OrthographicCamera,
  ShaderMaterial,
  TOUCH,
  WebGLRenderTarget,
} from "three";
import { roomFragment } from "../grand-d/room";
import { Studio } from "../grand-d/Studio";
import { footing, silhouette } from "../grand-key/light";
import { ease } from "../grand-key/motion";
import { Director, type Orbit } from "./camera";
import { antialias } from "./filter";
import { touch } from "./gestures";
import { boardView } from "./trail";
import { atlas } from "./course";
import { attach, casing, interiorVisibility, type Layout } from "./layers";
import { locate } from "./markers";
import { mechanism } from "./surfaces";
import { indexStatic } from "./vertices";
import { footCamera } from "./foot";
import { vignette } from "./vignette";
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
  const foot = useRef<ReturnType<typeof footCamera> | null>(null);
  const pedal = n.mode === "comprendre" && n.sustain;
  const whole = pedal && n.panorama;
  const look = useStore(v.rendering);
  const releaseWake = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(releaseWake.current), []);
  const board = boardView(n);
  // Every felt variant keeps V2.8.3 C, right down to the near coils.
  const cords = n.mode !== "comprendre" || whole || board;
  const started = useRef(0);
  useLayoutEffect(() => {
    started.current = board ? performance.now() : 0;
  }, [board]);
  const layout = useMemo<Nav>(() => {
    if (whole)
      return {
        ...n,
        mode: "observer",
        setting: "ouvert",
        isolated: false,
        macro: false,
        masks: n.masks.map(() => 0),
      };
    if (!board) return n;
    const masks = n.masks.map(() => 0 as 0 | 1 | 2);
    for (const id of ["frame", "pins", "strings"] as const)
      masks[atlas[id].layer] = 1;
    return {
      ...n,
      mode: "observer",
      setting: "demonte",
      isolated: false,
      macro: false,
      masks,
    };
  }, [n, board, whole]);
  const { open, exposed } = casing({ ...layout, mode: "observer" });
  const interior = useMemo(() => interiorVisibility(layout), [layout]);
  const rig = useMemo(mechanism, []);
  const ground = useMemo(() => {
    const plane = footing();
    plane.uniforms.reveal = { value: 1 };
    // A continuous base replaces the six separate V2.0 footprints.
    // The soft lobe follows the key light from (431,1670,126) mm to
    // (-40,792,432). Higher tiers give progressively wider penumbrae.
    const shade = `
       float shade=.86*boxShadow(vec2(-48.,468.),vec2(26.65,276.));
       vec2 beam=vec2(-.5364,.3485);
       vec2 q=max(abs(p-vec2(-48.,468.)-13.*beam)-vec2(25.1,274.4),0.);
       shade+=.193*exp(-.0171*dot(q,q));
       q=max(abs(p-vec2(-56.,487.)-48.*beam)-vec2(8.7,210.),0.);
       shade+=.071*exp(-.0014*dot(q,q));
       q=max(abs(p-vec2(-45.,370.)-92.*beam)-vec2(5.,125.),0.);
       shade+=.043*exp(-.000488*dot(q,q));
       gl_FragColor=`;
    plane.fragmentShader = `uniform float reveal;\n${plane.fragmentShader.replace(/float shade=[\s\S]*?gl_FragColor=/, shade).replace("min(.71,shade)", "reveal*min(.74,shade)")}`;
    return plane;
  }, []);
  const glaze = useMemo(underlay, []);
  const filter = useMemo(antialias, []);
  const preview = useMemo(vignette, []);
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
    level: -1,
    seconds: -1,
    mode: n.mode,
  });
  const [flying, setFlying] = useState(false);
  const flight = useRef(false);
  const cabinetActive =
    whole ||
    board ||
    n.mode !== "comprendre" ||
    n.reading === "ghost" ||
    flying;
  const frames = useRef(0);
  const c = v.clock;
  useLayoutEffect(() => {
    if (!body.current || !controls.current)
      throw Error("La scène est indisponible.");
    const d = attach(body.current, rig),
      directorObj = new Director(v, controls.current, camera, invalidate);
    indexStatic(body.current, rig.root, rig.guides, rig.anchorsOnly);

    // The cabinet is locked to the studio in this study. Its far plane
    // has clip z=1. Draw it behind the opaque instrument with a depth test
    // so the floor mirror is evaluated only where it can be seen.
    for (const node of body.current.children) {
      if (
        node instanceof Mesh &&
        node.material instanceof ShaderMaterial &&
        node.material.fragmentShader === roomFragment &&
        node.material.uniforms.showroom.value === false
      ) {
        node.renderOrder = 90;
        node.material.depthTest = true;
        node.material.fragmentShader = roomFragment.replace(
          "uniform bool showroom;",
          "const bool showroom=false;",
        );
        node.material.needsUpdate = true;
      }
    }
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
      foot.current?.dispose();
      foot.current = null;
      interactions.dispose();
      directorObj.dispose();
      d.dispose();
      gl.info.autoReset = true;
      deck.current = null;
    };
  }, [camera, rig, gl, c, invalidate, v]);
  // Subscribe only after attach has installed the moving Do4 material.
  useLayoutEffect(() => deck.current?.updateStrings(cords), [cords]);
  useLayoutEffect(() => {
    rig.felts(look);
    if (deck.current?.felts(look)) {
      if (lamp.current) lamp.current.shadow.needsUpdate = true;
      if (sun.current) sun.current.shadow.needsUpdate = true;
    }
    glaze.invalidate();
    invalidate();
  }, [look, rig, glaze, invalidate]);
  useEffect(
    () => () => {
      rig.dispose();
      filter.dispose();
      glaze.dispose();
      ground.dispose();
    },
    [filter, glaze, ground, rig],
  );
  // The cutaway uses its own light set. Warm every material variant while
  // idle, including the moving action and the instrument underneath it.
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
        !overlay.current ||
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
        deck.current?.warmSection(() => {
          void gl.compileAsync(rig.root, camera, scene);
        });
        for (const group of [
          overlay.current,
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
    deck.current?.prepare(layout, board || v.capture || v.clock.reduced);
    if (cabinetActive && lamp.current) lamp.current.shadow.needsUpdate = true;
    if (sun.current) sun.current.shadow.needsUpdate = true;
    glaze.invalidate();
    invalidate();
    return () => deck.current?.restore();
  }, [n, layout, board, width, height, invalidate, glaze, cabinetActive, v]);

  useLayoutEffect(() => {
    v.api.read = () => {
      const el = gl.domElement;
      return {
        frame: frames.current,
        wireDetail: deck.current?.wireDetail,
        feltLook: v.rendering.getState(),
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
        collectiveLift: deck.current?.collectiveLift,
        pedal: c.pedal,
        ringing: c.ringing,
        clearance: c.pose.clearance,
        moving: director.current?.moving || deck.current?.moving,
        layout: deck.current?.pose,
        milliseconds: c.milliseconds,
        surface: director.current?.level,
        frameOpacity: board ? glaze.overlay.uniforms.opacity.value : null,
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
        visibleParts: Object.entries(rig.parts)
          .filter(([, obj]) => obj.visible && rig.root.visible)
          .map(([id]) => id),
        groups: body.current
          ?.getObjectByName("keyboard")
          ?.parent?.children.filter((g) => g.visible)
          .map((g) => g.name),
      };
    };
    return () => {
      v.api.read = undefined;
    };
  }, [v, c, n, rig, gl, camera, board, glaze]);
  const awaitingFit = useRef(false);
  useFrame(({ size }) => {
    // When the repetition slot is removed, Fiber updates its viewport before
    // React commits the matching camera fit. Skip that stale projection.
    awaitingFit.current =
      !frames.current && (size.width !== width || size.height !== height);
    if (awaitingFit.current) {
      invalidate();
      return;
    }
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
    const now = performance.now();
    const moving = d.tick(now);
    if (deck.current.moving) {
      if (lamp.current) lamp.current.shadow.needsUpdate = true;
      if (deck.current.tick(now, v.clock.reduced)) invalidate();
      glaze.invalidate();
    }
    if (moving) invalidate();
    else if (flight.current) {
      flight.current = false;
      setFlying(false);
    }
    if (releaseWake.current !== undefined) {
      window.clearTimeout(releaseWake.current);
      releaseWake.current = undefined;
    }
    if (c.tick()) {
      // Skip the hidden string animation once the overview has settled.
      // Waking only invalidates the view. Playback owns the actual release.
      const settledOverview = whole && !moving && d.level === 0;
      if (c.p === 1 && (c.reduced || settledOverview)) {
        const delay = c.releaseDelay;
        if (delay !== null)
          releaseWake.current = window.setTimeout(
            () => invalidate(),
            Math.ceil(delay),
          );
      } else if (!settledOverview || c.state !== "holding") {
        // Playback.release wakes a held key in the settled overview.
        invalidate();
      }
    }
    // Foot-only input also moves shadow casters, even at a held pose.
    const movedRow = deck.current.liftOthers(pedal ? c.collectiveLift : 0);
    const inside = d.level > 0.087;
    const goal = inside ? (n.selected ?? "") : "";
    if (goal !== previous.current.selection) {
      rig.select(goal);
      previous.current.selection = goal;
    }
    if (
      (movedRow ||
        c.p !== previous.current.phase ||
        inside !== previous.current.enclosed) &&
      lamp.current
    )
      lamp.current.shadow.needsUpdate = true;
    // Rotating the eye never moves a shadow caster. Update the sectional
    // light for the first frame, motion (including the sustained unison)
    // and changes to the cutaway or its support, independently of orbit.
    if (
      sun.current &&
      (movedRow ||
        d.level !== previous.current.level ||
        c.p !== previous.current.phase ||
        c.seconds !== previous.current.seconds)
    )
      sun.current.shadow.needsUpdate = true;
    previous.current.level = d.level;
    previous.current.seconds = c.seconds;
    previous.current.phase = c.p;
    previous.current.enclosed = inside;
    if (pedal && !foot.current) foot.current = footCamera(body.current);
    foot.current?.move(pedal && c.pedal);
    rig.move(
      c.wirePhase === c.p ? c.pose : { ...c.pose, phase: c.wirePhase },
      c.seconds,
    );
    const under = inside ? d.level < 0.997 : deck.current.hasUnderlay;
    // Drei rebuilds its contact map once on re-entry. Before the final
    // composite that pass needs to see the case, even at full isolation.
    const returning = inside && moving && n.mode !== "comprendre";
    body.current.visible = !inside || under || returning;
    detail.current.visible = inside && !under && !returning;
    overlay.current.visible = false;
    if (base.current) base.current.visible = false;
    if (returning && !under) deck.current.present(false, false);
    else deck.current.present(under, inside);
  }, -3);
  useFrame(() => {
    if (
      awaitingFit.current ||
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
    deck.current.wires(
      camera,
      gl.domElement.width,
      gl.domElement.height,
      cords && d.level <= 0.087,
    );
    const inside = d.level > 0.087,
      under = inside ? d.level < 0.997 : deck.current.hasUnderlay;
    if (under) {
      glaze.overlay.uniforms.clarity.value = inside
        ? 1 - ease((d.level - 0.087) / 0.585)
        : 0;
      glaze.overlay.uniforms.opacity.value = 1 - ease((d.level - 0.69) / 0.289);
      // Render the masked frame and wires above the wood while the ink fades.
      const foreground = board && !inside;
      overlay.current.renderOrder = foreground ? 99 : -99;
      glaze.overlay.transparent = foreground;
      glaze.overlay.premultipliedAlpha = foreground;
      if (foreground) {
        const t =
          c.reduced || v.capture
            ? 1
            : (performance.now() - started.current) / 1000;
        glaze.overlay.uniforms.clarity.value = 1;
        glaze.overlay.uniforms.opacity.value =
          1 - 0.86 * ease((t - 0.18) / 0.82);
        if (t < 1) invalidate();
      }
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
    if (pedal) foot.current?.render(gl, v.api.foot);
    // During the large cutaway, only the visible inset needs a 3D pass.
    if (n.mode === "comprendre" && n.reading === "coupe") {
      rig.root.updateMatrixWorld(true);
      rig.fibres(0);
      rig.ao.sky.nearPass.value = false;
      base.current.visible = reveal > 0;
      preview(gl, scene, v.api.preview);
    } else {
      rig.fibres(0);
      rig.ao.draw(gl, scene, camera, width, height, inside);
      if (inside) rig.fibres(camera.zoom * gl.getPixelRatio() * 0.001);
      base.current.visible = reveal > 0;
      overlay.current.visible = under;
      filter.draw(
        gl,
        scene,
        camera,
        inside && !under && n.mode === "comprendre" && n.reading === "detail",
      );
    }
    frames.current++;
    v.submitted(
      n,
      !d.moving && !deck.current.moving && deck.current.pose.spread === 0,
    );
    v.api.after?.(gl.info.render.calls, gl.info.render.triangles);
    if ((n.labels || n.mode === "anatomie") && !n.loupe)
      locate(v, camera, width, height, d.moving || deck.current.moving);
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
          look={n.mode !== "comprendre" || whole || board ? "interieur" : "A"}
          cords={cords}
          interior={interior.parts}
          groundMask={interior.groundMask}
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
          position={[0.431, 1.67, 0.126]}
          color="#fff4e9"
          intensity={2.34}
          castShadow
          shadow-autoUpdate={false}
          shadow-mapSize={[1792, 1792]}
          shadow-camera-near={0.23}
          shadow-camera-far={2.2}
          shadow-camera-left={-0.349}
          shadow-camera-right={0.349}
          shadow-camera-top={0.348}
          shadow-camera-bottom={-0.348}
          shadow-bias={-0.000033}
          shadow-normalBias={0.000072}
          shadow-radius={2.45}
        />
        <directionalLight
          intensity={0.51}
          color="#e2efff"
          target={center}
          position={[-0.51, 1.32, 0.72]}
        />
        <hemisphereLight args={["#fffef3", "#774f3b", 0.279]} />
        <group ref={base}>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[-0.051, 0.66195, 0.46]}
            material={ground}
          >
            <planeGeometry args={[0.45, 0.95]} />
          </mesh>
        </group>
      </group>
    </>
  );
});
