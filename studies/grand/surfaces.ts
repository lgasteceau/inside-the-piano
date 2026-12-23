import {
  bridgeContact,
  bearingShader,
  pinContact,
  keyContact,
  contactShader,
} from "./contact";
import { applySky, skyShader, type visibility } from "./visibility";
import {
  DataTexture,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  DataUtils,
  MeshStandardMaterial,
  ShaderChunk,
  Vector2,
  Vector3,
  type Texture,
} from "three";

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

const lacquer = ["#0a0c0f", 0.068, 0] as const;
const felt = ["#8b0a24", 0.91, 0] as const;
const finishes = {
  lacquer,
  fall: lacquer,
  lid: lacquer,
  lyre: lacquer,
  shadow: ["#080604", 0.82, 0],
  resin: ["#111114", 0.265, 0],
  damper: ["#120e0d", 0.21, 0],
  ivory: ["#e3e1da", 0.26, 0],
  ivorySide: ["#e4dfd5", 0.31, 0],
  felt,
  bassFelt: felt,
  trebleFelt: felt,
  wool: ["#f0e2c8", 0.86, 0],
  leather: ["#242123", 0.66, 0],
  spruce: ["#deb370", 0.58, 0],
  maple: ["#c99054", 0.48, 0],
  walnut: ["#764324", 0.52, 0],
  bassBridge: ["#ca955e", 0.49, 0],
  trebleBridge: ["#ca955e", 0.49, 0],
  bassCap: ["#734328", 0.42, 0],
  trebleCap: ["#734328", 0.42, 0],
  lining: ["#a95b25", 0.34, 0],
  cast: ["#b78649", 0.34, 0.625],
  castShade: ["#805227", 0.43, 0.73],
  castRidge: ["#e1ae67", 0.261, 0.78],
  brass: ["#e5bf7d", 0.164, 0.95],
  gold: ["#f4cb7a", 0.13, 0.97],
  pedal: ["#edc781", 0.124, 0.98],
  steel: ["#929aa6", 0.204, 0.95],
  pinTop: ["#dce2e6", 0.292, 0.86],
  wire: ["#bfc4cd", 0.194, 0.88],
  copper: ["#c47147", 0.239, 0.91],
  thread: ["#a2a8b7", 0.38, 0.8],
} as const;
export type Finish = keyof typeof finishes;
export type Mirror = "lid" | "fall" | "lyre";
export const reflection = () => ({
  reflected: { value: null as Texture | null },
  canvasSize: { value: new Vector2(1, 1) },
  mirrorNormal: { value: new Vector3(0, 0, 1) },
});
export type Reflections = Record<Mirror, ReturnType<typeof reflection>>;

