import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
  type ComponentRef,
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import {
  Box3,
  DirectionalLight,
  type Group,
  Mesh,
  Object3D,
  type OrthographicCamera,
  Raycaster,
  Spherical,
  TOUCH,
  Vector2,
  Vector3,
} from "three";
import { antialias } from "../grand-d/filter";
import { Studio } from "../grand-d/Studio";
import { assembly, type Part } from "./assembly";
import { footing, silhouette } from "./light";
import type { Playback } from "./playback";
import { full, pin, tags, type View, views } from "./views";

export type Command =
  | "left"
  | "right"
  | "up"
  | "down"
  | "in"
  | "out"
  | "reset"
  | "pan-left"
  | "pan-right"
  | "pan-up"
  | "pan-down";
export type Access = {
  openingRotation: number;
  before?: () => void;
  after?: (draws: number, triangles: number) => void;
  rendered?: (t: number) => void;
  read?: () => Record<string, unknown>;
  orbit?: (a: number) => void;
  move?: (cmd: Command) => void;
  tags: HTMLElement | null;
  pick: (part: Part) => void;
};
const gestures = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
type Props = {
  view: View;
  witness: boolean;
  clock: Playback;
  api: Access;
  labels: boolean;
  focus: Part | null;
};
type Control = ComponentRef<typeof OrbitControls>;

