import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RedFormat,
} from "three";
import { pinContact } from "../grand/contact";
import { plateBolts, ports, scalePlan } from "./strings";
import { hitches } from "./winding";

// Reuse the tuning panel of C. A second chart covers the hitch pins and
// the cast shoulders, with the same sampler and no extra render pass.
// A texel represents 0.674 × 0.719 mm on this larger part of the plate.
const width = 2048,
  shelf = 1280,
  height = shelf + 256;
const pitch = 1380 / width,
  step = 920 / shelf;
export function plateContact() {
  const field = new Uint8Array(width * height).fill(255);
  const tuning = pinContact();
  field.set(tuning.image.data as Uint8Array, width * shelf);
  tuning.dispose();
  function stamp(
    x: number,
    z: number,
    radius: number,
    soft: number,
    alpha: number,
  ) {
    const u0 = Math.floor((690 + x) / pitch),
      v0 = Math.floor((720 + z) / step);
    const reach = Math.ceil((radius + 4 * soft) / pitch);
    for (
      let v = Math.max(0, v0 - reach);
      v <= Math.min(v0 + reach, shelf - 1);
      v++
    ) {
      const dz = (v + 0.5) * step - 720 - z;
      for (
        let u = Math.max(0, u0 - reach);
        u <= Math.min(u0 + reach, width - 1);
        u++
      ) {
        const dx = (u + 0.5) * pitch - 690 - x;
        const edge = Math.max(0, Math.sqrt(dx * dx + dz * dz) - radius);
        const radial = Math.exp(-edge / soft);
        const offset = -(dx * 0.96 + dz * 0.28);
        const cross = dz * 0.96 - dx * 0.28;
        const length = soft * 2 + radius * 0.42;
        const cast = Math.exp(
          -(((offset - radius) / length) ** 2 + (cross / (radius + soft)) ** 2),
        );
        field[width * v + u] *= Math.max(
          0.15,
          1 - alpha * (radial + 0.34 * cast),
        );
      }
    }
  }
  for (const { centre, radius } of hitches(scalePlan()))
    stamp(centre.x, centre.z, radius * 1.16, 1.76, 0.585);
  for (const [x, z] of plateBolts) stamp(x, z, 13.43, 3.83, 0.582);
  for (const [x, z] of ports) stamp(x, z, 35.6, 7.63, 0.213);
  const result = new DataTexture(field, width, height, RedFormat);
  result.generateMipmaps = true;
  result.minFilter = LinearMipmapLinearFilter;
  result.magFilter = LinearFilter;
  result.needsUpdate = true;
  return result;
}

export const plateShader = /*glsl*/ `
  float rear=1.-step(.25,localPos.z);
  float rowA=clamp((localPos.z+.720)/.92,0.,.997)*1280.;
  float rowB=1280.+clamp((localPos.z-.32)/.1725,.009,1.)*256.;
  vec2 panelUV=vec2((localPos.x+.69)/1.38,mix(rowB,rowA,rear)/1536.);
  float contact=texture2D(pinVisibility,panelUV).r;
  float edgeDistance=min(localPos.z-.348,.458-localPos.z);
  contact*=1.-(1.-rear)*.4*exp(-max(edgeDistance,0.)/.009);
  float front=step(.329,localPos.z)*step(localPos.z,.476)*
    (1.-smoothstep(.0008,.0032,abs(localPos.y-.883)))*smoothstep(.96,.999,localN.y);
  float shell=abs(localPos.y-.8675);
  float brass=min(abs(localPos.y-.8765),abs(localPos.y-.8945));
  float back=(1.-smoothstep(.0001,.002,min(shell,brass)))*
    smoothstep(.71,.96,localN.y)*(1.-smoothstep(.196,.2,localPos.z));
  float coverage=mix(1.,contact,front+back);
  reflectedLight.indirectDiffuse*=coverage;
  reflectedLight.indirectSpecular*=coverage;
  reflectedLight.directDiffuse*=coverage;
  reflectedLight.directSpecular*=mix(coverage,1.,.28);
`;
