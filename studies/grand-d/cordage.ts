import type { Finish } from "./surfaces";

// The letters are local to the string comparison. All three sit on top
// of the approved C+ studio, including its lid, lamps and bodywork.
export type CordLook = "A" | "B" | "C";
type Cord = "copper" | "wire" | "drawn" | "thread";
export function isCord(f: Finish): f is Cord {
  return f === "copper" || f === "wire" || f === "drawn" || f === "thread";
}

type Program = {
  vertexShader: string;
  fragmentShader: string;
  instancing: boolean;
};

// Cylinder and relief use the same local coordinates. The instance axis
// has the exact length of the analytic section. Its two physical collars
// each account for four complete turns. Never infer a pitch from the image.
const copperVertex = /* glsl */ `
  #ifdef USE_INSTANCING
    vec3 shaft = instanceMatrix[1].xyz;
    float turns = windingPatch.x;
    float s = (position.y+.5)*turns;
    vec2 polar = normal.xz;
    float blend = windingPatch.y;
    if (windingPatch.z>=-1.) {
      float raw = windingPatch.z + position.y;
      // The physical collars end at a fixed angle, not a flat section.
      // Clip halfway between consecutive centres along the helix. The
      // shoulder follows the round wire as the relief grows out of B.
      float edge = uv.x-.5;
      s = mix(clamp(raw,0.,turns),clamp(raw,edge,turns+edge),blend);
      float arc = fract(s-uv.x+.5)*2.-1.;
      float shrink = 1.-sqrt(max(0.,1.-arc*arc));
      transformed = vec3(polar.x, s/turns-.5, polar.y);
      transformed.xz *= 1.-blend*windingPatch.w*shrink;
    } else if (blend>0.) {
      // The reference still casts the shadow and is the picking surface.
      // Collapse only its colour pass while the replacement is visible.
      transformed.xz = vec2(0.);
    }
    cordLine = normalize(mat3(modelMatrix)*shaft);
    spiral = vec3(polar, s*6.28318530718);
  #endif
`;

// Unit radial vectors avoid the branch cut of atan at a revolution.
// Integrate the specular groove down to the smooth envelope as the pitch
// approaches two pixels. Angular change also matters near the silhouette.
const copperProfile = /* glsl */ `
  vec2 azimuth = normalize(spiral.xy);
  vec2 section = vec2(cos(spiral.z),-sin(spiral.z));
  float crest = clamp(dot(azimuth,section),-1.,1.);
  float phaseSin = dot(azimuth,vec2(-section.y,section.x));
  float span = length(vec2(dFdx(spiral.z),dFdy(spiral.z))) + .33*length(fwidth(azimuth));
  float resolve = 1.-smoothstep(.85,3.38,span);
  float crevice = smoothstep(.18,.997,-crest);
  float cavity = 1.-.61*resolve*crevice;
  float slope = phaseSin*(.82-.44*crest)*resolve;
  vec3 metalColour = vec3(1.,.51,.273);
  float age = .042*sin(spiral.z*.027)+.034*sin(spiral.z*.073+1.4);
  diffuseColor.rgb *= vec3(1.095,.99,.899)*(.875+resolve*(.102+.086*crest))*(1.+age*vec3(.52,1.05,1.6));
`;
const copperNormal = /* glsl */ `
  roughnessFactor = clamp(.283+.102*resolve*crevice+.053*age,.235,.425);
  normal = normalize(normal + mat3(viewMatrix)*cordLine*slope);
`;

// On tuning pins the fine turns start on the actual tangent of the lead.
// The analytic surface is a low frequency hint until the geometry resolves.
const tuningVertex = /* glsl */ `
  #ifdef USE_INSTANCING
    vec2 unit = normalize(position.xz);
    coilPoint = vec3(dot(unit,wireSeat.xy), dot(unit,vec2(-wireSeat.y,wireSeat.x)),position.y);
    // Withdraw below the apothem of the twelve-sided shank.
    transformed.xz *= 1.-.27*wireSeat.z*wireSeat.z*wireSeat.z;
  #endif
`;
const tuningProfile = /* glsl */ `
  float theta = (coilPoint.z-.55)*5.511566;
  float roundTop = dot(normalize(coilPoint.xy),vec2(cos(theta),sin(theta)));
  float band = 1.-smoothstep(1.5,3.6,fwidth(theta));
  float cavity = .9+.1*band*roundTop;
  vec3 metalColour = vec3(.83,.894,.978);
`;

