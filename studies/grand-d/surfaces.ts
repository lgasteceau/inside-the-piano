import {
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  RepeatWrapping,
  RGBAFormat,
  ShaderChunk,
  type Texture,
  Vector2,
  Vector3,
} from "three";
import { bearingShader, bridgeContact, keyContact } from "../grand/contact";
import { skyShader, type visibility } from "../grand/visibility";
import { plateContact, plateShader } from "./contact";
import { cordShader, isCord } from "./cordage";
import { encodeFilm } from "./film";
import {
  anchorFinish,
  boardNormal,
  bridgeNormal,
  bridgeWood,
  castBase,
  castingLight,
  castingNormal,
  hardwareLight,
  interiorShadow,
  interiorSky,
  refinable,
  soundboardWood,
  spruceLight,
} from "./interior";
import { type StudioLook, studioLights } from "./lighting";
import { roomShader } from "./room";
import { transfer } from "./transfer";

// Retain the 16 visibility directions of C. An abrupt reflectance step at
// roughness 0.18 flickered along the key crowns as sampling changed.
// Blend across this band, including the brass fittings and the wire.
const applySky = /*glsl*/ `
 vec3 localPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
 vec3 localN=transformNormalByInverseViewMatrix(nonPerturbedNormal,viewMatrix);
 float sky=visibleSky(localPos,localN);
 vec3 bounce=mix(vec3(.155,.114,.09),vec3(1.),sky);
 reflectedLight.indirectDiffuse*=bounce;
 reflectedLight.indirectSpecular*=mix(.255,1.,sky);
 float exposureWeight=1.-smoothstep(.133,.227,material.roughness);
 reflectedLight.indirectSpecular*=1.+.85*exposureWeight*(1.-sky);
 reflectedLight.directDiffuse*=mix(bounce,vec3(1.),.24);
 reflectedLight.directSpecular*=mix(.315,1.,sky);
`;

type Sky = ReturnType<typeof visibility>["uniforms"];

