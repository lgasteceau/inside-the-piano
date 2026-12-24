import { BufferAttribute, Vector4 } from "three";
import { Workshop } from "../grand-d/workshop";

// Preserve the grain direction of the sawn pieces through Workshop's
// material merge. Do not decide which piece a pixel belongs to from a
// plane through the joint. The post and its beam overlap in a mortise.
const cut = { along: 0, post: 1, head: 2, plug: 3, heel: 4 } as const;
export class Mill extends Workshop {
  current: keyof typeof cut = "along";
  override place(...args: Parameters<Workshop["place"]>) {
    if (args[0] === "maple") {
      // Only the hammer and the wippen use this workshop. Their wooden
      // pieces are singles. Leave shared jigs for other finishes alone.
      const blank = args[1].clone();
      const tag = new Uint8Array(blank.getAttribute("position").count).fill(
        cut[this.current],
      );
      blank.setAttribute("timberCut", new BufferAttribute(tag, 1));
      args[1] = blank;
    }
    super.place(...args);
  }
}
export function across(
  w: Workshop,
  direction: keyof typeof cut,
  build: () => void,
) {
  if (!(w instanceof Mill)) return build();
  const prev = w.current;
  w.current = direction;
  try {
    build();
  } finally {
    w.current = prev;
  }
}

// Offset of the growth centre in a rough-sawn billet, run-out of the
// grain, cut along the billet. Dimensions in millimetres. Separate stocks
// stop the grain continuing straight through a mortise into another part.
const boards: Record<string, [number, number, number, number]> = {
  hammer: [-12, 166, 0.014, 38.2],
  jack: [32, 205, -0.019, 254.7],
  lever: [-23, 187, 0.022, 147.2],
  fork: [60, 172, -0.008, 81.7],
  lift: [41, 212, 0.007, 311.4],
  rails: [-62, 233, 0.016, 128.8],
  stand: [75, 204, -0.01, 449.1],
  frame: [-47, 279, 0.015, 134.1],
  key: [28, 169, 0.004, 226.98],
  support: [-71, 178, -0.024, 14.4],
};
export function billet(component: string) {
  const [dx, dy, slope, offset] = boards[component] ?? [47, 176, 0.017, 84];
  return new Vector4(dx, dy, slope, offset);
}

// Keep the rings and pores continuous across each edge. At the end of
// the fibre, show the cross section, not a row of elongated streaks.
export const timber = /*glsl*/ `
  vec2 slice=p.xy+cutStock.xy;
  float radius=length(slice);
  float run=p.z+cutStock.w;
  vec4 swell=fleck(vec2(run*.027,radius*.124));
  float fall=radius+cutStock.z*run+.68*swell.x;
  vec4 drift=fleck(vec2(run*.081,fall*.51));
  vec4 wrinkles=fleck(vec2(.219*run+slice.x*.021,fall*1.04));
  float bed=fall+.106*drift.b+.084*wrinkles.r;
  vec2 face=vec2(run+.19*p.x,bed);
  vec2 footprint=fwidth(face);
  // Filter the narrow radial dimension separately from the long vessels.
  // Keep the cambium readable when the finer cut cannot be resolved.
  float gate=1.-smoothstep(.20,.80,footprint.y);
  float nearWood=1.-smoothstep(.012,.091,footprint.y);
  float fibreGain=.38+.62*nearWood;
  float phase=2.094*bed+swell.b*3.86+drift.w*.79;
  float late=pow(max(0.,cos(phase)),5.)*(.92+.83*drift.x)*gate;
  vec3 plane=cross(dFdx(p),dFdy(p));
  float end=smoothstep(.33,.86,abs(plane.z)*inversesqrt(max(1.e-14,dot(plane,plane))));
  vec4 streak=fleck(face*vec2(.37,4.24)+.26*wrinkles.bg);
  vec4 hair=fleck(face*vec2(1.02,9.3));
  vec2 poreAt=vec2(run*1.83+p.x*.47+streak.b*.82,bed*15.3+.67*streak.r);
  vec4 cell=fleck(mix(poreAt,vec2(p.x*11.+cutStock.w,bed*11.),end));
  float fine=1.-smoothstep(.047,.231,footprint.y);
  float pore=smoothstep(.18,.397,cell.r+.15*hair.a)*(.71+.52*wrinkles.a+.35*drift.y)*fine;
  vec4 rays=fleck(vec2(run*.33+.82*p.y,3.9*(p.x-.249*p.y)+drift.z));
  float ray=smoothstep(.103,.395,rays.g+.12*hair.b)*(.124+.163*swell.y)*gate*fibreGain;
  float band=.207*swell.g+.123*drift.r+.066*wrinkles.b+.072*cos(phase-1.42)*gate-.142*late;
  float line=.163*streak.g+(.161*hair.r-.269*pore)*fibreGain;
  float mark=band+line+ray-.11*end;
  diffuseColor.rgb*=max(vec3(.32),vec3(.961,.947,.939)+vec3(.80,1.08,1.38)*mark);
  vec2 slopeUV=vec2(face.x,radius+cutStock.z*p.z);
  vec2 slopeHint=fibreGain*vec2(.018*hair.b+.012*streak.a,
    .099*hair.g+.044*streak.r-.025*late+.049*cell.b);
  float tooth=mark*.084-.082*ray+fibreGain*(.043*hair.a+.132*pore);
`;
