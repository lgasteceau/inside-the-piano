// Interior study. Only these materials receive a second program. Everything
// else, including wires, hammers, the lacquer and mirrors, stays on C.
import { skyShader } from "../grand/visibility";
import type { Finish } from "./surfaces";

const finishes = new Set<Finish>([
  "cast",
  "castRidge",
  "spruce",
  "steel",
  "pinTop",
  "thread",
  "bassBridge",
  "trebleBridge",
  "bassCap",
  "trebleCap",
  "bassCut",
  "trebleCut",
  // Wire contact on the two red strips, never the keyboard felt.
  "bassFelt",
  "trebleFelt",
]);

export const refinable = (f: Finish) => finishes.has(f);

// The depth atlas is single-level with linear comparison. A direction
// behind a face has zero weight. Avoid its projection and lookup. Explicit
// LOD 0 keeps sampling defined across divergent branches on a bevel.
export const interiorSky = skyShader
  .replace(
    "vec3 uv=(skyProjection",
    "if(w==0.)continue;\n   vec3 uv=(skyProjection",
  )
  .replace(
    "texture(skyDepth,vec3(uv.xy,uv.z-.00014))",
    "textureLod(skyDepth,vec3(uv.xy,uv.z-.00014),0.)",
  );

// Project in the moving assembly's own metric frame, before the offsets of
// the exploded view. Workshop batches are in millimetres. Merged vertices
// have already had their instance transforms applied.
export function anchorFinish(
  shader: {
    vertexShader: string;
    fragmentShader: string;
  },
  f: Finish,
) {
  const head = f === "pinTop";
  const plate = f === "cast";
  const declaration = [
    "varying vec3 workshopPoint;",
    head ? "varying vec2 brushAxis;" : "",
    plate ? "varying float portRoll;" : "",
    "",
  ].join("\n");
  shader.vertexShader =
    declaration +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
    ${plate ? "portRoll = 0.;" : ""}
    #ifdef USE_INSTANCING
      workshopPoint = .001 * (instanceMatrix * vec4(transformed,1.)).xyz;
      ${head ? "brushAxis = normalize(instanceMatrix[0].xz);" : ""}
      ${
        plate
          ? `
      // Only the five turned port sections are instanced at Y=0 with
      // absolute workshop heights. Follow the actual 30–48 mm moulding.
      float radius = length(transformed.xz);
      float rim = (1.-step(.01,abs(instanceMatrix[3].y)))*step(840.,transformed.y);
      float crest = smoothstep(871.7,875.7,transformed.y);
      float throat = 1.-smoothstep(30.2,32.,radius);
      float foot = smoothstep(36.8,42.,radius)*(1.-smoothstep(42.,48.2,radius));
      portRoll = rim*(.116*crest-.183*throat-.104*foot);`
          : ""
      }
    #else
      workshopPoint = .001 * transformed;
      ${head ? "brushAxis = vec2(1.,0.);" : ""}
    #endif`,
    );
  shader.fragmentShader = `uniform vec3 interiorParts;\n${declaration}${shader.fragmentShader}`;
}