// Linear radiance of a small studio with luminous cards, flags and a pale floor.
// Both the rough metals (prefiltered cubemap) and the black polish (box-projected
// cubemap) see these same light sources. No screen-space bands or photo textures.
export function studioMap() {
  const w = 1024,
    h = w / 2;
  const data = new Uint16Array(w * h * 4);
  const soft = (x: number, spread: number) =>
    Math.exp(-(x * x) / (spread * spread));
  const card = (x: number, width: number, blur: number) =>
    Math.max(0, Math.min(1, (width - Math.abs(x)) / blur + 0.5));
  for (let row = 0; row < h; row++) {
    const phi = (row / h - 0.5) * Math.PI;
    for (let col = 0; col < w; col++) {
      const a = (col / w - 0.5) * Math.PI * 2;
      let x = Math.cos(a) * Math.cos(phi),
        y = Math.sin(phi),
        z = Math.sin(a) * Math.cos(phi);
      const d = Math.min(
        2.5 / Math.abs(x),
        2.5 / Math.abs(z),
        (y > 0 ? 2.45 : 0.88) / Math.abs(y),
      );
      x *= d;
      y *= d;
      z *= d;
      let l = 0.022,
        warm = 0;
      if (y <= -0.8799) {
        const r = Math.hypot(x, z);
        l = 0.05 + 0.56 * soft(r - 1.66, 0.47) + 0.32 * soft(x + 1.5, 0.57);
        l +=
          1.38 * card(z + 0.66, 0.14, 0.12) * soft(x - 0.73, 1.4) +
          0.74 * soft(z - 1.42, 0.19) * soft(x, 1.9);
        l *= 1 - 0.89 * card(x + 0.17, 0.52, 0.33) * card(z - 0.29, 0.86, 0.27);
        l +=
          1.56 * soft(x - 1.08, 0.23) * soft(z - 0.07, 0.77) +
          0.96 * soft(x + 0.89, 0.16) * soft(z - 0.97, 0.51);
        l +=
          0.69 * card(z - 0.867, 0.052, 0.044) * soft(x + 0.17, 1.48) +
          0.54 * soft(z - 0.72, 0.11) * soft(x, 0.66);
        warm = 0.035;
      } else if (y >= 2.4499) {
        l +=
          6 * card(x + 1.37, 1, 0.42) * card(z, 1.96, 0.28) +
          2.5 * card(x - 0.72, 0.7, 0.18) * card(z + 1.5, 0.57, 0.23);
        warm = 0.035;
      } else {
        const side = Math.abs(x) > Math.abs(z);
        const u = side ? z : x;
        const sign = (side ? x : z) > 0 ? 1 : -1;
        const spread = card(y - 0.7, 1.5, 0.3);
        if (side) {
          // Two side scrims. A lantern is closer to one edge of the cloth,
          // leaving a narrow flag and a natural falloff down the long lid.
          const strip = u + 1.57 - 0.16 * (y - 0.88);
          const scrim =
            sign < 0
              ? (0.25 + 2.53 * soft(strip - 0.236, 0.3)) *
                  card(strip, 0.44, 0.12) *
                  (0.64 + 0.36 * soft(y - 0.93, 0.65)) +
                1.4 * card(strip + 0.481, 0.027, 0.02) * soft(y - 0.72, 0.84)
              : (1.36 + 2.91 * soft(strip + 0.11, 0.26)) *
                card(strip, 0.46, 0.095);
          l +=
            spread *
            (scrim +
              4.8 * card(u + 0.88, 0.038, 0.03) +
              0.36 * soft(u - 0.5, 1.0));
          l += 1.9 * soft(u - 1.45, 0.42) * soft(y - 1.5, 1.15);
          l +=
            2.2 * card(u + 0.58, 0.052, 0.042) * soft(y + 0.02, 1.37) +
            1.2 * soft(y + 0.62, 0.17) * soft(u - 0.033, 0.95);
          l += 1.25 * card(y - 1.63, 0.085, 0.05) * card(u, 0.97, 0.18);
          warm = sign > 0 ? -0.065 : 0.023;
        } else if (sign === -1) {
          l +=
            spread *
            (1.9 * card(u + 0.93, 0.69, 0.32) +
              4.8 * card(u - 1.75, 0.28, 0.15));
          l += 2.9 * card(y - 1.87, 0.14, 0.12) * card(u + 0.27, 1.7, 0.22);
          l +=
            0.28 * soft(y - 0.92, 0.51) +
            2.7 * card(u + 0.005, 0.102, 0.056) * card(y, 0.63, 0.18);
          warm = 0.04;
        } else {
          l +=
            spread *
            (0.64 * soft(u + 1.65, 0.59) +
              1.2 * card(u + 1.98, 0.057, 0.03) +
              0.4 * soft(u - 0.84, 0.49));
          l +=
            2.9 * soft(y - 1.54, 0.41) * card(u + 0.36, 1.78, 0.53) +
            1.2 * card(y + 0.23, 0.034, 0.027) * card(u, 0.97, 0.16);
          l += 1.47 * soft(y + 0.69, 0.21) * soft(u + 0.55, 1.4);
          warm = -0.035;
        }
      }
      const i = (row * w + col) * 4;
      data[i] = DataUtils.toHalfFloat(l * (1 + warm));
      data[i + 1] = DataUtils.toHalfFloat(l);
      data[i + 2] = DataUtils.toHalfFloat(l * (1 - warm * 1.4));
      data[i + 3] = 0x3c00;
    }
  }
  const tex = new DataTexture(data, w, h, RGBAFormat, HalfFloatType);
  tex.mapping = EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

const lacquer = ["#06070a", 0.052, 0] as const;
const felt = ["#8b0a24", 0.91, 0] as const;
const finishes = {
  lacquer,
  fall: lacquer,
  lowered: lacquer,
  barrel: lacquer,
  lid: lacquer,
  lyre: lacquer,
  shadow: ["#080604", 0.82, 0],
  resin: ["#0e1017", 0.222, 0],
  damper: ["#120e0d", 0.166, 0],
  damperCap: ["#0b0c12", 0.133, 0],
  ivory: ["#eeedea", 0.213, 0],
  ivorySide: ["#edeae4", 0.273, 0],
  felt,
  bassFelt: felt,
  trebleFelt: felt,
  wool: ["#f0e2c8", 0.86, 0],
  leather: ["#242123", 0.66, 0],
  spruce: ["#d9aa5d", 0.329, 0],
  maple: ["#c99054", 0.355, 0],
  walnut: ["#764324", 0.52, 0],
  bassBridge: ["#ca955e", 0.49, 0],
  trebleBridge: ["#ca955e", 0.49, 0],
  bassCap: ["#593923", 0.36, 0],
  trebleCap: ["#563929", 0.37, 0],
  bassCut: ["#cb8e55", 0.47, 0],
  trebleCut: ["#e3b67e", 0.46, 0],
  lining: ["#9f532c", 0.223, 0],
  cast: ["#cb9e60", 0.317, 0.52],
  castShade: ["#86592e", 0.391, 0.62],
  castRidge: ["#dfb674", 0.279, 0.71],
  nickel: ["#b6ad98", 0.17, 0.94],
  brass: ["#d9b677", 0.183, 0.956],
  gold: ["#f4cb7a", 0.13, 0.97],
  pedal: ["#edc781", 0.124, 0.98],
  steel: ["#747f90", 0.218, 0.946],
  pinTop: ["#dce2e6", 0.292, 0.86],
  wire: ["#b0b6bf", 0.219, 0.924],
  drawn: ["#ce7c51", 0.332, 0.912],
  copper: ["#ca774e", 0.308, 0.918],
  thread: ["#a2a8b7", 0.38, 0.8],
} as const;
export type Finish = keyof typeof finishes;
export type Mirror = "floor" | "lid" | "fall" | "lyre";
export const reflection = () => ({
  reflected: { value: null as Texture | null },
  canvasSize: { value: new Vector2(1, 1) },
  mirrorNormal: { value: new Vector3(0, 0, 1) },
});
export type Reflections = Record<Mirror, ReturnType<typeof reflection>>;

// Filterable, seeded random values for sub-millimetre pores and fibres.
// Fully generated in memory. All scales are specified in physical space.
export function grainField() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  let seed = 105387;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  const noise = new DataTexture(data, size, size, RGBAFormat);
  noise.minFilter = LinearMipmapLinearFilter;
  noise.magFilter = LinearFilter;
  noise.generateMipmaps = true;
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.needsUpdate = true;
  return noise;
}
const bridgeLine = /*glsl*/ `
    #ifdef BASS
     float t=(P.x+.284)/.393;
     float line=-.530+.223*t-.078*t*(1.-t);
    #else
     float t=(P.x+.535)/1.127;
     float line=-.424+.653*t-.135*t*(1.-t);
    #endif
`;
const wood = /*glsl*/ `
  vec2 grain = vec2(dot(P.xz,vec2(.914,-.405)),dot(P.xz,vec2(.405,.914)));
  #ifdef LINING
   grain=vec2(P.y,P.z+P.x);
  #endif
  #ifdef BRIDGE
    grain=vec2(P.y+.67*(P.z-line),P.x+.18*P.z);
    float plank=3.;
  #else
    float plank=floor(grain.x*10.);
  #endif
  float crosscut=grain.x;
  float run=grain.y;
  vec4 growth=texture2D(grainMap,grain*vec2(.127,.045)+plank*.082)-.5;
  float u=crosscut+.0012*sin(run*7.+plank)+.00043*sin(35.*crosscut+run*16.)+.0012*growth.x;
  u+=.000094*sin(146.*u+run*56.)+.000039*sin(832.*u+run*142.);
  vec4 rays=texture2D(grainMap,vec2(u*1.6,run*.164))-.5;
  float rings=u*2800.+6.*sin(u*84.+plank)+sin(u*273.)+plank*31.+rays.g*1.1;
  float season=sin(rings)*.049-(.11+.095*growth.b)*pow(.5-.5*cos(rings),8.);
  float detail=1.-smoothstep(1.2,5.6,fwidth(rings));
  float stripe=sin(u*610.+plank)*.041+.045*sin(u*238.)+.04*sin(u*56.);
  float board=.042*sin(plank*7.)+.026*cos(plank*14.);
  float split=abs(fract(crosscut*10.+.5)-.5);
  float aa=max(.0004,.56*fwidth(crosscut*10.));
  #if !defined(BRIDGE) && !defined(LINING)
    board-=.241*(1.-smoothstep(.0008-aa,.0008+aa,split))*min(1.,.005/aa);
  #endif
  vec3 fiber=texture2D(grainMap,vec2(u*17.67,run*1.08)).xyz-.5;
  float pores=.24*fiber.r+.166*rays.r-.386*smoothstep(.22,.45,fiber.b);
  vec3 cells=texture2D(grainMap,grain*vec2(36.8,3.6)).xyz-.5;
  float varnish=.024*growth.b+.031*rays.g+.042*detail*season+.013*cells.r;
  pores+=.126*cells.b-.036*cos(rings-1.21)*detail;
  diffuseColor.rgb*=1.+stripe+board+detail*season+pores+growth.y*.22;
  diffuseColor.b*=1.+board+detail*season*.54+.12*growth.b;
`;
const parallax = /*glsl*/ `
  vec3 offset=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz-vec3(0.,.88,0.);
  vec3 limit=mix(vec3(-2.5,-.88,-2.5),vec3(2.5,2.45,2.5),step(vec3(0.),reflectVec));
  vec3 hit=(limit-offset)/(sign(reflectVec)*max(abs(reflectVec),vec3(.00001))+vec3(1e-7));
  reflectVec=normalize(offset+reflectVec*min(hit.x,min(hit.y,hit.z)));
`;

