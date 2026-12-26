import { Vector4 } from "three";
import {
  balance,
  capstan,
  centre,
  course,
  jackRadius,
  knuckle,
  repetition,
  restAngle,
  rollerRadius,
  shift,
  sub,
  turn,
  wippen,
  x,
} from "../grand-key/motion";
import type { Pose } from "./regulation";

// Small occluders hidden behind the near cheek are missing from the
// depth map. Use the actual moving contact centres in each receiver's
// local frame. These are visibility estimates, never forces or offsets.
export function seats() {
  const uniforms = {
    capAndTip: { value: new Vector4() },
    rollInFork: { value: new Vector4() },
    headAndLift: { value: new Vector4() },
  };

  return {
    uniforms,
    update(p: Pose) {
      // The repeat rig freezes string phase even as the head and fork move.
      // Pedal-only lift also changes the seats without changing key phase.
      const cap = turn(turn(capstan, balance, p.key), wippen, -p.wippen);
      const tip = turn(p.tip, centre, -p.hammer);
      const roller = shift(
        repetition,
        sub(turn(p.roller, p.repetition, -p.forkAngle), p.repetition),
      );
      const angle = p.hammer - p.forkAngle;
      uniforms.capAndTip.value.set(...cap, ...tip);
      uniforms.rollInFork.value.set(
        ...roller,
        Math.sin(angle),
        Math.cos(angle),
      );
      uniforms.headAndLift.value.set(
        Math.sin(p.hammer),
        Math.cos(p.hammer),
        p.lifter,
        p.gap,
      );
    },
  };
}
export type Seats = ReturnType<typeof seats>["uniforms"];
export const seatUniforms = /*glsl*/ `
 uniform vec4 capAndTip,rollInFork,headAndLift;
`;
const centreLine = x.toFixed(5);
const roll = turn(knuckle, centre, -restAngle);
const line = /*glsl*/ `
 float u=abs(stockPoint.x - (${centreLine}));
`;
// The occlusion tends continuously to zero as the parts separate.
// Signed clearance in mm. The small second lobe softens the penumbra.
const shade = /*glsl*/ `
 float gapMm=max(0.,surfaceGap);
 outgoingLight*=1.-.49*exp(-3.59*gapMm)-.178*exp(-.81*gapMm);
`;
const socket =
  line +
  /*glsl*/ `
 vec2 r=stockPoint.zy-vec2(${roll[0].toFixed(6)},${roll[1].toFixed(6)});
 float height=rollInFork.y-${(repetition[1] + 2.25).toFixed(4)}+dot(r,rollInFork.zw);
 float pallet=length(max(vec2(abs(u-3.86)-1.05,height),vec2(0.)));
 float fly=length(max(vec2(u-2.48,distance(stockPoint.zy,capAndTip.zw)-${jackRadius.toFixed(5)}),vec2(0.)));
 float surfaceGap=min(pallet,fly);
` +
  shade;
const pallet = /*glsl*/ `
 float surfaceGap=distance(stockPoint.zy,rollInFork.xy)-${rollerRadius.toFixed(5)};
${shade}`;
const heel =
  line +
  /*glsl*/ `
 float surfaceGap=length(vec3(stockPoint.zy-capAndTip.xy,u))-3.;
` +
  shade;
// Straight speaking lengths between the agraffe and bridge. Use the
// neutral wire axis. At both ends of a vibrating stroke the unison is
// motionless, which is exactly when submillimetre shadowing is visible.
const wire = /*glsl*/ `
 float off=abs(stockPoint.x - (${centreLine})-(zy.x-312.)*${course.slope.toFixed(8)});
 float lateral=min(off,abs(off-${course.voices[2].dx.toFixed(6)}))*${(1 / Math.hypot(1, course.slope)).toFixed(8)};
 float surfaceGap=length(vec2(lateral,zy.y-${course.level.toFixed(5)}))-${course.r.toFixed(6)};
${shade}`;
const damper = /*glsl*/ `
 vec2 zy=stockPoint.zy+vec2(0.,headAndLift.z);
${wire}`;
const crown = /*glsl*/ `
 if(headAndLift.w<9.){
 const vec2 pivot=vec2(${centre[0].toFixed(4)},${centre[1].toFixed(4)});
 float c=headAndLift.y;
 float s=headAndLift.x;
 vec2 zy=pivot+mat2(c,s,-s,c)*(stockPoint.zy-pivot);
 ${wire}
 }
`;
export function seatLight(kind: string, part: string) {
  let visibility = "";
  if (part === "hammer" && kind === "bassCut") visibility = socket;
  if (part === "fork" && kind === "leather") visibility = pallet;
  if (kind === "wool") {
    if (part === "damper") visibility = damper;
    if (part === "hammer") visibility = crown;
    if (part === "lever") visibility = heel;
  }
  return visibility ? `if(nearPass){${visibility}}` : "";
}
