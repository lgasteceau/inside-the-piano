"use client";

import { useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, Quaternion, Shape, SphereGeometry, Vector3, type Group } from "three";
import { usePianoStore } from "../store/usePianoStore";
import { ACTION_PHASE, computeActionState, phaseDuringRepeat } from "../lib/mechanics/kinematics";
import { stringCount, type CameraPreset, type InstrumentType, type PartId } from "../types/piano";
import { MATERIALS, type MaterialName } from "./model-materials";
import { partForInstrument, partObjectName, partVisible } from "./piano-view";
import { useScenePick } from "./use-scene-pick";

type Triple = [number, number, number];
const crown = new Shape()
  .moveTo(-0.15, 0.114)
  .bezierCurveTo(-0.171, 0.188, -0.105, 0.251, -0.047, 0.28)
  .bezierCurveTo(-0.016, 0.301, 0.018, 0.301, 0.049, 0.278)
  .bezierCurveTo(0.113, 0.244, 0.169, 0.18, 0.148, 0.114)
  .lineTo(-0.15, 0.114);
const underfelt = new Shape()
  .moveTo(-0.103, 0.071)
  .quadraticCurveTo(-0.14, 0.083, -0.15, 0.12)
  .lineTo(0.148, 0.12)
  .quadraticCurveTo(0.138, 0.083, 0.102, 0.071)
  .lineTo(-0.103, 0.071);
const molding = new Shape()
  .moveTo(-0.077, -0.042)
  .quadraticCurveTo(-0.115, 0.012, -0.104, 0.08)
  .lineTo(0.103, 0.08)
  .quadraticCurveTo(0.111, 0.012, 0.078, -0.042)
  .lineTo(-0.077, -0.042);

function hammerLayer(profile: Shape, width: number) {
  return new ExtrudeGeometry(profile, {
    depth: width, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006,
    bevelSegments: 2, curveSegments: 10,
  }).translate(0, 0, -width / 2).rotateY(Math.PI / 2);
}

const GEOMETRY = {
  box: new BoxGeometry(),
  round: new SphereGeometry(0.5, 18, 12),
  rod: new CylinderGeometry(0.5, 0.5, 1, 12),
  hammerCrown: hammerLayer(crown, 0.30),
  hammerUnderfelt: hammerLayer(underfelt, 0.295),
  hammerMolding: hammerLayer(molding, 0.26),
};
const LANES = [-0.66, 0, 0.66];
const neighboringKeys = [-1.32, -0.99, -0.66, -0.33, 0, 0.33, 0.66, 0.99, 1.32];
const pinRotation: Triple = [0, 0, Math.PI / 2];
const vertical = new Vector3(0, 1, 0);
const GRAND_STRINGS = { rear: -2.51, front: -0.34 };
const UNIT: Triple = [1, 1, 1];

function ShapeMesh({ at, size, material, rotation, quaternion, shape = "box", highlight = false, ghost = false }: {
  at: Triple; size: Triple; material: MaterialName; rotation?: Triple; quaternion?: Quaternion; shape?: keyof typeof GEOMETRY;
  highlight?: boolean; ghost?: boolean;
}) {
  return (
    <mesh geometry={GEOMETRY[shape]} position={at} scale={size} rotation={rotation} quaternion={quaternion} castShadow={!ghost} receiveShadow>
      <meshStandardMaterial
        {...MATERIALS[material]}
        emissive={highlight ? "#9b4c2b" : "#000000"}
        emissiveIntensity={highlight ? 0.48 : 0}
        transparent={ghost}
        opacity={ghost ? 0.19 : 1}
        depthWrite={!ghost}
      />
    </mesh>
  );
}

function Part({ id, visible, context = false, children }: { id: PartId; visible: boolean; context?: boolean; children: ReactNode }) {
  const pick = useScenePick(visible ? () => usePianoStore.getState().selectPart(id) : undefined);
  if (!visible) return context ? <group>{children}</group> : null;
  return (
    <group name={partObjectName(id)} {...pick}
      onPointerOver={(event) => {
        event.stopPropagation();
        usePianoStore.getState().hoverPart(id);
      }}
      onPointerOut={() => {
        const state = usePianoStore.getState();
        if (state.hoveredPartId === id) state.hoverPart(null);
      }}
    >
      {children}
    </group>
  );
}

