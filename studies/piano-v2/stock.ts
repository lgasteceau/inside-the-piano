import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  type MeshStandardMaterial,
  RepeatWrapping,
} from "three";
import { encodeFilm } from "../grand-d/film";
import { ambientShader, type Proximity } from "../grand-key/light";
import { tangent } from "../grand-key/motion";
import { passage } from "./pilot";

// A tile of independent random channels, never a photo. Generate it once
// and let the hardware low-pass the small pores instead of evaluating
// subpixel procedural noise (especially on the edge of a moving wire).
export function microsurface() {
  const n = 512,
    bytes = new Uint8Array(n * n * 4);
  let seed = 0x5ca1ab1e;
  for (let i = 0; i < bytes.length; i += 4) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    bytes[i] = seed & 255;
    bytes[i + 1] = (seed >>> 8) & 255;
    bytes[i + 2] = (seed >>> 16) & 255;
    bytes[i + 3] = seed >>> 24;
  }
  const tex = new DataTexture(bytes, n, n);
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}
const materialCoordinates = `
  varying vec3 stockPoint;
  uniform sampler2D fibres;
  vec4 fleck(vec2 millimetres) {
    return texture2D(fibres,millimetres/512.,.6)-.5;
  }
`;
const contact = ambientShader
  .replace("max(.018,.58*footprint)", "max(.012,.43*footprint)")
  .replace(
    "footprint*1.6+.26+ring*ring*13.8",
    "footprint*1.31+.128+ring*ring*12.85",
  )
  .replace(
    "max(.34,1.-occlusion*(2.61/28.))",
    "max(.239,1.-occlusion*(3.14/28.))",
  );

