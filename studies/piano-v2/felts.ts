import { course, tangent, x } from "../grand-key/motion";

// All three finishes retain the same 2.8.3 C stringing. Samples are in
// millimetres in the local impact frame, independent of the current pose.
export type FeltLook = "A" | "B" | "C";
export const feltIndex = { A: 0, B: 1, C: 2 } as const;

const center = 312;
const top = tangent - 15.35;

// Roll the pressed strip along the arch. On the sawn cheek the press lines
// follow nested arches. On the crown they follow the wrap, without a UV
// discontinuity at the apex. No displacement or permanent grooves.
const pressed = /* glsl */ `
  vec2 section = stockPoint.zy - vec2(${center}.,${top.toFixed(5)});
  float shoulder = max(0.,-section.y);
  float crownY = max(.001,section.y);
  float radius = length(vec2(section.x,crownY)) * (1. + .00080*shoulder*shoulder);
  float along = 15.35*atan(section.x,crownY)+sign(section.x)*shoulder;
  float lateral = stockPoint.x - (${x.toFixed(6)});
  float side = smoothstep(4.81,5.17,abs(lateral));
  float across = lateral + sign(lateral)*side*(15.35-radius);
  vec2 rolled = vec2(along,across);
  vec4 lock = fleck(rolled*vec2(.41,.69));
  vec2 napUV = rolled + .22*lock.rb + .053*tufts.gb;
  vec4 crease = fleck(napUV*vec2(.33,4.65));
  vec4 press = texture2D(carding,napUV*vec2(.044,.109),.21)-.5;
  float layer = side*(.182*crease.g + .068*crease.r + .089*lock.r);
  float flecks = .91*press.r+.38*fluff.r+.148*cut.g+.157*tufts.b;
  pile = layer + flecks;
  slopeUV = rolled;
  slopeHint = .21*press.gb+.082*fluff.gb+.033*crease.ga;
  // Three very shallow witness marks. Distance is perpendicular to each
  // neutral wire, including the oblique bearing of the real model.
  float offset = abs(lateral - section.x * ${course.slope.toFixed(8)});
  float lane = min(offset,abs(offset-${course.voices[2].dx.toFixed(6)}))*${(1 / Math.hypot(1, course.slope)).toFixed(8)};
  float spread = .38 + min(1.,fwidth(lane))*.33;
  float trace = exp(-lane*lane/(spread*spread)-section.x*section.x*.068)*
    smoothstep(13.45,14.95,section.y)*(1.-side);
  float plug = side * (1.-smoothstep(8.54,10.36,radius));
  vec3 colour = mix(vec3(.74,.672,.61),vec3(1.006,.962,.896),smoothstep(835.,882.,stockPoint.y));
  colour *= mix(vec3(1.),vec3(.937,.856,.802),plug);
  colour *= mix(vec3(1.),vec3(.542,.49,.385),trace*(.95+.318*lock.a));
  diffuseColor.rgb = matBase * colour * max(.51, .993+pile*(1.-trace*.46));
  slopeHint *= 1.-.56*trace;
  tooth = .111*pile-.109*trace;
`;

// The two softer pads are keyed to the damper head. The more open staple
// is gently directional from the glued shoulder towards the notched toes.
export const softPad = /* glsl */ `
  vec3 pad = stockPoint - vec3(${course.at(281).toFixed(6)},${course.level}.,281.);
  // Along the oblique unison, keep comparable sampling rates on the
  // broad side, the two end faces and the V-shaped seats underneath.
  vec2 axis = normalize(vec2(${course.slope.toFixed(8)},1.));
  float along = dot(pad.xz,axis);
  float across = dot(pad.xz,vec2(axis.y,-axis.x));
  vec2 staple = vec2(along+.94*across,pad.y+.31*across);
  vec4 tufts = fleck(staple*vec2(.91,1.04));
  vec4 cut = fleck(staple*vec2(4.42,6.21)+.40*tufts.gb);
  vec4 yarn = texture2D(carding,(staple+tufts.rg*.11+cut.ra*.019)/16.,.48)-.5;
  vec4 bunch = fleck(staple*vec2(.72,.31));
  vec2 flow = staple + bunch.ga*.34 + cut.rg*.075;
  vec4 comb = texture2D(carding,flow*vec2(.098,.036),.46)-.5;
  vec4 curl = texture2D(carding,mat2(.72,-.70,.70,.72)*flow/22.,.43)-.5;
  float toe = 1.-smoothstep(.85,5.4,pad.y);
  float seam = smoothstep(6.7,10.6,pad.y+.21*bunch.r);
  float pile = .20*bunch.a+.185*tufts.r+.23*cut.b+.87*comb.r+.79*curl.r+.26*yarn.r;
  vec3 woolTint = vec3(1.046,1.337,1.955)*(.992-.105*toe);
  if (feltStudy>1.5) {
    // The compressed lips stay within the existing solid. Lift the nap
    // on the two exposed cuts, softly enough to keep the feet separate.
    float border = min(4.75-abs(across),8.9-abs(abs(along)-10.4));
    float lip = 1.-smoothstep(-.05,1.18,border+.21*comb.a);
    woolTint *= .989+.105*lip-.093*smoothstep(-3.,-1.6,-abs(along));
    pile += (.218*comb.b+.224*curl.g)*lip;
  }
  woolTint *= mix(vec3(1.),vec3(.71,.557,.501),seam*seam);
  diffuseColor.rgb *= woolTint * max(.42,.994+pile);
  vec2 slopeUV = staple;
  vec2 slopeHint = .35*comb.gb+.22*curl.gb+.154*yarn.gb+.067*bunch.rg;
  float tooth = .135*pile+.061;
`;

const dyed = /* glsl */ `
  vec4 binding = fleck(face*vec2(.49,1.4));
  diffuseColor.rgb *= vec3(.756,1.57,.82)*(.978+.16*binding.b);
  slopeHint *= .77;
`;

// Expand just the two materials on the two receivers. The pilot roller
// shares a batch with the hammer wool but has its own leather and plug.
export function wrapFinish(kind: string, part: string, witness: string) {
  if (
    (kind !== "felt" && kind !== "wool") ||
    (part !== "hammer" && part !== "damper")
  )
    return witness;
  if (part === "damper" && kind === "wool") return witness;
  const finish = kind === "felt" ? dyed : pressed;
  return `vec3 matBase=diffuseColor.rgb;
    ${witness}
    if(feltStudy>.5 ${part === "hammer" ? "&& stockPoint.z<342." : ""}){
      ${finish}
    }`;
}