// The original material is a gold-painted casting. Keep the high-frequency
// fleck under the finish, give the flanks a darker warm return and allow a
// moving, near-white lobe across the rounded crown. Sky and contact belong
// to the same 16-direction visibility field and chart as in the witness.
export const castBase = /* glsl */ `
  diffuseColor.rgb *= vec3(1.,1.086,1.257)*(1.+.118*fleck.y+.095*speck.b);
`;
export const castingNormal = /* glsl */ `
  roughnessFactor = clamp(.294+.10*surfaceNoise+.063*fleck.b,.208,.405);
  normal = normalize(normal+mat3(viewMatrix)*grainNormal*.062);
`;
export const castingLight = /* glsl */ `
  vec3 enamelN = transformNormalByInverseViewMatrix(normal,viewMatrix);
  vec3 enamelV = transformNormalByInverseViewMatrix(normalize(vViewPosition),viewMatrix);
  vec3 enamelR = reflect(-enamelV,enamelN);
  float crown = smoothstep(.17,.976,localN.y);
  float flank = 1.-smoothstep(.01,.70,localN.y);
  float height = smoothstep(.858,.934,P.y);
  // A large diffusing scrim above the strings and a narrower return.
  vec2 spot = localPos.xz + enamelR.xz*1.28;
  vec2 a = (spot-vec2(.41,-.89))*vec2(2.26,1.37);
  vec2 b = (spot-vec2(-.76,-.28))*vec2(3.88,1.25);
  float ceiling = .695*exp(-dot(a,a))+.91*exp(-dot(b,b));
  float gradient = smoothstep(.17,.98,enamelR.y);
  float lip = .31+.69*smoothstep(.04,.44,length(localN.xz));
  float clear = (ceiling+.071*height)*gradient*lip;
  float roll = 1.-clamp(dot(enamelN,enamelV),0.,1.);
  float narrow = exp(-24.*abs(enamelR.x-.34)*abs(enamelR.x-.34));
  clear += (.49*narrow+.22*roll*roll)*smoothstep(-.23,.7,enamelR.y)*lip;
  vec3 shade = mix(vec3(.64,.54,.39),vec3(.994,1.,1.04),crown);
  outgoingLight *= shade*(.904+.015*height)*mix(.79,1.,sky);
  // A flag cuts the reflected softbox obliquely as the rib rises.
  float flagAt = spot.y-.42*spot.x+.62;
  float flag = exp(-12.2*flagAt*flagAt)*height*crown;
  outgoingLight *= 1.-.224*flag;
  outgoingLight += vec3(1.,.941,.712)*clear*(1.-.82*flag)*(.115+.885*sky)*coverage;
  outgoingLight += vec3(.105,.047,.012)*flank*sky*max(.0,-enamelR.y);
  outgoingLight *= 1.+portRoll;
`;

// Both bearing strips are part of the soundboard assembly, even when it
// is isolated. The feet follow the actual curved strips in strings.ts.
// The short contact falloff must end with the wood, not the ideal parabola.
const feet = /* glsl */ `
  vec2 tBridge = (P.x+vec2(.284,.535))/vec2(.393,1.127);
  vec2 limited = clamp(tBridge,-.023,1.023);
  vec2 lineZ = vec2(-.530,-.424)+limited*(vec2(.223,.653)-vec2(.078,.135)*(1.-limited));
  vec2 runout = abs(limited-tBridge)*vec2(.393,1.127);
  vec2 transverse = max(abs(P.z-lineZ)-.016,0.);
  vec2 reach = sqrt(runout*runout+transverse*transverse);
  float foot = min(reach.x,reach.y);
  float seating = (.42*exp(-foot*178.)+.19*exp(-foot*26.))*step(.828,P.y);
`;

