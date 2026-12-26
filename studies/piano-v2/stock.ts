import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  type MeshStandardMaterial,
  RepeatWrapping,
} from "three";
import { encodeFilm } from "../grand-d/film";
import type { Proximity } from "../grand-key/light";
import { restAngle, x } from "../grand-key/motion";
import { contact } from "./contact";
import { softPad, wrapFinish } from "./felts";
import { billet, timber } from "./maple";
import { passage } from "./pilot";
import { type Seats, seatLight, seatUniforms } from "./seats";
import { fabric } from "./wool";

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
  uniform sampler2D carding;
  uniform vec4 cutStock;
  vec4 fleck(vec2 millimetres) {
    return texture2D(fibres,millimetres/512.,.6)-.5;
  }
`;

// All material axes are local and metric. The hammer stock is shaped in
// its impact coordinates. Its shank is slanted and the moulding vertical.
function board(part: string) {
  switch (part) {
    case "hammer":
      return `
       if(piece>1.5 && piece<2.5) {
         p=p.xzy;
         diffuseColor.rgb*=vec3(.63,.455,.352);
       } else {
         float c=${Math.cos(restAngle).toFixed(8)};
         float s=${Math.sin(restAngle).toFixed(8)};
         p.yz=mat2(c,-s,s,c)*p.yz;
         if(piece>2.5) {
           diffuseColor.rgb*=vec3(.71,.55,.42);
           p=p.xzy;
         }
       }
      `;
    case "jack":
      return "p=vec3(p.x,p.z-.14*p.y,p.y);";
    case "lever":
      return "if(piece>3.5) p+=vec3(3.2,12.6,81.74); else if(piece>0.5) p=p.xzy;";
    case "stand":
      return "if(stockPoint.y>681.)p=p.xzy;";
    default:
      return "";
  }
}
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
  wool: DataTexture,
  sky: Proximity,
  bearing: Seats,
  feltStudy: { value: number },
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
  const sawn =
    kind === "maple" && (component === "hammer" || component === "lever");
  const grain = wood
    ? (kind === "maple" ? board(component) : "") + timber
    : fibre
      ? wrapFinish(kind, component, fabric(kind, component))
      : gloss
        ? polish
        : alloy;
  const detail =
    (fibre
      ? velvet
      : gloss
        ? softbox
        : kind === "gold" && component === "key"
          ? passage
          : "") + seatLight(kind, component);
  // The pad has its own anisotropic coordinates. Keep A's original
  // arithmetic as a separate program, including the last 8-bit rounding.
  const pad = component === "damper" && kind === "wool";
  const activeGrain = () => (pad && feltStudy.value ? softPad : grain);
  mat.customProgramCacheKey = () => `stock25-${activeGrain()}-${detail}`;
  mat.onBeforeCompile = (shader) => {
    encodeFilm(shader);
    Object.assign(shader.uniforms, sky, bearing, {
      feltStudy,
      fibres: { value: sheet },
      carding: { value: wool },
      cutStock: { value: billet(component) },
      grainScale: { value: kind === "cast" ? 1 : 0.27 },
    });
    const varying = sawn ? "varying float piece;" : "";
    shader.vertexShader = `${sawn ? "attribute float timberCut;" : ""}${varying}varying vec3 stockPoint;\n${shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
     #include <begin_vertex>
     ${sawn ? "piece=timberCut;" : ""}
     stockPoint=position;
     #ifdef USE_INSTANCING
     stockPoint=(instanceMatrix*vec4(position,1.)).xyz;
     #endif
    `,
    )}`;
    shader.fragmentShader =
      varying +
      seatUniforms +
      contact +
      materialCoordinates +
      "uniform float grainScale, feltStudy;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
         vec3 p=stockPoint-vec3(${x.toFixed(5)},760.,400.);
         ${activeGrain()}`,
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
         outgoingLight*=jointVisibility(nonPerturbedNormal,vViewPosition);
         #include <opaque_fragment>`,
        );
  };
}