export function PianoModel({ instrument, preset }: { instrument: InstrumentType; preset: CameraPreset }) {
  const grand = instrument === "grand";
  const chapter = usePianoStore((state) => state.chapter);
  const note = usePianoStore((state) => state.note);
  const selection = usePianoStore((state) => state.selectedPartId);
  const hover = usePianoStore((state) => state.hoveredPartId);
  const cutaway = usePianoStore((state) => state.cutawayMode);
  const key = useRef<Group>(null);
  const action = useRef<Group>(null);
  const jack = useRef<Group>(null);
  const hammer = useRef<Group>(null);
  const damper = useRef<Group>(null);
  const repetition = useRef<Group>(null);
  const bridle = useRef<Group>(null);
  const strings = useRef<Group>(null);
  const sympathetic = useRef<Group>(null);
  const neighboringDampers = useRef<Group>(null);
  const vibration = useRef({ phase: 0, strikeTime: -Infinity });
  const shifting = useRef<Group>(null);
  const stringY = 2.30;
  const stringZ = -1.67;
  const hammerPivot: Triple = grand ? [0, 1.24, 0.04] : [0, 1.12, -0.83];
  const actionY = grand ? 0.69 : 0.72;
  const damperY = grand ? stringY + 0.04 : 2.83;
  const visible = (id: PartId) => partVisible({ chapter, note }, id, instrument);
  const highlighted = (id: PartId) => partForInstrument(selection, instrument) === id
    || partForInstrument(hover, instrument) === id;
  const numberOfStrings = stringCount(note);
  const bass = note < 54;
  const spring = useMemo(() => new CatmullRomCurve3(Array.from({ length: 41 }, (_, index) => {
    const angle = 2 * Math.PI * index / 8;
    return new Vector3(Math.cos(angle) * 0.045, index * 0.009, Math.sin(angle) * 0.045);
  })), []);

  useFrame(({ clock, invalidate }) => {
    const state = usePianoStore.getState();
    const phase = phaseDuringRepeat(state.phase, state.repeatFrom, instrument);
    const pose = computeActionState(phase, instrument, state.pedals, state.chapter, state.preferences.amplified);
    if (shifting.current) shifting.current.position.x = pose.unaCordaShift;
    if (key.current) key.current.rotation.x = pose.keyAngle;
    if (action.current) {
      action.current.rotation.x = pose.actionAngle;
      action.current.position.y = actionY + pose.actionLift;
    }
    if (jack.current) jack.current.rotation.x = pose.jackAngle;
    if (hammer.current) hammer.current.rotation.x = (grand ? 1 : -1) * (pose.hammerAngle + pose.hammerRestOffset + pose.softHammerOffset);
    if (damper.current) {
      damper.current.position.y = damperY + (grand ? pose.damperLift : 0);
      damper.current.position.z = grand ? -0.61 : stringZ + pose.damperLift;
      damper.current.rotation.x = grand ? 0 : pose.damperAngle * 0.45;
    }
    if (repetition.current) repetition.current.rotation.x = pose.repetitionAngle;
    if (bridle.current) bridle.current.scale.y = 1 + pose.bridleTravel;
    if (neighboringDampers.current) {
      const lift = state.pedals.sustain ? pose.damperLift : 0;
      neighboringDampers.current.position.y = grand ? lift : 0;
      neighboringDampers.current.position.z = grand ? 0 : lift;
    }
    const now = clock.elapsedTime;
    const previous = vibration.current;
    if (previous.phase < ACTION_PHASE.strike && phase >= ACTION_PHASE.strike && phase < 0.93) {
      previous.strikeTime = now;
    }
    if (phase < ACTION_PHASE.strike || (!pose.damperOpen && note < 89)) previous.strikeTime = -Infinity;
    previous.phase = phase;
    const elapsed = now - previous.strikeTime;
    const ringing = elapsed < 1.8;
    const motion = ringing ? Math.sin(elapsed * 60) * 0.023 * Math.exp(-elapsed * 2.4) : 0;
    if (strings.current) strings.current.position.x = motion;
    if (sympathetic.current) sympathetic.current.position.x = state.pedals.sustain ? motion * 0.4 : 0;
    if (ringing) invalidate();
  });

  return (
    <>
      <ShapeMesh at={[0, 0.23, 0.58]} size={[3.2, 0.20, 2.92]} material="case" />
      <ShapeMesh at={[0, 0.35, 1.93]} size={[3.2, 0.11, 0.23]} material="mapleDark" />
      <ShapeMesh at={[0, 0.46, 0.63]} size={[3.05, 0.18, 0.13]} material="mapleDark" />
      <ShapeMesh at={[0, grand ? 0.92 : 1.09, grand ? -0.03 : -0.81]} size={[3, 0.19, 0.17]} material="case" />
      {[-1.52, 1.52].map((x) => (
        <group key={x}>
          <ShapeMesh at={[x, 0.52, 1.23]} size={[0.19, 0.30, 1.65]} material="case" />
          <ShapeMesh at={[x, grand ? 1.89 : 1.86, grand ? -1.32 : -1.93]} size={grand ? [0.19, 0.35, 2.65] : [0.20, 3.3, 0.32]} material="case" />
        </group>
      ))}
      <ShapeMesh at={[0, grand ? 1.92 : 3.43, grand ? -2.57 : -1.93]} size={[3.15, 0.29, 0.23]} material="case" />

      {!cutaway && preset !== "profile" && <ActionBracing grand={grand} hammerPivot={hammerPivot} />}

      {!cutaway && <ShapeMesh at={[0, grand ? 2.75 : 2.26, grand ? -1.18 : -0.39]}
        size={grand ? [3.23, 0.12, 2.63] : [3.13, 2.0, 0.11]} material="case" ghost />}

      <group ref={shifting}>
        <Part id="key" visible={visible("key")} context={chapter === 2}>
          {neighboringKeys.filter((x) => x !== 0).map((x) => (
            <ShapeMesh key={x} at={[x, 0.55, 1.32]} size={[0.306, 0.115, 1.24]} material="ivory" />
          ))}
          {[-1.15, -0.82, -0.16, 0.17, 0.50, 1.16].map((x) => (
            <ShapeMesh key={x} at={[x, 0.65, 1.05]} size={[0.16, 0.13, 0.72]} material="ebony" />
          ))}
          <group ref={key} position={[0, 0.54, 0.66]}>
            <ShapeMesh at={[0, 0, 0.1]} size={[0.306, 0.16, 2.37]} material="maple" highlight={highlighted("key")} />
            <ShapeMesh at={[0, 0.067, 0.66]} size={[0.306, 0.075, 1.24]} material="ivory" highlight={highlighted("key")} />
            <ShapeMesh at={[0, 0.09, -0.91]} size={[0.11, 0.12, 0.11]} material="brass" shape="round" />
          </group>
        </Part>

        <group ref={action} position={[0, actionY, grand ? 0.12 : -0.31]}>
          <Part id="action" visible={visible("action")}>
            <ShapeMesh at={[0, 0.07, -0.18]} size={[0.23, 0.15, 0.92]} material="maple" rotation={[-0.09, 0, 0]} highlight={highlighted("action")} />
            <ShapeMesh at={[0, 0.17, -0.53]} size={[0.25, 0.22, 0.19]} material="mapleDark" highlight={highlighted("action")} />
            <ShapeMesh at={[0, 0.19, 0.12]} size={[0.31, 0.095, 0.095]} rotation={pinRotation} material="brass" shape="rod" />
          </Part>
          <Part id="jack" visible={visible("jack")}>
            <group ref={jack} position={[0, 0.13, -0.37]}>
              <ShapeMesh at={[0, 0.17, 0]} size={[0.13, 0.39, 0.12]} material="mapleDark" rotation={[0.15, 0, 0]} highlight={highlighted("jack")} />
              <ShapeMesh at={[0, 0.02, 0.12]} size={[0.13, 0.095, 0.27]} material="mapleDark" highlight={highlighted("jack")} />
            </group>
          </Part>
          <Part id="repetition-lever" visible={visible("repetition-lever")}>
            <group ref={repetition} position={[0, 0.39, -0.05]}>
              <ShapeMesh at={[0, 0, -0.19]} size={[0.21, 0.07, 0.63]} material="maple" highlight={highlighted("repetition-lever")} />
              <ShapeMesh at={[0, 0.04, -0.45]} size={[0.19, 0.05, 0.12]} material="redFelt" highlight={highlighted("repetition-lever")} />
            </group>
          </Part>
        </group>

        <Part id="hammer" visible={visible("hammer")}>
          {preset !== "profile" && LANES.filter((lane) => lane !== 0).map((lane) => (
            <group key={lane} position={[lane, hammerPivot[1], hammerPivot[2]]} rotation={[grand ? 0.15 : -0.15, 0, 0]}>
              <HammerShape grand={grand} highlight={false} />
            </group>
          ))}
          <group ref={hammer} position={hammerPivot}>
            <HammerShape grand={grand} highlight={highlighted("hammer")} />
          </group>
        </Part>

        <Part id="bridle-strap" visible={visible("bridle-strap")}>
          <group ref={bridle} position={[-0.12, 0.96, -0.60]} rotation={[0.36, 0, 0]}>
            <ShapeMesh at={[0, 0.15, 0]} size={[0.075, 0.39, 0.036]} material="redFelt" highlight={highlighted("bridle-strap")} />
          </group>
        </Part>
        <Part id="return-spring" visible={visible("return-spring")}>
          <mesh position={[0.18, 0.91, -0.74]} rotation={[0.28, 0, 0]} castShadow>
            <tubeGeometry args={[spring, 40, 0.009, 6, false]} />
            <meshStandardMaterial {...MATERIALS.brass} emissive={highlighted("return-spring") ? "#74421a" : "#000000"} />
          </mesh>
        </Part>
      </group>

      <Part id="soundboard" visible={visible("soundboard")}>
        <group position={[0, grand ? 1.79 : 1.81, grand ? -1.39 : -1.98]}>
          <ShapeMesh at={[0, 0, 0]} size={grand ? [2.83, 0.13, 2.29] : [2.83, 3.05, 0.14]} material="spruce" highlight={highlighted("soundboard")} />
          {Array.from({ length: 11 }, (_, i) => (i - 5) * 0.25).map((x) => (
            <ShapeMesh key={x} at={[x, grand ? 0.068 : 0, grand ? 0 : 0.073]}
              size={grand ? [0.012, 0.006, 2.265] : [0.012, 3.02, 0.006]} material="spruceGrain" />
          ))}
        </group>
      </Part>
      <Part id="bridge" visible={visible("bridge")}>
        <ShapeMesh at={[0, grand ? stringY - 0.195 : 1.04, grand ? -1.83 : -1.82]} size={grand ? [2.75, 0.37, 0.15] : [2.75, 0.17, 0.27]}
          material="mapleDark" rotation={grand ? [0, 0.12, 0] : [0, 0, 0.15]} highlight={highlighted("bridge")} />
      </Part>

      <Part id="strings" visible={visible("strings")}>
        <ShapeMesh at={[0, grand ? stringY : 3.24, grand ? GRAND_STRINGS.rear : stringZ]} size={grand ? [2.86, 0.10, 0.12] : [2.86, 0.10, 0.16]} material="brass" />
        {grand && <ShapeMesh at={[0, stringY - 0.045, GRAND_STRINGS.front]} size={[2.86, 0.08, 0.12]} material="brass" />}
        <group ref={strings}>
          {Array.from({ length: numberOfStrings }, (_, index) => (index - (numberOfStrings - 1) / 2) * 0.125).map((x) => (
            <StringMesh key={x} x={x}
              grand={grand} stringY={stringY} stringZ={stringZ} bass={bass} single={numberOfStrings === 1}
              highlight={highlighted("strings")} />
          ))}
        </group>
        <group ref={sympathetic}>
          {[-0.725, -0.595, 0.595, 0.725].map((x) => (
            <StringMesh key={x} x={x} grand={grand} stringY={stringY} stringZ={stringZ} neighbor />
          ))}
        </group>
        <mesh position={[0, grand ? stringY : 1.88, grand ? (GRAND_STRINGS.rear + GRAND_STRINGS.front) / 2 : stringZ]} scale={grand ? [0.42, 0.16, GRAND_STRINGS.front - GRAND_STRINGS.rear] : [0.42, 2.50, 0.16]} geometry={GEOMETRY.box}>
          <meshBasicMaterial visible={false} />
        </mesh>
      </Part>

      <Part id="damper" visible={visible("damper")}>
        {chapter === 3 && <group ref={neighboringDampers}>
          {[-0.66, 0.66].map((x) => <ShapeMesh key={x} at={[x, damperY, grand ? -0.61 : stringZ + 0.06]}
            size={[0.32, 0.13, 0.22]} material="whiteFelt" highlight={highlighted("damper")} />)}
        </group>}
        <group ref={damper} position={[0, damperY, grand ? -0.61 : stringZ]}>
          <ShapeMesh at={[0, grand ? 0.025 : -0.03, grand ? 0 : 0.045]} size={[0.42, 0.13, 0.24]} material="whiteFelt" highlight={highlighted("damper")} />
          <ShapeMesh at={[0, grand ? 0.11 : -0.03, grand ? 0 : 0.16]} size={[0.44, 0.08, 0.10]} material="mapleDark" highlight={highlighted("damper")} />
          <ShapeMesh at={[0, grand ? 0 : -0.32, grand ? 0.10 : 0.21]} size={[0.033, 0.57, 0.033]} material="steel" shape="rod" />
        </group>
      </Part>
    </>
  );
}