// All material axes are local and metric. The hammer stock is shaped in
// its impact coordinates. Its shank is slanted and the moulding vertical.
function board(part: string) {
  switch (part) {
    case "hammer":
      return `
      if (stockPoint.z>319. && stockPoint.y<849.) {
         p.yz=mat2(.95147,-.30776,.30776,.95147)*p.yz;
         // Tongue let into the roller at right angles to the shank.
         if (stockPoint.y < (799.3 - .316 * (stockPoint.z - 448.))) {
           diffuseColor.rgb*=vec3(.69,.54,.41);
           p=p.xzy;
         }
      } else {
         p=p.xzy;
         diffuseColor.rgb*=vec3(.63,.455,.352);
      }
    `;
    case "jack":
      return "p=vec3(p.x,p.z-.14*p.y,p.y);";
    case "lever":
      return "if(p.y>.9 && p.z<0.) p=p.xzy;";
    case "stand":
      return "if(stockPoint.y>681.)p=p.xzy;";
    default:
      return "";
  }
}
const timber = `
  vec2 slice=p.xy+vec2(29.,182.);
  float radius=length(slice);
  // The latewood line follows the sawn ring even on a bevelled end.
  vec2 cell=vec2(p.z+.084*p.x,radius);
  vec4 sweep=fleck(cell*vec2(.027,.071));
  float layer=radius+.43*sweep.x+.033*p.z+.004*p.x;
  vec4 tangle=fleck(vec2(p.z*.117,radius*.593));
  float bed=layer+tangle.y*.194;
  float gate=1.-smoothstep(.18,.84,fwidth(bed));
  float late=pow(max(0.,cos(bed*2.83+sweep.z*3.1)),6.)*gate;
  vec2 face=vec2(p.z+.23*p.x,bed);
  vec4 bundle=fleck(face*vec2(.4,3.8));
  vec4 hair=fleck(face*vec2(1.05,12.64));
  vec4 openPore=fleck(vec2(p.z*2.+p.x*.59,bed*16.1));
  float pore=smoothstep(.22,.44,openPore.r+.15*hair.a);
  float ray=pow(max(0.,cos((p.y*-.26+p.x+.24*tangle.z)*4.07)),7.)*gate;
  float mark=.227*sweep.g+.126*tangle.x+.209*bundle.g+.184*hair.r-.143*late-.19*pore;
  diffuseColor.rgb*=max(vec3(.36),vec3(.974)+vec3(.83,1.09,1.29)*mark+ray*.106);
  vec2 slopeUV=vec2(face.x,radius+.033*p.z);
  vec2 slopeHint=vec2(.023*hair.b+.016*bundle.a,
    .143*hair.g+.066*bundle.r-.024*late+.053*openPore.b);
  float tooth=mark*.116-.042*ray+.037*hair.a;
`;
const felt = `
  vec2 face=p.zy+vec2(.482,-.91)*p.x;
  vec2 bias=vec2(p.z*.66-p.y*.71+.64*p.x,p.z*.71+p.y*.66-p.x*.27);
  vec4 clumps=fleck(face*vec2(.83,1.28));
  vec4 cut=fleck(face*vec2(7.7,14.4));
  vec4 loose=fleck(bias*vec2(20.3,4.31));
  vec4 fine=fleck(face*vec2(23.,23.));
  float pile=loose.g*.49+cut.b*.54+fine.r*.42+clumps.a*.151;
  diffuseColor.rgb*=max(.41, .987+.85*pile+.18*cut.r+.128*clumps.r);
  vec2 slopeUV=face;
  vec2 slopeHint=.214*cut.ga+.269*loose.rb+.16*fine.gb+.035*clumps.rg;
  float tooth=.16*pile;
`;
// Unroll the bent strip of wool. A fixed side projection would stretch
// the pores into long stripes along the crown when seen from above.
const hammerFelt = `
  if(stockPoint.z<342.) {
     vec2 local=stockPoint.zy-vec2(312.,${(tangent - 15.35).toFixed(6)});
     float vl=max(.001,local.y);
     float radius=length(vec2(local.x,vl));
     float arc=15.35*atan(local.x,vl)+sign(local.x)*max(0.,-local.y);
     // Distance across the band, carried around the fillet and on to
     // each cut face. Keep the centre of the striking area continuous.
     float side=smoothstep(.22,4.59,abs(p.x));
     float across=p.x+sign(p.x)*side*(15.35-radius);
     diffuseColor.rgb*=.921+.092*smoothstep(839.,879.,stockPoint.y);
     p=vec3(.0,arc,across);
  }
`;
const velvet = `
 float rim=1.-max(0.,dot(normal,geometryViewDir));
 outgoingLight+=sqrt(diffuseColor.rgb)*(.016+.298*rim*rim)*(.87+pile*.55);
`;
const polish = `
 vec2 slopeUV=p.zx+p.y*vec2(.67,-.55);
 vec4 bed=fleck(slopeUV*vec2(.56,5.3)), fine=fleck(slopeUV*16.5);
 float tooth=.021*bed.r+.038*fine.g;
 vec2 slopeHint=.007*bed.gb+.011*fine.ra;
 diffuseColor.rgb*=1.+.13*bed.a;
`;
// A broad luminous panel above the treble side appears in the curved
// edge of the damper head. The return is in world space, not in the UVs.
const softbox = `
 vec3 reflected=transformNormalByInverseViewMatrix(reflect(-geometryViewDir,normal),viewMatrix);
 float lit=exp(-19.*pow(abs(reflected.x-.21),2.)-29.*pow(abs(reflected.z-.39),2.));
 float edge=pow(max(0.,1.-abs(dot(geometryViewDir,normal))),4.);
 float flag=exp(-91.*pow(abs(reflected.y-.49),2.)-11.*pow(abs(reflected.z+.17),2.));
 outgoingLight+=vec3(.98,.918,.82)*(.28+edge)*(1.784*lit*max(0.,reflected.y)+.91*flag);
`;
const alloy = `
 vec2 plate=p.zy+vec2(.53,-.42)*p.x;
 vec4 mottled=fleck(plate*1.76);
 vec4 fine=fleck(plate*10.31);
 vec4 scuff=fleck(vec2((plate.y-.45*plate.x)*18.81,plate.x*.921));
 float patina=.39*mottled.r+.51*fine.g+.25*scuff.r;
 diffuseColor.rgb*=.986+.32*patina;
 vec2 slopeUV=plate;
 vec2 slopeHint=grainScale*(.124*fine.rb+.074*scuff.bg+.033*mottled.ga);
 float tooth=.192*patina;
`;
// Use prefiltered, local slopes carried by the noise mip chain. Finite
// differences of a sampled heightfield alternate between adjacent 2×2
// fragments and make the pores crawl as the camera moves.
const bump = `
  vec3 dxSurf=dFdx(-vViewPosition);
  vec3 dySurf=dFdy(-vViewPosition);
  vec3 rowX=cross(dySurf,normal);
  vec3 rowY=cross(normal,dxSurf);
  float area=dot(dxSurf,rowX);
  vec3 change=(rowX*dot(slopeHint,dFdx(slopeUV))+rowY*dot(slopeHint,dFdy(slopeUV)))*.001;
  vec3 slope=sign(area)*change/max(abs(area),.000000000034);
  normal=normalize(normal-slope*inversesqrt(1.+6.*dot(slope,slope)));
`;
const shades: Record<string, [string, number, number]> = {
  damper: ["#15100e", 0.149, 0.052],
  maple: ["#debb99", 0.481, 0],
  walnut: ["#835336", 0.454, 0],
  felt: ["#9d1432", 0.9, 0],
  wool: ["#e8dfcb", 0.88, 0],
  bassCut: ["#925639", 0.83, 0],
  leather: ["#684231", 0.7, 0],
  lining: ["#82553b", 0.73, 0],
  cast: ["#b0a06a", 0.418, 0.612],
  castShade: ["#453d35", 0.375, 0.73],
  nickel: ["#c9c4bd", 0.249, 0.866],
  steel: ["#adafaf", 0.191, 0.874],
  gold: ["#d4ad65", 0.236, 0.877],
  brass: ["#dfb96e", 0.223, 0.899],
  drawn: ["#be985b", 0.268, 0.86],
  thread: ["#b3a17d", 0.306, 0.865],
};
export function finish(
  mat: MeshStandardMaterial,
  kind: string,
  component: string,
  sheet: DataTexture,
  sky: Proximity,
) {
  const tone = shades[kind];
  if (!tone) return;
  const [hex, roughness, metalness] = tone;
  const wood = kind === "maple" || kind === "walnut",
    fibre = !wood && metalness === 0;
  mat.color.set(hex);
  mat.roughness = roughness;
  mat.metalness = metalness;
  // A darker return panel gives the undercuts and cut ends their relief.
  mat.envMapIntensity = wood
    ? 0.727
    : fibre
      ? 0.758
      : kind === "cast"
        ? 0.907
        : 1;
  if (kind === "maple" && component === "key") mat.color.set("#d8b287");
  if (kind === "walnut" && component === "frame") mat.color.set("#af794f");
  if (kind === "maple" && component === "stand") mat.color.set("#d8b27f");
  if (kind === "wool" && component === "hammer") mat.color.set("#e3d6b8");
  if (kind === "wool" && component === "damper") mat.color.set("#e5c597");
  if (kind === "maple" && component === "fork") mat.color.set("#e5bf99");
  if (kind === "maple" && component === "jack") mat.color.set("#dfb987");
  if (kind === "maple" && component === "lever") mat.color.set("#e4c7a6");
  const gloss = kind === "damper";
  const grain = wood
    ? board(component) + timber
    : fibre
      ? (component === "damper"
          ? "p=p.zyx;"
          : component === "hammer"
            ? hammerFelt
            : "") + felt
      : gloss
        ? polish
        : alloy;
  const detail = fibre
    ? velvet
    : gloss
      ? softbox
      : kind === "gold" && component === "key"
        ? passage
        : "";
  mat.customProgramCacheKey = () => `stock24-${grain}-${detail}`;
  mat.onBeforeCompile = (shader) => {
    encodeFilm(shader);
    Object.assign(shader.uniforms, sky, {
      fibres: { value: sheet },
      grainScale: { value: kind === "cast" ? 1 : 0.27 },
    });
    shader.vertexShader = `varying vec3 stockPoint;\n${shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
     #include <begin_vertex>
     stockPoint=position;
     #ifdef USE_INSTANCING
     stockPoint=(instanceMatrix*vec4(position,1.)).xyz;
     #endif
    `,
    )}`;
    shader.fragmentShader =
      contact +
      materialCoordinates +
      "uniform float grainScale;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
         vec3 p=stockPoint-vec3(-33.54,760.,400.);
         ${grain}`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
         roughnessFactor=clamp(roughnessFactor+tooth,.098,1.);`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
         ${bump}`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
         ${detail}
         outgoingLight*=jointVisibility(normal,vViewPosition);
         #include <opaque_fragment>`,
        );
  };
}