// The elongated mip-filtered samples cover growth bands and medullary
// flecks at different scales. Fade individual latewood lines once their
// spacing approaches a pixel. Plank joins follow the fibres.
export const soundboardWood = /* glsl */ `
  vec2 grain = vec2(dot(P.xz,vec2(.996,-.09)),dot(P.xz,vec2(.09,.996)));
  float run = grain.y;
  float sheet = grain.x*9.34+.084*sin(38.*grain.x);
  float plank = floor(sheet);
  float match = sin(17.31*plank+.4);
  vec3 growth = texture2D(grainMap,grain*vec2(.154,.044)).rgb-.5;
  float u = grain.x+.00135*growth.y+.0017*sin(6.7*run+4.*grain.x);
  u += .00068*sin(18.*run+29.*u)+.00013*growth.z;
  vec3 rays = texture2D(grainMap,vec2(u*.88,run*.069)).rgb-.5;
  vec3 fiber = texture2D(grainMap,vec2(u*4.9,run*.256)).rgb-.5;
  float bands = 3300.*u+7.3*sin(92.*u+match)+1.85*sin(384.*u)+.8*rays.y;
  float resolve = 1.-smoothstep(1.15,5.25,fwidth(bands));
  float late = .5+.5*cos(bands);
  late *= late; late *= late; late *= late;
  float season = (.224*late-.045+.036*sin(bands))*resolve;
  float width = max(.0012,.65*fwidth(sheet));
  float joint = abs(fract(sheet+.5)-.5);
  float seam = (1.-smoothstep(0.,width,joint))*min(.19,.0018/width);
  float stria = .18*growth.r+.22*rays.r+.116*fiber.r+
       .037*sin(154.*u+2.*match)+.033*sin(u*439.+1.9*rays.z);
  float cut = .081*match+.048*cos(plank*6.86);
  ${feet}
  diffuseColor.rgb *= vec3(.779,.603,.373)*(1.+stria+cut-season-seam)*(1.-seating);
  diffuseColor.gb *= 1.+vec2(.43,.88)*(cut+.45*stria-.61*season);
`;
// A shallow coat over the fibres. Locate the scrim by reflected ray,
// with a finite penumbra even at high magnification. This is a studio
// response and never a photographic decal.
export const spruceLight = /* glsl */ `
  vec3 woodN = normalize(mix(localN,transformNormalByInverseViewMatrix(normal,viewMatrix),.54));
  vec3 woodV = transformNormalByInverseViewMatrix(normalize(vViewPosition),viewMatrix);
  vec3 varnishRay = reflect(-woodV,woodN);
  vec2 ceiling = localPos.xz + 1.14*varnishRay.xz/max(.25,varnishRay.y);
  vec2 coord = ceiling + vec2(.609,.414);
  vec2 shape = abs(vec2(dot(coord,vec2(.989,.148)),dot(coord,vec2(-.148,.989))));
  vec2 extent = vec2(.106,.042);
  vec2 blur = min(fwidth(shape),vec2(.024))+.032;
  vec2 softbox = 1.-smoothstep(extent-blur,extent+blur,shape);
  // Soften the centre of the direct reflection without tinting the timber.
  float glare = .825*softbox.x*softbox.y+.13*exp(-dot(coord,coord)*13.);
  // A soft studio falloff across the unstrung board. Avoid baking any
  // shadow of the rim, so a detached board retains just its own contacts.
  vec2 field = (P.xz-vec2(.083,-.012))*vec2(1.09,1.43);
  float spread = mix(.549-.231*min(1.,dot(field,field)),1.,exposure);
  outgoingLight *= mix(vec3(.945,.765,.69),vec3(1.),exposure)*spread;
  outgoingLight += vec3(.976,.953,1.)*glare*(.21+1.785*(1.-exposure))*
      smoothstep(.34,.71,varnishRay.y)*sky*sky*(1.-seating);
`;
export const boardNormal = /* glsl */ `
  roughnessFactor = clamp(.265+.072*growth.b+.056*rays.z+.083*season,.19,.39);
  float slope = .026*rays.x+.021*fiber.g+.006*resolve*sin(bands);
  normal = normalize(normal+mat3(viewMatrix)*vec3(.996*slope,.0,-.09*slope+.009*fiber.y));
`;

// The long maple laminations follow the course of the bridge. The notched
// facets expose a shorter grain. The dark bearing surface stays distinct.
export function bridgeWood(f: Finish) {
  const cap = f.endsWith("Cap");
  const notch = f.endsWith("Cut");
  const tint = cap
    ? "vec3(.704,.8,.897)"
    : notch
      ? "vec3(.91,.956,.96)"
      : "vec3(1.04,1.05,1.07)";
  return /* glsl */ `
  float across = P.z-line;
  float along = P.x+.34*P.z;
  vec2 woodAxis = vec2(${notch ? "along*.72+P.y" : "P.y+.61*across"},${notch ? "across" : "along"});
  vec3 fiber = texture2D(grainMap,woodAxis*vec2(4.62,.31)).rgb-.5;
  vec3 rays = texture2D(grainMap,woodAxis*vec2(.81,.106)).rgb-.5;
  float grainPhase = 2583.*(woodAxis.x+.00064*rays.g)+1.55*sin(415.*woodAxis.x);
  float annual = cos(grainPhase)*(1.-smoothstep(1.15,5.75,fwidth(grainPhase)));
  float band = .146*rays.r+.166*fiber.y+.085*annual;
  float joint = .39*exp(-abs(P.y-.829)*131.);
  diffuseColor.rgb *= ${tint}*(1.+band)*(1.-joint);
  `;
}
export const bridgeNormal = /* glsl */ `
  roughnessFactor = clamp(roughnessFactor+.088*rays.b+.046*fiber.z,.26,.56);
  normal = normalize(normal+mat3(viewMatrix)*vec3(.019*fiber.r,.017*annual,.027*rays.b));
`;