function StringMesh({ x, grand, stringY, stringZ, bass = false, single = false, neighbor = false, highlight = false }: {
  x: number; grand: boolean; stringY: number; stringZ: number;
  bass?: boolean; single?: boolean; neighbor?: boolean; highlight?: boolean;
}) {
  const diameter = bass ? (single ? 0.062 : 0.043) : 0.025;
  const length = grand ? GRAND_STRINGS.front - GRAND_STRINGS.rear : bass || neighbor ? 2.68 : 2.32;
  // A cylinder runs along its local Y axis. Rotate the grand's strings into world Z, perpendicular to the row of keys.
  return <ShapeMesh at={[x, grand ? stringY : 3.20 - length / 2, grand ? GRAND_STRINGS.rear + length / 2 : stringZ]}
    size={[diameter, length, diameter]} rotation={grand ? [Math.PI / 2, 0, 0] : undefined}
    material={bass ? "copper" : "steel"} shape="rod" highlight={highlight} />;
}

function HammerShape({ grand, highlight }: { grand: boolean; highlight: boolean }) {
  return (
    <>
      <ShapeMesh at={[0, 0, 0]} size={[0.33, 0.23, 0.26]} material="mapleDark" shape="round" highlight={highlight} />
      <ShapeMesh at={[0, 0, 0]} size={[0.38, 0.09, 0.09]} material="brass" rotation={pinRotation} shape="rod" />
      <ShapeMesh at={[0, grand ? 0.035 : 0.58, grand ? -0.69 : 0.03]} size={grand ? [0.079, 0.075, 1.40] : [0.079, 1.18, 0.075]} material="maple" highlight={highlight} />
      {grand ? (
        <group position={[0, 0, -1.39]}>
          <ShapeMesh at={[0, 0, 0]} size={UNIT} material="maple" shape="hammerMolding" highlight={highlight} />
          <ShapeMesh at={[0, 0, 0]} size={UNIT} material="redFelt" shape="hammerUnderfelt" highlight={highlight} />
          <ShapeMesh at={[0, 0, 0]} size={UNIT} material="whiteFelt" shape="hammerCrown" highlight={highlight} />
        </group>
      ) : (
        <>
          <ShapeMesh at={[0, 1.10, 0]} size={[0.30, 0.28, 0.25]} material="redFelt" shape="round" highlight={highlight} />
          <ShapeMesh at={[0, 1.12, -0.045]} size={[0.31, 0.27, 0.27]} material="whiteFelt" shape="round" highlight={highlight} />
        </>
      )}
    </>
  );
}