// Re-use the pin footprints of the two maple caps. Only the merged spans
// pass those pins. Tuning leads, coils and agraffes are instanced and never
// need the samplers. The bearing and the wire share the same workshop frame.
const steelVaryings = "varying vec3 steelPosition;\n";
const steelContact = /* glsl */ `
    vec3 seat = steelPosition;
    float low = step(.9,seat.y);
    float t = mix((seat.x+.535)/1.127,(seat.x+.284)/.393,low);
    float line = mix(-.424+.653*t-.135*t*(1.-t),-.530+.223*t-.078*t*(1.-t),low);
    vec2 uvSeat = vec2((seat.x+mix(.592,.328,low))/mix(1.2288,.512,low),(seat.z-line+.056)/.08);
    // Keep the high-density part of the footprint on the steel near pins.
    float occlusion = mix(texture2D(trebleMap,uvSeat).r,texture2D(bassMap,uvSeat).r,low);
    float onCap = 1.-smoothstep(.013,.023,abs(seat.z-line));
    float bed = (1.-smoothstep(.018,.285,occlusion))*onCap;
    cavity *= 1.-.62*bed*interiorParts.z;
`;

// The elongated studio cards are functions of the reflected direction,
// not screen-space lines. Broaden the return over the pixel footprint so
// the edge of a one-pixel wire cannot carry a needle of saturated light.
const returnLight = /* glsl */ `
  vec3 wireN = transformNormalByInverseViewMatrix(normal,viewMatrix);
  vec3 viewRay = transformNormalByInverseViewMatrix(isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition),viewMatrix);
  vec3 reflectedWire = reflect(-viewRay,wireN);
  float footprint = clamp(.35*length(fwidth(wireN)),0.,1.);
  float ribbon = reflectedWire.x+.29*reflectedWire.z-.41+.19*localPos.x;
  float flag = reflectedWire.x-.21*reflectedWire.z+.49-.16*localPos.z;
  float width = .245+footprint*.63;
  float keyBand = exp(-ribbon*ribbon/(width*width))*(.245/width);
  float fillBand = exp(-flag*flag*4.2);
  float skyward = smoothstep(-.46,.86,reflectedWire.y);
  float card = (keyBand+.235*fillBand)*(.3+.70*skyward);
  float gold = smoothstep(.08,.98,-reflectedWire.y);
  vec3 lightCard = mix(vec3(1.,.992,1.),vec3(1.,.675,.321),gold);
  float crestGlint = smoothstep(.09,.69,sky);
  // A finite radiance roll-off for thin highlights. Preserve the reflected
  // spruce on the underside and the darker stripe opposite the softbox.
  float darkFlag = exp(-12.*flag*flag)*(.33+.67*skyward);
  outgoingLight *= (.63+.37*skyward)*(1.-.43*darkFlag);
  outgoingLight += (.18+.82*crestGlint)*metalColour*lightCard*(.051+.86*card+.088*gold);
  outgoingLight = outgoingLight/(1.+.139*outgoingLight)*cavity;
`;

export function cordShader(f: Cord, shader: Program) {
  const helix = f === "copper";
  const pin = f === "thread";
  const steel = f === "wire" && !shader.instancing;
  const shared = helix
    ? "varying vec3 spiral; varying vec3 cordLine;\n"
    : pin
      ? "varying vec3 coilPoint;\n"
      : steel
        ? steelVaryings
        : "";
  const attr = helix
    ? "attribute vec4 windingPatch;\n"
    : pin
      ? "attribute vec3 wireSeat;\n"
      : "";
  const onVertex = helix
    ? copperVertex
    : pin
      ? tuningVertex
      : steel
        ? "steelPosition = .001*position;"
        : "";
  shader.vertexShader =
    shared +
    attr +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>\n${onVertex}`,
    );
  const collar = f === "drawn";
  const profile = helix
    ? copperProfile
    : pin
      ? tuningProfile
      : `float cavity = 1.;
    vec3 metalColour = ${collar ? "vec3(1.,.49,.262)" : "vec3(.807,.895,1.)"};
    diffuseColor.rgb *= ${collar ? "vec3(.87,.75,.68)" : "vec3(.841,.918,.998)"};
    ${steel ? steelContact : ""}`;
  shader.fragmentShader =
    shared +
    (steel
      ? "uniform sampler2D bassMap,trebleMap; uniform vec3 interiorParts;\n"
      : "") +
    shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n${profile}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\n" +
          (helix
            ? copperNormal
            : `roughnessFactor = ${pin ? ".277" : collar ? ".295" : ".219"};`),
      )
      .replace(
        "#include <opaque_fragment>",
        `${returnLight}\n#include <opaque_fragment>`,
      );
}