// Use the reflected ray on each turned face, avoiding alternating
// colours per row or painted screen-space glints. The steel finish also
// occurs on the legs, so restrict this treatment to the tuning panel.
export function hardwareLight(f: Finish) {
  const head = f === "pinTop";
  const coil = f === "thread";
  return /* glsl */ `
  vec3 pMetal = workshopPoint;
  float tuning = step(.371,pMetal.z)*step(pMetal.z,.451)*step(.881,pMetal.y);
  float activeMetal = ${head || coil ? "1." : "tuning"};
  vec3 mN = transformNormalByInverseViewMatrix(normal,viewMatrix);
  vec3 mV = transformNormalByInverseViewMatrix(normalize(vViewPosition),viewMatrix);
  vec3 rMetal = reflect(-mV,mN);
  float glintWidth = .316;
  float strip = (rMetal.x+.42-.29*localPos.x)/glintWidth;
  float rim = (rMetal.x-.77+.19*localPos.z)/(glintWidth*1.12);
  float glint = exp(-strip*strip)*(.41+.59*smoothstep(-.86,.42,rMetal.z))
      + .36*exp(-rim*rim)*(.26+.74*smoothstep(-.95,.28,rMetal.z));
  float goldBounce = smoothstep(.09,.87,-rMetal.y);
  float shoulder = smoothstep(.899,.913,pMetal.y);
  float stroke = .14+.86*smoothstep(-.56,.42,rMetal.z-.38*rMetal.x);
  vec3 cool = vec3(.838,.965,1.09);
  vec3 reflected = mix(cool,vec3(1.19,.845,.48),goldBounce);
  float face = .5+.5*dot(mN.xz,vec2(.719,.695));
  float glimmer = smoothstep(.15,.83,face)*shoulder;
  vec3 finish = outgoingLight*mix(vec3(1.),vec3(1.143,.983,.895),tuning)*(.66+.58*stroke);
  finish *= mix(1.,.475+.925*glimmer,tuning);
  finish *= mix(1.,.51+.49*smoothstep(.884,.892,pMetal.y),tuning);
  finish += reflected*(.26+.74*sky)*(${head ? ".68" : coil ? ".55" : "1.29"}*0.16*glint+.018*goldBounce*stroke);
  finish += vec3(1.,.864,.68)*(.19+.81*sky)*(.004+.024*shoulder)*stroke;
  ${
    head
      ? `
  // Each planed face has a different angle on the real pin or screw.
  // Widen the return across the brush direction on that face.
  float sweep = dot(brushAxis,rMetal.xz);
  float polished = exp(-12.*sweep*sweep);
  finish *= .58+.94*polished;
  finish += vec3(.16,.18,.22)*polished*sky;`
      : ""
  }
  outgoingLight = mix(outgoingLight,finish,activeMetal);
`;
}

// The static sky atlas was taken with the full casting in place. Its
// apertures must not leave bright circles on the bare spruce when the
// casting has been moved or hidden. Keep the existing key-light shadow,
// blend only the broad ambient fill, and retain self-contact at both feet.
// x = plate, y = strings, z = pins. Neither material nor light gets a new pass.
export function interiorShadow(f: Finish, sky: string, contact: string) {
  const local = contact.replaceAll("localPos.", "workshopPoint.");
  if (f === "cast") {
    // The high ledges support the hitch pins. The main plate carries the
    // bolts and ports, which keep their contacts when the wires move away.
    return (
      sky +
      local.replace(
        "float coverage=mix(1.,contact,front+back);",
        `float plateSeat=1.-smoothstep(.003,.128,length(workshopPoint-localPos));
  float pinWeight=interiorParts.z*plateSeat;
  float onShelf=step(brass,shell);
  float coverage=mix(1.,contact,front*pinWeight+back*mix(1.,pinWeight,onShelf));`,
      )
    );
  }
  if (f.endsWith("Felt")) {
    return (
      sky +
      local.replace(
        "mix(1.,nearWire,",
        "mix(1.,nearWire,interiorParts.y*(1.-smoothstep(.003,.128,length(workshopPoint-localPos)))*",
      )
    );
  }
  if (f !== "spruce" && !f.startsWith("bass") && !f.startsWith("treble"))
    return sky + local;
  return (
    // No depth samples are needed on the bare board: exposure is zero.
    sky
      .replace(
        "sky=visibleSky(localPos,localN)",
        "sky=interiorParts.x>0.?visibleSky(localPos,localN):0.",
      )
      .replace(
        "vec3 bounce=",
        `
    float assembled=1.-smoothstep(.003,.128,length(workshopPoint-localPos));
    float exposure=interiorParts.x*assembled;
    float freeSky=.22+.59*max(0.,localN.y);
    sky=mix(freeSky,sky,exposure);
    vec3 bounce=`,
      ) +
    local.replace(
      "mix(1.,nearWire,",
      "mix(1.,nearWire,assembled*max(interiorParts.y,interiorParts.z)*",
    )
  );
}