function material(
  f: Finish,
  mirrors: Reflections,
  sky: Sky,
  detail: {
    showroom: { value: boolean };
    study: { value: number };
    interior: boolean;
    strands: boolean;
    parts: { value: Vector3 };
    print: Texture | null;
    grain: DataTexture;
    bass: DataTexture;
    treble: DataTexture;
  },
) {
  const [color, roughness, metalness] = finishes[f];
  const mat = new MeshStandardMaterial({ color, roughness, metalness });
  const polish = finishes[f] === lacquer;
  const bearing = f.endsWith("Cut") || f.endsWith("Cap") || f.endsWith("Felt");
  const contacts =
    f === "cast"
      ? plateContact()
      : bearing
        ? f.startsWith("bass")
          ? detail.bass
          : detail.treble
        : f === "ivory"
          ? keyContact()
          : null;
  if (contacts && !bearing)
    mat.addEventListener("dispose", () => contacts.dispose());
  const mirror =
    f === "fall" || f === "lid" || f === "lyre" ? mirrors[f] : null;
  const bridge = f.endsWith("Cut") || f.endsWith("Bridge") || f.endsWith("Cap");
  const timber = bridge || ["spruce", "maple", "walnut", "lining"].includes(f);
  const cloth = finishes[f] === felt || f === "wool";
  const alloy = ["brass", "gold", "steel", "pedal"].includes(f);
  const pressed = f === "resin" || f === "damper" || f === "damperCap";
  const grainy =
    cloth ||
    alloy ||
    pressed ||
    f === "leather" ||
    f === "cast" ||
    f === "wire" ||
    f === "drawn";
  const winding = f === "copper" || f === "thread";
  mat.name = f;
  mat.customProgramCacheKey = () =>
    JSON.stringify([
      bridge || bearing ? f : null,
      cloth,
      alloy,
      !!contacts,
      metalness > 0.8,
      polish,
      polish && detail.study.value > 0,
      detail.interior && refinable(f) ? f : null,
      detail.strands && isCord(f) ? f : null,
      mirror || f === "barrel" || f === "lowered" ? f : null,
      f === "ivory" || f === "ivorySide" ? f : null,
      timber,
      f === "spruce",
      grainy,
      pressed,
      f === "damperCap" || f === "damper",
      f === "wire" || f === "drawn",
      f === "wool",
      winding,
      f === "lining",
      f === "thread",
      f === "pedal" || f === "brass" || f === "gold" || f === "steel",
      f === "pedal",
    ]);
  mat.onBeforeCompile = (shader) => {
    encodeFilm(shader);
    const inside = detail.interior && refinable(f);
    if (inside) anchorFinish(shader, f);
    if (refinable(f) || f === "wire")
      shader.uniforms.interiorParts = detail.parts;
    // Three reuses the most recently bound table across A → C → A.
    // Keep both distinct samplers bound even in the reference program.
    if (f === "wire") {
      shader.uniforms.bassMap = { value: detail.bass };
      shader.uniforms.trebleMap = { value: detail.treble };
    }
    Object.assign(shader.uniforms, sky);
    // A constant here keeps the original lacquer program bit-exact on
    // Metal. A dormant uniform branch still changes rounding on bevels.
    if (polish || f === "ivory" || f === "ivorySide" || f === "resin") {
      // Three keeps the most recently compiled uniform table when reusing
      // earlier programs. Bind the same object even for the constant in A
      // so that a C → A → B visit can still update the cached B/C shader.
      shader.uniforms.studioStudy = detail.study;
      const decl =
        polish && detail.study.value === 0
          ? "const float studioStudy=0.;"
          : "uniform float studioStudy;";
      shader.fragmentShader = `${decl}\n${shader.fragmentShader}`;
    }
    if (contacts) shader.uniforms.pinVisibility = { value: contacts };
    if (f === "spruce") shader.uniforms.printer = { value: detail.print };
    const litInterior = f === "cast" || f === "spruce";
    if (litInterior)
      shader.fragmentShader = `uniform bool showroom;\n${shader.fragmentShader}`;
    if (
      polish ||
      pressed ||
      f === "pedal" ||
      f === "brass" ||
      f === "gold" ||
      f === "steel" ||
      litInterior
    )
      shader.uniforms.showroom = detail.showroom;
    if (timber || grainy || polish)
      shader.uniforms.grainMap = { value: detail.grain };
    const contact = bearing ? bearingShader : f === "cast" ? plateShader : "";
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\n${inside ? interiorSky : skyShader}${contacts ? "uniform sampler2D pinVisibility;" : ""}${timber || grainy || polish ? "uniform sampler2D grainMap;" : ""}${f === "spruce" ? "uniform sampler2D printer;" : ""}`,
      )
      .replace(
        "#include <aomap_fragment>",
        inside ? interiorShadow(f, applySky, contact) : applySky + contact,
      );
    if (polish || pressed || metalness > 0.8) {
      let env = ShaderChunk.envmap_physical_pars_fragment.replace(
        "vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec",
        `${parallax}vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec`,
      );
      if (polish) {
        env =
          "uniform bool showroom;\n" +
          roomShader +
          studioLights +
          env
            .replace(
              "vec3 offset=cameraPosition",
              `vec3 outgoingRay=reflectVec;
           vec3 offset=cameraPosition`,
            )
            .replace(
              /roughnessToMip\( roughness \) \);/,
              `roughnessToMip( roughness ) );
           vec3 lightCard=enclosure(offset+vec3(0.,.88,0.),outgoingRay,showroom);
           if(!showroom){
             // Broad foreground scrim subtends the front of the desk.
             float card=exp(-19.*pow(abs(outgoingRay.x+.817),2.)-29.*pow(abs(outgoingRay.y-.147),2.));
             float slit=exp(-46.*pow(abs(outgoingRay.x+.868),2.)-12.*pow(abs(outgoingRay.y-.45),2.));
             lightCard+=vec3(.809,.918,1.07)*smoothstep(.2,.48,outgoingRay.z)*(.486*card+.729*slit);
           }
           if(showroom){
             vec3 floorRay=offset+vec3(0.,.88,0.)-outgoingRay*(offset.y+.88)/min(-.0001,outgoingRay.y);
             float down=smoothstep(.064,.31,-outgoingRay.y)*smoothstep(-1.165,-1.147,floorRay.z+.04*floorRay.x);
             down*=1.-smoothstep(3.43,3.46,floorRay.x);
             lightCard=mix(lightCard,lightCard*vec3(.42,.451,.728)+vec3(.018,.021,.051),down);
             // Secondary return off the polished floor, from the ceiling strip.
             float gloss=gauss(floorRay.z-2.19,.114)*gauss(floorRay.x+1.31,1.427);
             float patchLight=gauss(floorRay.z-2.62,.419)*gauss(floorRay.x+.979,.228);
             lightCard+=down*vec3(.36,.491,.79)*(.61*gloss+.941*patchLight);
             lightCard*=vec3(.721,.861,1.194);
             // Darker fill from the curtained side of the room.
             lightCard*=1.-.29*smoothstep(.26,.66,-outgoingRay.x)*smoothstep(.15,.44,outgoingRay.z);
             float kick=exp(-382.*(outgoingRay.y-.248)*(outgoingRay.y-.248))*smoothstep(.61,.96,outgoingRay.z);
             lightCard+=vec3(1.48,1.88,3.32)*kick;
             float reveal=gauss(outgoingRay.y-.107,.053)*smoothstep(.42,.82,outgoingRay.x);
             lightCard+=vec3(2.12,2.66,4.14)*reveal*smoothstep(.03,.51,outgoingRay.z);
             lightCard+=vec3(1.68,1.99,2.43)*gauss(outgoingRay.x-.61,.063)*gauss(outgoingRay.y-.638,.094)*smoothstep(.1,.32,-outgoingRay.z);
           }
           ${
             f === "lowered"
               ? `
           // Occlude the distant wall where a ray from the closed
           // fallboard actually meets the black front rail behind it.
           vec3 at=offset+vec3(0.,.88,0.);
           vec3 railPoint=at+outgoingRay*(.5265-at.z)/min(-.0001,outgoingRay.z);
           if(outgoingRay.z<0. && abs(railPoint.x)<.68 && railPoint.y>.751 && railPoint.y<.959){
             float feather=max(.0004,.75*fwidth(railPoint.y));
             float line=1.-smoothstep(.002-feather,.002+feather,abs(railPoint.y-.936));
             lightCard=mix(vec3(.019,.024,.044)+.037*lightCard,vec3(.69,.86,1.31),line);
           }
           `
               : f === "barrel"
                 ? `
           // The underside of the rounded return catches a second, thin
           // distorted keyboard. Trace the bearing plane in world space.
           vec3 at=offset+vec3(0.,.88,0.);
           vec3 hitKey=at+outgoingRay*(.742-at.y)/min(outgoingRay.y,-.00001);
           float pitch=hitKey.x/.02372;
           float feather=fwidth(pitch)*.52;
           float stepKey=mod(floor(pitch+.5)+26.,7.);
           float sharp=step(.51,abs(stepKey-2.))*step(.51,abs(stepKey-5.));
           float black=(1.-smoothstep(.17-feather,.23+feather,abs(fract(pitch+.5)-.5)))*sharp;
           if(outgoingRay.y<0. && abs(hitKey.x)<.616 && hitKey.z>.58 && hitKey.z<.731)
              lightCard=mix(vec3(3.21,4.07,6.64),vec3(.024),black*step(hitKey.z,.68));
           `
                 : ""
           }
           float filterWidth=length(fwidth(outgoingRay));
           float blend=smoothstep(.03,.24,filterWidth);
           if(studioStudy>0.5) {
             float side = abs(transformNormalByInverseViewMatrix(normal,viewMatrix).x);
             float spread = studioStudy>1.5 ? smoothstep(.5,.91,side) : 0.;
             studioLight(lightCard,offset+vec3(0.,.88,0.),outgoingRay,spread);
             // Limit peak radiance of the studio lamps, especially where a
             // bevel spans several reflected directions per pixel.
             lightCard /= 1.+(.094+.4*smoothstep(.004,.08,filterWidth))*lightCard;
             if(studioStudy>1.5) {
               // Polished black: return the softbox with a cool clear surface,
               // reserving the darkest values for the absorbent layer below.
               float skim = 1.-clamp(dot(viewDir,normal),0.,1.);
               float returnLight = dot(lightCard,vec3(.2126,.7152,.0722));
               float depth = mix(.55,1.21,smoothstep(.22,2.4,returnLight));
               lightCard *= vec3(.965,.997,1.066)*depth*(1.+.38*skim);
             }
           }
           envMapColor.rgb=mix(lightCard*(showroom?1.45:1.19),envMapColor.rgb,mix(.07,.96,blend));`,
            );
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
            vec3 localP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
            vec2 tangential=vec2(localP.x+.741*localP.y,localP.z-.411*localP.y);
            vec3 ripple=texture2D(grainMap,tangential*.069).xyz-.5;
            vec3 polish=texture2D(grainMap,tangential*4.05).xyz-.5;
            normal=normalize(normal+mat3(viewMatrix)*(.00235*ripple+.00053*polish));
            roughnessFactor=clamp(roughnessFactor+ripple.y*.01,.049,.19);
            if(studioStudy>1.5){
              diffuseColor.rgb*=vec3(.73,.74,.77);
              roughnessFactor=clamp(.051+ripple.x*.009+polish.y*.003,.046,.09);
            }`,
        );
      }
      if (f === "pedal" || f === "brass" || f === "gold" || f === "steel") {
        env =
          "uniform bool showroom;\n" +
          env.replace(
            /roughnessToMip\( roughness \) \);/,
            `roughnessToMip( roughness ) );
            if(showroom)envMapColor.rgb*=vec3(${f === "pedal" ? ".48,1.035,2.64" : ".75,1.17,1.98"});`,
          );
      }
      if (pressed) {
        env =
          "uniform bool showroom;\n" +
          env
            .replace(
              "vec3 offset=cameraPosition",
              "vec3 original=reflectVec; vec3 offset=cameraPosition",
            )
            .replace(
              /roughnessToMip\( roughness \) \);/,
              `roughnessToMip( roughness ) );
           float window=exp(-19.*(original.y-.353)*(original.y-.353))*smoothstep(-.13,.636,original.z);
           float top=exp(-56.*(original.y-.68)*(original.y-.68))*smoothstep(.23,.883,-original.z);
           envMapColor.rgb+=vec3(.57,.742,1.19)*(.84*window+.51*top);
           ${
             f === "resin"
               ? `
           if(studioStudy>1.5) {
             // Soft sheen across the existing crowned black keys. Its width
             // depends on the reflected normal, not the screen position.
             float shoulder=exp(-33.*(original.z+.635)*(original.z+.635));
             float edge=exp(-16.*(original.y-.365)*(original.y-.365));
             envMapColor.rgb+=vec3(.655,.864,1.26)*(2.06*shoulder*smoothstep(.04,.36,original.y)+2.1*edge*smoothstep(.13,.68,original.z));
           }`
               : ""
           }
           if(showroom){
            float glint=exp(-96.*(original.y-.475)*(original.y-.475))*smoothstep(-.53,.61,original.z);
            // Low return from the horizontal wall panels on the sloping
            // key fronts. Its angle follows the lens and the radius.
            glint+=exp(-71.*(original.y-.246)*(original.y-.246))*smoothstep(.36,.88,original.z)*.92;
            glint+=exp(-630.*(original.y-.84)*(original.y-.84))*smoothstep(.14,.46,-original.z)*1.13;
            envMapColor.rgb=envMapColor.rgb*vec3(.26,.317,.56)+vec3(.45,.611,1.11)*glint*3.03+vec3(.69,.82,1.3)*3.49*exp(-34.*(original.y-.064)*(original.y-.064))*smoothstep(.63,.89,original.z);
            ${
              f === "damperCap" || f === "damper"
                ? `
            float whiteStrip=exp(-360.*(original.z+.112)*(original.z+.112));
            float bounce=exp(-42.*(original.z+.078)*(original.z+.078));
            envMapColor.rgb+=vec3(.524,1.82,3.8)*smoothstep(.15,.832,original.y)*(1.28*bounce+3.1*whiteStrip);
            `
                : ""
            }
           }`,
            );
      }
      if (mirror) {
        Object.assign(shader.uniforms, mirror);
        env = `uniform sampler2D reflected;uniform vec2 canvasSize;uniform vec3 mirrorNormal;\n${env.replace(
          "return envMapColor.rgb * envMapIntensity;",
          `vec2 uv=gl_FragCoord.xy/canvasSize;
      uv.x=1.-uv.x;
      vec2 d=.365/canvasSize;
      vec4 local=.25*(texture2D(reflected,uv+d)+texture2D(reflected,uv-d)
        +texture2D(reflected,uv+vec2(-d.x,d.y))+texture2D(reflected,uv+vec2(d.x,-d.y)));
      float alignment=dot(transformNormalByInverseViewMatrix(normal,viewMatrix),mirrorNormal);
      local*=smoothstep(.989,.999,alignment);
      ${
        f === "fall"
          ? `
      if(studioStudy>1.5){
        // The fallboard's mirror remains registered to the swinging key.
        // Reduce the milky return from the white fronts at the far lip.
        vec3 surface=offset+vec3(0.,.88,0.);
        float lip=surface.z+outgoingRay.z*(.742-surface.y)/min(-.0001,outgoingRay.y);
        float fade=smoothstep(.637,.717,lip);
        local.rgb*=vec3(.812,.897,1.062)*mix(1.04,.099,fade);
      }`
          : ""
      }
      return envMapColor.rgb*envMapIntensity*(1.-local.a)+local.rgb*(showroom?
        ${f === "fall" ? "vec3(1.74,2.41,3.87)" : f === "lyre" ? "vec3(6.3,9.12,12.5)" : "vec3(.312,.515,.914)"}
        :vec3(${f === "fall" ? "2.73" : f === "lyre" ? "4.6" : "1.45"}));`,
        )}`;
      }
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <envmap_physical_pars_fragment>",
        env,
      );
    }
    if (f === "ivory" || f === "ivorySide") {
      shader.fragmentShader = `uniform bool showroom;\n${shader.fragmentShader}`;
      shader.uniforms.showroom = detail.showroom;
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    vec3 ivoryPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    float index=ivoryPoint.x/.02372;
    if(studioStudy>1.5){
      diffuseColor.rgb*=vec3(1.017,1.035,1.069);
    }
    if(showroom)diffuseColor.rgb*=vec3(1.09,1.22,1.32);
    float warmth=fract(sin(floor(index)*15.251)*573.7)-.5;
    float seam=abs(fract(index)-.5);
    diffuseColor.rgb*=(1.-.17*smoothstep(.39,.496,seam))*vec3(1.+warmth*.028,1.+warmth*.033,1.+warmth*.052);
    ${
      f === "ivory"
        ? `
    float back=smoothstep(.565,.715,ivoryPoint.z);
    float nearSharp=texture2D(pinVisibility,(ivoryPoint.xz-vec2(-.64,.58))/vec2(1.28,.16)).r;
    diffuseColor.rgb*=(.75+.25*back)*nearSharp*(1.-.235*exp(-abs(ivoryPoint.z-.585)/.0053));
    if(studioStudy>1.5){
      diffuseColor.rgb*=mix(.91,1.027,back);
    }`
        : `
    float lip=abs(ivoryPoint.y-.7382);
    diffuseColor.rgb*=(.651+.349*smoothstep(0.,.0042,lip))*(.74+.26*smoothstep(.716,.728,ivoryPoint.y));`
    }
    `,
      );
    }
    if (detail.strands && isCord(f)) {
      cordShader(f, shader);
      return;
    }
    if (inside && (f === "pinTop" || f === "thread" || f === "steel")) {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `${hardwareLight(f)}\n#include <opaque_fragment>`,
      );
    }
    if (inside && f === "spruce") {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `${spruceLight}\n#include <opaque_fragment>`,
      );
    }
    if (inside && f === "castRidge") {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n diffuseColor.rgb *= vec3(1.,1.129,1.364);",
      );
    }
    if (inside && f === "cast") {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `${castingLight}\n#include <opaque_fragment>`,
      );
    } else if (f === "cast") {
      // The oblique glint belongs to the enamel. Evaluate the broad ceiling
      // return on the curved fillet, over the micro-grain of the casting.
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        vec3 n=transformNormalByInverseViewMatrix(normal,viewMatrix);
        vec3 v=transformNormalByInverseViewMatrix(normalize(vViewPosition),viewMatrix);
        vec3 rv=reflect(-v,n);
        float sweep=exp(-19.*pow(abs(rv.x-.44),2.)-5.*pow(abs(rv.z+.33),2.));
        float window=exp(-46.*pow(abs(rv.x+.62),2.)-6.*pow(abs(rv.z+.09),2.));
        float grazing=pow(max(0.,1.-abs(dot(n,v))),2.);
        float edge=smoothstep(.05,.4,length(n.xz));
        outgoingLight*=mix(.67,1.,smoothstep(.21,.98,n.y));
        outgoingLight+=vec3(1.,.876,.693)*(.84*window+1.45*sweep+.27*grazing)*(.41+.59*sky)*edge*max(.15,rv.y+.28);
        #include <opaque_fragment>`,
      );
    }
    if (timber || grainy || winding) {
      let code = inside
        ? "vec3 P=workshopPoint;\n"
        : "vec3 P=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;\n";
      if (litInterior)
        code +=
          f === "cast"
            ? `if(showroom) diffuseColor.rgb*=vec3(1.13,1.68,3.12);\n`
            : `if(showroom) diffuseColor.rgb*=vec3(1.41,1.81,1.57);\n`;
      if (bridge || bearing)
        code += `#define BRIDGE\n${f.startsWith("bass") ? "#define BASS\n" : ""}${bridgeLine}`;
      if (inside && f === "spruce") code += soundboardWood;
      else if (inside && bridge) code += bridgeWood(f);
      else if (timber)
        code += (f === "lining" ? "#define LINING\n" : "") + wood;
      if (f === "spruce")
        code += `
        vec2 face=(P.xz-vec2(.024,.081))/vec2(.207,-.15525)+.5;
        float ink=texture2D(printer,face).a*step(.828,P.y);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.029,.059,.074),ink*.96);
      `;
      if (grainy)
        code += `
   vec2 surfaceUv=vec2(P.x+P.y*.73,P.z-P.y*.619);
   vec3 speck=texture2D(grainMap,surfaceUv*22.4).rgb-.5;
   vec3 fleck=texture2D(grainMap,surfaceUv*5.26).rgb-.5;
   vec3 grainNormal=speck*.78+fleck*.55;
   float surfaceNoise=grainNormal.r;
   diffuseColor.rgb*=1.+${cloth ? ".81" : alloy || pressed || f === "wire" || f === "drawn" ? ".084" : ".26"}*surfaceNoise;
   ${
     cloth
       ? `// Interlocked nap. Rotate each fibre family independently in world
   // coordinates, then attenuate the short strands with the grain mip chain.
   mat2 warp=mat2(.783,.622,-.622,.783);
   vec2 tuft=surfaceUv+fleck.xz*.00012;
   vec3 strands=texture2D(grainMap,(warp*tuft)*vec2(3.21,31.7)).rgb-.5;
   vec3 hooks=texture2D(grainMap,(tuft*warp)*vec2(4.9,27.3)).rgb-.5;
   float tips=smoothstep(.16,.45,strands.x+hooks.z*.7);
   float valley=1.-smoothstep(-.43,-.29,hooks.b+.45*speck.b);
   diffuseColor.rgb*=max(.41,1.+.42*strands.x+.24*fleck.g+.29*hooks.b+.42*tips-.35*valley);
   grainNormal+=.64*strands+.38*hooks;
   ${
     f === "wool"
       ? `
   float seat=min(abs(P.y-.9183),abs(P.y-.8975));
   float toe=min(abs(P.y-.910),abs(P.y-.8886));
   float lint=mix(.582,1.,smoothstep(.0005,.0039,seat));
   lint*=.744+.256*smoothstep(.0005,.0029,toe);
   diffuseColor.rgb*=lint;
   `
       : ""
   }`
       : ""
   }
   ${
     alloy || pressed || f === "wire" || f === "drawn"
       ? `float polishMark=texture2D(grainMap,surfaceUv*vec2(.98,37.24)).b-.5;
   diffuseColor.rgb*=1.+.073*polishMark;`
       : ""
   }`;
      if (inside && f === "cast") code += castBase;
      if (f === "copper") {
        // The local Y axis is the actual string, regardless of its angle over
        // the bridge. Unwrap the helix without an angular discontinuity.
        const varying = "varying vec3 helix;varying vec3 wireAxis;\n";
        shader.vertexShader =
          varying +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
    #ifdef USE_INSTANCING
     vec3 axis=instanceMatrix[1].xyz;
     float pitch=.831-(1.54-length(instanceMatrix[0].xyz))*(.4/.52);
     helix=vec3(normal.xz,(position.y+.5)*floor(length(axis)/pitch+.5)*6.2831853);
     wireAxis=normalize(mat3(modelMatrix)*axis);
    #endif`,
          );
        shader.fragmentShader = varying + shader.fragmentShader;
        code += `
     float coil=helix.z;
     vec2 unit=normalize(helix.xy);
     vec2 windingPhase=vec2(cos(coil),-sin(coil));
     float wrap=clamp(dot(unit,windingPhase),-1.,1.);
     float stepSize=fwidth(coil);
     float edge=1.-smoothstep(1.15,3.97,stepSize);
     float slope=unit.y*windingPhase.x-unit.x*windingPhase.y;
     // Finite highlights from the rounded copper leave a soft cusp at
     // the seam. Cap the slope of the reconstructed normal in that cusp.
     float wave=-slope*(.92-.32*wrap)*edge;
     float valley=1.-smoothstep(-1.07,-.473,wrap);
     diffuseColor.rgb*=.91+edge*(.061+.11*wrap-.327*valley);
     float age=sin(P.x*621.+P.z*108.71+P.y*216.21)*.036;
     diffuseColor.rgb*=(1.+.027*sin(coil*.034)+.014*cos(coil*.097))+age*vec3(.49,1.03,1.54);
     `;
      }
      if (f === "thread")
        code += `
    float coil=P.y*5511.;
    float wave=sin(coil)*(1.-smoothstep(1.8,5.4,fwidth(coil)));
    diffuseColor.rgb*=.963+.17*wave;`;
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n${code}`,
      );
      if (inside && f === "cast")
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>\n${castingNormal}`,
        );
      else if (grainy)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
   ${f === "resin" ? "if(studioStudy>1.5)roughnessFactor=.193;" : ""}
   roughnessFactor=clamp(roughnessFactor+${pressed ? ".017*surfaceNoise+.014*polishMark" : alloy || f === "wire" || f === "drawn" ? ".052*surfaceNoise+.038*polishMark" : ".138*surfaceNoise"},.045,1.);
   normal=normalize(normal+mat3(viewMatrix)*grainNormal*${cloth ? ".42" : pressed ? ".0041" : alloy || f === "wire" || f === "drawn" ? ".015" : ".109"});`,
        );
      if (cloth)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        float fuzz=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
        outgoingLight+=diffuseColor.rgb*(.063+.33*tips)*fuzz;
        #include <opaque_fragment>`,
        );
      if (inside && timber)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\n" +
            (f === "spruce" ? boardNormal : bridgeNormal),
        );
      else if (timber)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          roughnessFactor=clamp(roughnessFactor+.23*pores+varnish,.08,.92);
          normal=normalize(normal+mat3(viewMatrix)*vec3(fiber.g+.25*cells.r,rays.b,fiber.r)*.049+mat3(viewMatrix)*vec3(.914,0.,-.405)*varnish*.38);`,
        );
      if (winding)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
   normal=normalize(normal+mat3(viewMatrix)*${f === "thread" ? "vec3(0.,1.,0.)" : "wireAxis"}*${f === "copper" ? ".474" : ".31"}*wave);`,
        );
    }
  };
  return mat;
}
export function surfaces(
  mirrors: Reflections,
  sky: Sky,
  room: { showroom: { value: boolean }; grain: DataTexture },
) {
  const detail = {
    ...room,
    study: { value: 0 },
    interior: false,
    strands: false,
    parts: { value: new Vector3(1, 1, 1) },
    print: transfer(),
    bass: bridgeContact(true),
    treble: bridgeContact(false),
  };
  const finishesByName = Object.fromEntries(
    (Object.keys(finishes) as Finish[]).map((f) => [
      f,
      material(f, mirrors, sky, detail),
    ]),
  ) as Record<Finish, MeshStandardMaterial>;
  finishesByName.spruce.addEventListener("dispose", () => {
    detail.print?.dispose();
    for (const texture of [detail.grain, detail.bass, detail.treble])
      texture.dispose();
  });
  function setLook(
    look: StudioLook,
    parts: readonly [number, number, number] = [1, 1, 1],
    strands = false,
  ) {
    detail.parts.value.set(...parts);
    if (detail.strands !== strands) {
      detail.strands = strands;
      for (const f of Object.keys(finishes) as Finish[])
        if (isCord(f)) finishesByName[f].needsUpdate = true;
    }
    const interior = look === "interieur";
    if (detail.interior !== interior) {
      detail.interior = interior;
      for (const f of Object.keys(finishes) as Finish[])
        if (refinable(f)) finishesByName[f].needsUpdate = true;
    }
    const changedRig = (look === "A") !== (detail.study.value === 0);
    detail.study.value = look === "A" ? 0 : look === "B" ? 1 : 2;
    // B and C share a program. Only entering/leaving A has to rebind
    // lacquer variants. Three caches both, including the mirror samplers.
    if (changedRig)
      for (const f of Object.keys(finishes) as Finish[])
        if (finishes[f] === lacquer) finishesByName[f].needsUpdate = true;
    return changedRig;
  }
  return { materials: finishesByName, setLook };
}