function configure(
  c: Control,
  camera: OrthographicCamera,
  view: View,
  width: number,
  height: number,
  api: Access,
  redraw: () => void,
) {
  const pose = views[view];
  const size = Math.min(width / pose.width, height / pose.height);
  const recenter = () => {
    if (view !== "ensemble") return;
    const theta = c.getAzimuthalAngle(),
      phi = c.getPolarAngle();
    const shift =
      0.028 * Math.sin(phi) +
      (0.225 * Math.sin(theta) + 0.144 * Math.cos(theta)) *
        Math.min(0.3, Math.cos(phi));
    camera.setViewOffset(width, height, 0, shift * size, width, height);
  };
  function position(theta: number, phi: number) {
    camera.position
      .setFromSpherical(new Spherical(5, phi, theta))
      .add(c.target);
    c.update();
    redraw();
  }
  const reset = () => {
    camera.clearViewOffset();
    c.minZoom = Math.min(width, height) / 3.7;
    c.maxZoom = Math.min(width, height) / 0.037;
    camera.zoom = size;
    camera.updateProjectionMatrix();
    c.target.fromArray(pose.target);
    const angle = view === "ensemble" ? api.openingRotation : 0;
    position(pose.az + angle, Math.PI / 2 - pose.el);
    recenter();
  };
  c.addEventListener("change", recenter);
  reset();
  api.orbit = (rad) => position(pose.az + rad, Math.PI / 2 - pose.el);
  api.move = (command) => {
    if (command === "reset") return reset();
    if (command === "in" || command === "out") {
      camera.zoom = Math.max(
        c.minZoom,
        Math.min(c.maxZoom, camera.zoom * (command === "in" ? 1.24 : 1 / 1.24)),
      );
      camera.updateProjectionMatrix();
      c.update();
      redraw();
      return;
    }
    if (command.startsWith("pan-")) {
      const dir = command.slice(4);
      const axis = new Vector3(
        ["left", "right"].includes(dir) ? 1 : 0,
        ["up", "down"].includes(dir) ? 1 : 0,
        0,
      ).applyQuaternion(camera.quaternion);
      const delta = axis.multiplyScalar(
        ((["left", "down"].includes(dir) ? -1 : 1) * 27) / camera.zoom,
      );
      c.target.add(delta);
      camera.position.add(delta);
      c.update();
      redraw();
      return;
    }
    position(
      c.getAzimuthalAngle() +
        (command === "left" ? -0.216 : command === "right" ? 0.216 : 0),
      c.getPolarAngle() +
        (command === "up" ? -0.138 : command === "down" ? 0.138 : 0),
    );
  };
  return () => {
    c.removeEventListener("change", recenter);
    api.move = undefined;
    api.orbit = undefined;
  };
}
const dot = new Vector3();
function labelsAt(
  api: Access,
  view: View,
  clock: Playback,
  camera: OrthographicCamera,
  width: number,
  height: number,
) {
  const nodes = api.tags?.children;
  if (!nodes?.length) return;
  const size = Math.min(width, height);
  const occupied: number[][] = [];
  for (const [i, [part, , dx, dy]] of (tags[view] ?? []).entries()) {
    const el = nodes.item(i) as HTMLElement | null;
    if (!el || el.dataset.part !== part) continue;
    dot.set(...pin(view, part, clock.pose)).project(camera);
    const left = ((dot.x + 1) * width) / 2,
      top = ((1 - dot.y) * height) / 2;
    const half = el.children[1].clientWidth / 2 + 8;
    const inset = Math.max(half, width < 550 ? 29 : 46),
      topPad = height < 390 ? 17 : 24,
      bottom = height < 390 ? 20 : 29;
    const shift =
      width < 530 &&
      part === "hammer" &&
      (view === "action" || view === "profile")
        ? -0.264
        : dx;
    const x = Math.max(inset, Math.min(width - inset, left + shift * size));
    let y = Math.max(topPad, Math.min(height - bottom, top + dy * size));
    const conflict = (cy: number) =>
      occupied.some(
        ([a, b, r]) =>
          Math.abs(x - a) < half + r - 5 &&
          Math.abs(cy - b) < (width < 480 ? 29 : 35),
      );
    if (conflict(y))
      y =
        [y - 36, y + 36, y - 72, y + 72].find(
          (cy) => cy >= topPad && cy <= height - bottom && !conflict(cy),
        ) ?? y;
    const hide =
      Math.abs(dot.x) > 0.99 ||
      Math.abs(dot.y) > 0.99 ||
      dot.z > 1 ||
      dot.z < -1 ||
      ((width < 540 || height < 245) &&
        ["action", "profile", "length", "ghost"].includes(view) &&
        ["lever", "damper"].includes(part)) ||
      (width < 415 && view === "escape" && part === "fork") ||
      conflict(y);
    el.style.visibility = hide ? "hidden" : "visible";
    if (hide) continue;
    occupied.push([x, y, half]);
    el.style.transform = `translate3d(${left}px,${top}px,0)`;
    const line = el.children[0] as HTMLElement;
    line.style.width = `${Math.hypot(x - left, y - top)}px`;
    line.style.transform = `rotate(${Math.atan2(y - top, x - left)}rad)`;
    const title = el.children[1] as HTMLElement;
    title.style.transform = `translate3d(${x - left}px,${y - top}px,0) translate(-50%,-50%)`;
  }
}

