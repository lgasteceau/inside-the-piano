import { Color, MeshStandardMaterial } from "three";
import { encodeFilm } from "../grand-d/film";
import type { Finish } from "../grand-d/surfaces";
import { ambientShader, type Proximity } from "./light";
import type { Palette } from "./partition";

const definition: Partial<Record<Finish, [string, number, number]>> = {
  maple: ["#deb276", 0.46, 0],
  walnut: ["#835336", 0.46, 0],
  bassCut: ["#cb965e", 0.76, 0],
  lining: ["#8b4b2e", 0.7, 0],
  ivory: ["#f3efe0", 0.23, 0],
  ivorySide: ["#e5e0d1", 0.29, 0],
  gold: ["#e8bd73", 0.21, 0.88],
  brass: ["#cf9d57", 0.25, 0.84],
  felt: ["#a31c37", 0.87, 0],
  wool: ["#f3e8d0", 0.84, 0],
  shadow: ["#251f1b", 0.73, 0],
  leather: ["#503b33", 0.62, 0],
  steel: ["#747678", 0.3, 0.77],
  wire: ["#9ca3a9", 0.2, 0.86],
  drawn: ["#c47c4c", 0.27, 0.85],
  pinTop: ["#949495", 0.27, 0.83],
  thread: ["#88888e", 0.22, 0.81],
  nickel: ["#aab0b1", 0.21, 0.91],
  cast: ["#42403b", 0.4, 0.74],
  castShade: ["#352b24", 0.54, 0.23],
  damper: ["#241d17", 0.23, 0.12],
  damperCap: ["#100e10", 0.116, 0.02],
};
// Material coordinates follow the articulated piece. Grain never swims
// across it, including the metal and fibre detail around the checking tail.
const noise = `
varying vec3 keyStock;
float kh(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float kn(vec3 p){
 vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(
 mix(mix(kh(i),kh(i+vec3(1,0,0)),u.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),u.x),u.y),
 mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),u.x),mix(kh(i+vec3(0,1,1)),kh(i+1.),u.x),u.y),u.z);
}`;
function grain(f: Finish, part: string) {
  if (f === "maple" || f === "walnut")
    return `
 vec3 p=keyStock.${part === "hammer" || part === "jack" ? "xzy" : "xyz"};
 ${part === "hammer" ? "if(keyStock.z>319. && keyStock.y<849.)p=vec3(keyStock.x,keyStock.y+.3162*keyStock.z,keyStock.z);" : ""}
 float t=p.y+p.x*.126+kn(p*.047)*1.46+kn(p*.123)*.44;
 float fiber=.65*kn(vec3(p.x*.62,t*2.48,p.z*.075))+.35*kn(vec3(p.x*.24,t*6.17,p.z*.23));
 float dark=pow(abs(sin(t*1.77+kn(p*.087)*1.96)),8.);
 float detail=1.-smoothstep(.19,.77,length(fwidth(p)));
 diffuseColor.rgb*=mix(vec3(1.),vec3(.974,.947,.92)+vec3(.25,.36,.445)*(fiber-.35)-dark*vec3(.038,.069,.096),detail);
 diffuseColor.rgb*=.833+.236*kn(p*vec3(.2,.3,.034))+.059*kn(p*vec3(4.,8.,.61));`;
  if (["wool", "felt", "lining", "leather", "bassCut"].includes(f))
    return `
 vec3 p=keyStock;
 float nearFibre=1.-smoothstep(.15,.83,length(fwidth(p)));
 float fiber=kn(p*vec3(9.,6.2,2.4));
 float mottling=kn(p*.77);
 float fleck=kn(p*vec3(4.62,2.1,8.7));
 diffuseColor.rgb*=.908+.172*mottling+nearFibre*((fiber-.53)*.557+(fleck-.5)*.216);`;
  if ((definition[f]?.[2] ?? 0) > 0.6)
    return `
 float dust=kn(keyStock*vec3(5.,1.4,6.1));
 diffuseColor.rgb*=.948+.104*dust;`;
  return "";
}
export function finishSet(part: string, near: Proximity) {
  const made: MeshStandardMaterial[] = [];
  const palette = new Proxy({} as Palette, {
    get(target, name: Finish) {
      if (target[name]) return target[name];
      const [color, roughness, metalness] = definition[name] ?? [
        "#655549",
        0.63,
        0,
      ];
      const m = new MeshStandardMaterial({ color, roughness, metalness });
      if (name === "maple" && part === "key") m.color.set("#dfbb88");
      if (name === "wool" && part === "hammer") m.color.set("#e7d8bd");
      if (name === "ivory") m.color.set("#f2f1e8");
      if (name === "wire") {
        m.color.set("#777b82");
        m.roughness = 0.156;
      }
      const detail = grain(name, part);
      m.onBeforeCompile = (shader) => {
        encodeFilm(shader);
        Object.assign(shader.uniforms, near);
        shader.fragmentShader = `${ambientShader}\n${shader.fragmentShader.replace("#include <opaque_fragment>", `outgoingLight*=jointVisibility(normal,vViewPosition);\n#include <opaque_fragment>`)}`;
        if (!detail) return;
        shader.vertexShader = `varying vec3 keyStock;\n${shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
     #include <begin_vertex>
     keyStock=position;
     #ifdef USE_INSTANCING
     keyStock=(instanceMatrix*vec4(position,1.)).xyz;
     #endif`,
        )}`;
        shader.fragmentShader = `${noise}\n${shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${detail}`)}`;
      };
      m.customProgramCacheKey = () => `do4:${detail}`;
      target[name] = m;
      made.push(m);
      return m;
    },
  });
  const accent = new Color("#b95821");
  return {
    palette,
    made,
    select(on: boolean) {
      for (const m of made) {
        m.emissive.copy(accent);
        m.emissiveIntensity = on ? 0.5 : 0;
      }
    },
  };
}