// Filterable, seeded random values for sub-millimetre pores and fibres.
// Fully generated in memory. All scales are specified in physical space.
function grainField() {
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
  vec3 fiber=texture2D(grainMap,vec2(u*17.67,run*1.08)).xyz-.5;
  float pores=.24*fiber.r+.16*rays.r-.34*smoothstep(.22,.45,fiber.b);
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
    grain: DataTexture;
    bass: DataTexture;
    treble: DataTexture;
  },
) {
  const [color, roughness, metalness] = finishes[f];
  const mat = new MeshStandardMaterial({ color, roughness, metalness });
  const polish = finishes[f] === lacquer;
  const bearing = f.endsWith("Cap") || f.endsWith("Felt");
  const contacts =
    f === "cast"
      ? pinContact()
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
  const bridge = f.endsWith("Bridge") || f.endsWith("Cap");
  const timber = bridge || ["spruce", "maple", "walnut", "lining"].includes(f);
  const cloth = finishes[f] === felt || f === "wool";
  const alloy = ["brass", "gold", "steel", "pedal"].includes(f);
  const grainy = cloth || alloy || f === "leather" || f === "cast";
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
      mirror ? f : null,
      f === "ivory" || f === "ivorySide" ? f : null,
      timber,
      grainy,
      winding,
      f === "lining",
      f === "thread",
    ]);
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, sky);
    if (contacts) shader.uniforms.pinVisibility = { value: contacts };
    if (timber || grainy) shader.uniforms.grainMap = { value: detail.grain };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\n${skyShader}${contacts ? "uniform sampler2D pinVisibility;" : ""}${timber || grainy ? "uniform sampler2D grainMap;" : ""}`,
      )
      .replace(
        "#include <aomap_fragment>",
        applySky +
          (bearing ? bearingShader : f === "cast" ? contactShader : ""),
      );
    if (polish || metalness > 0.8) {
      let env = ShaderChunk.envmap_physical_pars_fragment.replace(
        "vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec",
        `${parallax}vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec`,
      );
      if (mirror) {
        Object.assign(shader.uniforms, mirror);
        env = `uniform sampler2D reflected;uniform vec2 canvasSize;uniform vec3 mirrorNormal;\n${env.replace(
          /roughnessToMip\( roughness \) \);\s*return envMapColor.rgb \* envMapIntensity;/,
          `roughnessToMip( roughness ) );
      vec2 uv=gl_FragCoord.xy/canvasSize;
      uv.x=1.-uv.x;
      vec2 d=.54/canvasSize;
      vec4 local=.25*(texture2D(reflected,uv+d)+texture2D(reflected,uv-d)
        +texture2D(reflected,uv+vec2(-d.x,d.y))+texture2D(reflected,uv+vec2(d.x,-d.y)));
      float alignment=dot(transformNormalByInverseViewMatrix(normal,viewMatrix),mirrorNormal);
      local*=smoothstep(.989,.999,alignment);
      return envMapColor.rgb*envMapIntensity*(1.-local.a)+local.rgb*${f === "fall" ? "2.5" : f === "lyre" ? "3.65" : "1.33"};`,
        )}`;
      }
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <envmap_physical_pars_fragment>",
        env,
      );
    }
    if (f === "ivory" || f === "ivorySide") {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    vec3 ivoryPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    float index=ivoryPoint.x/.02372;
    float warmth=fract(sin(floor(index)*15.251)*573.7)-.5;
    float seam=abs(fract(index)-.5);
    diffuseColor.rgb*=(1.-.27*smoothstep(.37,.49,seam))*vec3(1.+warmth*.028,1.+warmth*.033,1.+warmth*.052);
    ${
      f === "ivory"
        ? `
    float back=smoothstep(.565,.715,ivoryPoint.z);
    float nearSharp=texture2D(pinVisibility,(ivoryPoint.xz-vec2(-.64,.58))/vec2(1.28,.16)).r;
    diffuseColor.rgb*=(.67+.33*back)*nearSharp;`
        : `
    float lip=abs(ivoryPoint.y-.7382);
    diffuseColor.rgb*=(.79+.21*smoothstep(0.,.006,lip))*(.74+.26*smoothstep(.716,.728,ivoryPoint.y));`
    }
    `,
      );
    }
    if (timber || grainy || winding) {
      let code =
        "vec3 P=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;\n";
      if (bridge || bearing)
        code += `#define BRIDGE\n${f.startsWith("bass") ? "#define BASS\n" : ""}${bridgeLine}`;
      if (timber) code += (f === "lining" ? "#define LINING\n" : "") + wood;
      if (grainy)
        code += `
   vec2 surfaceUv=vec2(P.x+P.y*.73,P.z-P.y*.619);
   vec3 speck=texture2D(grainMap,surfaceUv*22.4).rgb-.5;
   vec3 fleck=texture2D(grainMap,surfaceUv*5.26).rgb-.5;
   vec3 grainNormal=speck*.78+fleck*.55;
   float surfaceNoise=grainNormal.r;
   diffuseColor.rgb*=1.+${cloth ? ".74" : alloy ? ".084" : ".26"}*surfaceNoise;
   ${
     cloth
       ? `vec3 strands=texture2D(grainMap,surfaceUv*vec2(4.3,25.9)).rgb-.5;
   diffuseColor.rgb*=1.+.43*strands.x+.26*fleck.g;`
       : ""
   }
   ${
     alloy
       ? `float polishMark=texture2D(grainMap,surfaceUv*vec2(.98,37.24)).b-.5;
   diffuseColor.rgb*=1.+.073*polishMark;`
       : ""
   }`;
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
     float pitch=.56+.29*length(instanceMatrix[0].xyz);
     helix=vec3(normal.xz,position.y*length(axis)*6.2831853/pitch);
     wireAxis=normalize(mat3(modelMatrix)*axis);
    #endif`,
          );
        shader.fragmentShader = varying + shader.fragmentShader;
        code += `
     float coil=helix.z;
     float wrap=dot(helix.xy,vec2(cos(coil),sin(coil)));
     float wave=wrap*(1.-smoothstep(1.35,4.6,fwidth(coil)));
     diffuseColor.rgb*=.962+.219*wave;`;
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
      if (grainy)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
   roughnessFactor=clamp(roughnessFactor+${alloy ? ".081*surfaceNoise+.065*polishMark" : ".138*surfaceNoise"},.045,1.);
   normal=normalize(normal+mat3(viewMatrix)*grainNormal*${cloth ? ".41" : alloy ? ".018" : ".11"});`,
        );
      if (timber)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          roughnessFactor=clamp(roughnessFactor+.29*pores+.034*growth.r,.08,.92);
          normal=normalize(normal+mat3(viewMatrix)*vec3(fiber.g,rays.b,fiber.r)*.055);`,
        );
      if (winding)
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
   normal=normalize(normal+mat3(viewMatrix)*${f === "thread" ? "vec3(0.,1.,0.)" : "wireAxis"}*.31*wave);`,
        );
    }
  };
  return mat;
}
export function surfaces(mirrors: Reflections, sky: Sky) {
  const detail = {
    grain: grainField(),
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
    for (const texture of Object.values(detail)) texture.dispose();
  });
  return finishesByName;
}