export const Scene = memo(function Scene({
  clock,
  api,
  witness,
  view,
  labels,
  focus,
}: Props) {
  const cabinet = full(view),
    ghost = view === "ghost";
  const exposed = view === "cordes" || view === "lane" || ghost;
  const background = ghost
    ? "ghost"
    : exposed
      ? "strings"
      : cabinet
        ? "open"
        : "none";
  const {
    gl,
    scene,
    camera: raw,
    size: { width, height },
    invalidate,
  } = useThree();
  const camera = raw as OrthographicCamera;
  const body = useRef<Group>(null);
  const section = useRef<Group>(null);
  const base = useRef<Group>(null);
  const backdrop = useRef<Mesh>(null);
  const glaze = useMemo(silhouette, []);
  const ground = useMemo(footing, []);
  const lamp = useRef<DirectionalLight | null>(null);
  const controls = useRef<Control>(null);
  const rig = useMemo(assembly, []);
  const filter = useMemo(antialias, []);
  const swaps = useRef<ReturnType<typeof rig.install> | null>(null);
  const centre = useMemo(() => {
    const o = new Object3D();
    o.position.set(-0.04, 0.792, 0.432);
    return o;
  }, []);
  const sun = useRef<DirectionalLight>(null);
  const frames = useRef(0);
  const phase = useRef(-1);
  useLayoutEffect(() => {
    if (!body.current) throw Error("Missing instrument");
    const change = rig.install(body.current);
    swaps.current = change;
    body.current?.traverse((o) => {
      if (o instanceof DirectionalLight && o.castShadow) lamp.current = o;
    });
    gl.info.autoReset = false;
    clock.wake = invalidate;
    return () => {
      clock.wake = () => {};
      change.detach();
      gl.info.autoReset = true;
    };
  }, [clock, rig, invalidate, gl]);
  useEffect(
    () => () => {
      rig.dispose();
      filter.dispose();
      glaze.dispose();
      ground.dispose();
    },
    [filter, rig, glaze, ground],
  );
  useLayoutEffect(() => {
    const inCase = background === "strings" || background === "open";
    swaps.current?.switchModel(
      witness && background !== "ghost",
      inCase,
      focus ?? "",
    );
    glaze.invalidate();
    rig.parts.stand.visible = background === "none";
    rig.select(witness ? "" : (focus ?? ""));
    if (sun.current) sun.current.shadow.needsUpdate = true;
    body.current?.traverse((o) => {
      if (o instanceof DirectionalLight && o.castShadow)
        o.shadow.needsUpdate = true;
    });
    invalidate();
    // If the next view triggers a D visibility atlas refresh it must
    // see D itself, independent of the model that was open previously.
    return () => swaps.current?.switchModel(true);
  }, [rig, witness, focus, background, invalidate, glaze]);
  useLayoutEffect(() => {
    if (controls.current)
      return configure(
        controls.current,
        camera,
        view,
        width,
        height,
        api,
        invalidate,
      );
  }, [camera, view, width, height, api, invalidate]);
  useLayoutEffect(() => {
    if (labels) invalidate();
  }, [labels, invalidate]);
  useLayoutEffect(() => {
    api.read = () => {
      const el = gl.domElement;
      return {
        frame: frames.current,
        version: witness ? "D" : "K",
        view,
        phase: clock.p,
        travel: clock.pose.travel,
        clearance: clock.pose.clearance,
        gap: clock.pose.gap,
        lifter: clock.pose.lifter,
        seconds: clock.seconds,
        sound: clock.sounding,
        state: clock.state,
        target: controls.current?.target.toArray(),
        position: camera.position.toArray(),
        orientation: camera.quaternion.toArray(),
        projection: camera.projectionMatrix.toArray(),
        zoom: camera.zoom,
        buffer: [el.width, el.height],
        bounds: el.getBoundingClientRect().toJSON(),
        triangles: gl.info.render.triangles,
        draws: gl.info.render.calls,
        memory: { ...gl.info.memory },
        geometry: new Box3()
          .setFromObject(rig.parts.key)
          .getCenter(new Vector3())
          .toArray(),
      };
    };
    return () => {
      api.read = undefined;
    };
  }, [api, clock, camera, gl, witness, view, rig]);
  useEffect(() => {
    if (witness) return;
    const element = gl.domElement,
      ray = new Raycaster();
    const down = new Vector2();
    let pointer: number | null = null;
    let timer = 0,
      held = false;
    let part: Part | undefined;
    function find(e: PointerEvent): Part | undefined {
      const { x, y, width, height } = element.getBoundingClientRect();
      ray.setFromCamera(
        new Vector2(
          (2 * (e.clientX - x)) / width - 1,
          1 - (2 * (e.clientY - y)) / height,
        ),
        camera,
      );
      const hit = ray
        .intersectObject(rig.root)
        .find((i) => i.object.parent?.visible);
      if (!hit) return;
      if (cabinet) {
        const visible: Mesh[] = [];
        body.current?.traverseVisible((obj) => {
          if (obj instanceof Mesh && obj.layers.isEnabled(0) && obj.material)
            visible.push(obj);
        });
        const front = ray.intersectObjects(visible, false)[0];
        if (front && front.distance < hit.distance - 0.0005) return;
      }
      return hit.object.parent?.userData.part as Part | undefined;
    }
    function cancel() {
      clearTimeout(timer);
      if (held) clock.release();
      held = false;
      pointer = null;
      part = undefined;
    }
    function start(e: PointerEvent) {
      cancel();
      if (e.button !== 0 || !e.isPrimary) return;
      pointer = e.pointerId;
      down.set(e.clientX, e.clientY);
      part = find(e);
      // A short tap plays a cycle. Wait for a stationary long press
      // before taking control of the damper, to preserve drag and pinch.
      if (part === "key")
        timer = window.setTimeout(() => {
          if (pointer === e.pointerId) {
            held = true;
            void clock.play(true);
          }
        }, 185);
    }
    function move(e: PointerEvent) {
      if (
        e.pointerId === pointer &&
        Math.hypot(down.x - e.clientX, down.y - e.clientY) > 6
      )
        cancel();
    }
    function end(e: PointerEvent) {
      move(e);
      if (e.pointerId !== pointer) return;
      const click = held ? undefined : part;
      cancel();
      if (click) api.pick(click);
    }
    element.addEventListener("pointerdown", start);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", end);
    element.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
    return () => {
      cancel();
      element.removeEventListener("pointerdown", start);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", end);
      element.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", cancel);
    };
  }, [api, clock, rig, camera, gl, cabinet, witness]);
  useFrame(() => {
    gl.info.reset();
    api.before?.();
    if (!witness) {
      if (clock.tick()) invalidate();
      if (cabinet && phase.current !== clock.p && lamp.current)
        lamp.current.shadow.needsUpdate = true;
      phase.current = clock.p;
      rig.move(clock.pose, clock.seconds);
    }
    if (ghost && body.current && section.current) {
      body.current.visible = true;
      section.current.visible = false;
      rig.root.visible = rig.witness.visible = false;
    }
  }, -3);
  useFrame(() => {
    if (!body.current || !section.current || !backdrop.current || !base.current)
      return;
    camera.updateMatrixWorld();
    if (ghost) {
      glaze.draw(gl, scene, camera);
      body.current.visible = false;
      section.current.visible = true;
      rig.root.visible = !witness;
      rig.witness.visible = witness;
    }
    backdrop.current.visible = false;
    base.current.visible = false;
    rig.ao.draw(gl, scene, camera, width, height, !cabinet);
    backdrop.current.visible = ghost;
    base.current.visible = !cabinet && !ghost && !witness;
    filter.draw(gl, scene, camera);
    frames.current++;
    api.after?.(gl.info.render.calls, gl.info.render.triangles);
    if (!witness && labels) labelsAt(api, view, clock, camera, width, height);
    api.rendered?.(performance.now());
  }, 1);
  return (
    <>
      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping={false}
        minPolarAngle={0.001}
        maxPolarAngle={cabinet ? Math.PI / 2 - 0.012 : 2.71}
        touches={gestures}
      />
      <group ref={body} visible={cabinet}>
        <Studio
          active={cabinet || ghost}
          camera={camera}
          room={false}
          open
          exposed={exposed}
          covered={false}
        />
      </group>
      <primitive object={rig.root} visible={!witness} />
      <primitive object={rig.witness} visible={witness && !cabinet} />
      <group ref={section} visible={!cabinet}>
        <mesh
          ref={backdrop}
          material={glaze.overlay}
          renderOrder={-100}
          frustumCulled={false}
          visible={ghost}
        >
          <planeGeometry args={[2, 2]} />
        </mesh>
        <primitive object={centre} />
        <primitive object={rig.guides} visible={!ghost} />
        <primitive object={rig.anchorsOnly} visible={!ghost && !witness} />
        <directionalLight
          ref={sun}
          target={centre}
          position={[0.41, 1.58, 0.81]}
          color="#fff4e0"
          intensity={2.14}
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
          intensity={0.73}
          color="#e2efff"
          target={centre}
          position={[-0.64, 1.1, 0.07]}
        />
        <hemisphereLight args={["#fffef3", "#c29c71", 0.51]} />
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