function Brace({ from, to, width }: { from: Triple; to: Triple; width: number }) {
  const start = new Vector3(...from);
  const end = new Vector3(...to);
  const direction = end.clone().sub(start);
  const quaternion = new Quaternion().setFromUnitVectors(vertical, direction.clone().normalize());
  return <ShapeMesh at={start.lerp(end, 0.5).toArray()} size={[width, direction.length() + 0.08, width]}
    quaternion={quaternion} material="structure" />;
}

function ActionBracing({ grand, hammerPivot }: { grand: boolean; hammerPivot: Triple }) {
  // The starting view looks from positive X. Keep the bracing in the far cheek.
  const heel: Triple = [-1.47, 0.28, -0.72];
  const rim: Triple = grand ? [-1.47, 1.98, -2.51] : [-1.47, 3.27, -1.93];
  const pin: Triple = [-1.47, hammerPivot[1] - 0.07, hammerPivot[2]];
  const heelRear: Triple = grand ? heel : [-1.47, 0.3, -1.93];

  return (
    <group name="action-bracing">
      {!grand && <Brace from={heel} to={heelRear} width={0.17} />}
      <Brace from={heelRear} to={rim} width={0.19} />
      <Brace from={heel} to={pin} width={0.16} />
      <Brace from={pin} to={grand ? [-1.47, 1.75, -1.2] : [-1.47, pin[1], -1.93]} width={0.14} />
      <ShapeMesh at={[0, pin[1], pin[2]]} size={[2.99, 0.14, 0.14]} material="structure" />
    </group>
  );
}
