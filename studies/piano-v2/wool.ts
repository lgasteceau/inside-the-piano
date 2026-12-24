import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
} from "three";
import {
  centre,
  knuckle,
  restAngle,
  rollerRadius,
  tangent,
  turn,
} from "../grand-key/motion";

// A periodic 16 mm sample of carded fibres. Splat short, crimped arcs
// with tapered ends in the tile. The mip chain filters height AND slopes,
// so motion never depends on which subpixel happened to hold a tip.
export function carded() {
  const n = 512,
    mask = n - 1;
  const heights = new Float32Array(n * n);
  let seed = 0x9aca66ad;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const at = (x: number, y: number) => (y & mask) * n + (x & mask);
  for (let i = 0; i < 19500; i++) {
    const x = random() * n,
      y = random() * n;
    const angle = Math.PI * random();
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    const steps = 5 + Math.floor(random() ** 1.33 * 24);
    const bend = (random() - 0.5) * steps * 0.62;
    const dye = (random() - 0.47) * 2;
    for (let j = 1; j < steps; j++) {
      const t = j / steps,
        m = 4 * t * (1 - t),
        curve = bend * m;
      const u = x + dx * j - dy * curve,
        v = y + 0.76 * (dy * j + dx * curve);
      const a = Math.floor(u),
        b = Math.floor(v),
        du = u - a,
        dv = v - b;
      const w = m * dye;
      heights[at(a, b)] += w * (1 - du) * (1 - dv);
      heights[at(a + 1, b)] += w * du * (1 - dv);
      heights[at(a, b + 1)] += w * (1 - du) * dv;
      heights[at(a + 1, b + 1)] += w * du * dv;
    }
  }
  const pixels = new Uint8ClampedArray(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const offset = 4 * at(i, j);
      pixels[offset] = 126 + heights[at(i, j)] * 129;
      pixels[offset + 1] =
        128 + 86 * (heights[at(i + 1, j)] - heights[at(i - 1, j)]);
      pixels[offset + 2] =
        128 + 86 * (heights[at(i, j + 1)] - heights[at(i, j - 1)]);
      pixels[offset + 3] = 255 * random();
    }
  const tex = new DataTexture(new Uint8Array(pixels.buffer), n, n);
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}

const roll = turn(knuckle, centre, -restAngle);
// Return to the mounting frame for the leather and the tongue. Their
// meeting line follows the shank, even when the hammer is in free flight.
const roller = /*glsl*/ `
   float c=${Math.cos(restAngle).toFixed(8)};
   float s=${Math.sin(restAngle).toFixed(8)};
   vec2 local=mat2(c,s,-s,c)*(stockPoint.zy-vec2(${roll[0].toFixed(6)},${roll[1].toFixed(6)}));
   float r=length(local);
   float plugGap=length(max(abs(local-vec2(0.,4.))-vec2(.848,4.14),vec2(0.)));
   diffuseColor.rgb*=1.-.49*exp(-4.45*plugGap)-.12*exp(-1.07*plugGap);
`;
const chamois =
  roller +
  /*glsl*/ `
   const float size=${rollerRadius.toFixed(5)};
   float arc=size*atan(local.x,-local.y);
   float edge=smoothstep(4.7,5.18,abs(p.x));
   float across=p.x+sign(p.x)*edge*(size-r);
   float lower=1.-smoothstep(-5.41,-2.61,local.y);
   // The burnished rolling track stays lighter than the sawn edge.
   diffuseColor.rgb*=vec3(1.02,1.16,.986)*(.98+.16*lower-.188*edge);
   p=vec3(0.,arc,across);
`;

const hammer = /*glsl*/ `
 if(stockPoint.z<342.) {
   // Carry the strip around the crown and into its cut face. A little
   // uneven compression follows the arch, never a screen-space contour.
   vec2 local=stockPoint.zy-vec2(312.,${(tangent - 15.35).toFixed(6)});
   float vl=max(.001,local.y);
   float radius=length(vec2(local.x,vl));
   float arc=15.35*atan(local.x,vl)+sign(local.x)*max(0.,-local.y);
   float side=smoothstep(4.61,5.34,abs(p.x));
   float across=p.x+sign(p.x)*side*(15.35-radius);
   float depth=radius*(1.+.00051*pow(max(0.,-local.y),2.));
   vec4 layer=fleck(vec2(arc*.21,depth*3.1));
   float press=side*(.138*layer.b+.077*layer.r+.02*cos(depth*5.+layer.r*3.));
   diffuseColor.rgb*=.872+.17*smoothstep(839.,879.,stockPoint.y)+press;
   p=vec3(0.,arc+side*(.91*layer.r+.053*local.x),across);
 } else if(stockPoint.z>370. && stockPoint.z<443.){
   ${roller}
   diffuseColor.rgb*=1.-.166*smoothstep(3.55,4.08,r);
 }
`;
const fleece = /*glsl*/ `
  vec2 face=p.zy+vec2(.482,-.91)*p.x;
  vec4 tufts=fleck(face*vec2(.78,1.37));
  vec4 cut=fleck(face*vec2(4.42,6.21)+.40*tufts.gb);
  vec2 tuftUV=face+tufts.rg*.11+cut.ra*.019;
  vec4 yarn=texture2D(carding,tuftUV/16.,.24)-.5;
  vec4 fluff=texture2D(carding,mat2(.81,.76,-.76,.81)*face/25.,.32)-.5;
  float pile=.173*tufts.g+.25*cut.b+.86*yarn.r+.55*fluff.r+.25*yarn.a;
  diffuseColor.rgb*=max(.41, .99+pile+.16*cut.r+.105*tufts.r);
  vec2 slopeUV=face;
  vec2 slopeHint=.37*yarn.gb+.21*fluff.gb+.125*cut.gb+.054*tufts.ra;
  float tooth=.164*pile;
`;

const hide = /*glsl*/ `
  vec2 face=p.zy+vec2(.37,-.81)*p.x;
  vec4 bed=fleck(face*vec2(.782,1.34));
  vec4 fold=fleck(face*vec2(5.31,1.37)+bed.ar*.36);
  vec4 pores=fleck(face*vec2(12.51,9.89)+fold.ba*.31);
  vec4 skin=texture2D(carding,(face*vec2(1.44,.97)+bed.ra*.18)/16.,.38)-.5;
  float pit=smoothstep(.15,.43,pores.b+.134*fold.r);
  float pile=.22*bed.b+.17*fold.r+.39*pores.r+.67*skin.r-.25*pit;
  diffuseColor.rgb*=max(vec3(.39),vec3(.997)+pile*vec3(.87,1.02,1.14)+.17*bed.g);
  vec2 slopeUV=face;
  vec2 slopeHint=.077*bed.gr+.13*fold.ar+.181*pores.ga+.189*skin.gb;
  float tooth=.21*pile+.061*pit;
`;

export function fabric(kind: string, part: string) {
  if (kind === "bassCut") return chamois + hide;
  if (kind === "leather" || kind === "lining") return hide;
  if (part === "damper") return `p=p.zyx;${fleece}`;
  if (part === "hammer") return hammer + fleece;
  return fleece;
}
