import {
  DataTexture,
  RedFormat,
  LinearFilter,
  LinearMipmapLinearFilter,
} from "three";
import { bridge, bridgeT, scalePlan, supports } from "./strings";
import { keyLayout } from "./keyboard";

// Diffuse contact along the wall of each sharp. Key centre offsets are
// asymmetric within an octave, so use the same positions as the key mesh.
export function keyContact() {
  const width = 2048,
    height = 256;
  const field = new Uint8Array(width * height).fill(255);
  for (const key of keyLayout()) {
    if (!key.sharp) continue;
    const u0 = Math.round((key.x + 640) * 1.6);
    for (let v = 0; v < 204; v++) {
      const front = Math.max(0, 580 + (v + 0.5) * 0.625 - 679);
      for (let u = u0 - 42; u < u0 + 42; u++) {
        const x = Math.max(0, Math.abs((u + 0.5) * 0.625 - 640 - key.x) - 5.65);
        const d = Math.hypot(x, front);
        const value =
          1 - 0.347 * Math.exp(-d / 4.86) - 0.15 * Math.exp(-d / 1.26);
        field[v * width + u] *= value;
      }
    }
  }
  return occlusion(field, width, height);
}

// The general visibility tiles are too coarse for 3.5 mm shafts. Integrate
// the footprints of the pin bushings and rails on the cast tuning panel only.
// X spans ±690 mm. Z runs from 320 to 492.5 mm with the same texel pitch.
export function pinContact() {
  const width = 2048,
    height = width / 8;
  const scale = 1380 / width;
  const field = new Uint8Array(width * height).fill(255);
  for (const x of supports) {
    for (let px = 0; px < width; px++) {
      const distance = Math.abs((px + 0.5) * scale - 690 - x);
      if (distance > 44) continue;
      const shade = 1 - 0.5 * Math.exp(-Math.max(distance - 10, 0) / 9);
      for (let pz = 0; pz < height; pz++) field[pz * width + px] *= shade;
    }
  }
  for (const { voices } of scalePlan())
    for (const { pinX, pinZ } of voices) {
      const x0 = Math.floor((pinX + 690) / scale),
        y0 = Math.floor((pinZ - 320) / scale);
      for (let y = y0 - 38; y <= y0 + 27; y++) {
        const dz = (y + 0.5) * scale + 320 - pinZ;
        for (let x = x0 - 50; x <= x0 + 27; x++) {
          const dx = (x + 0.5) * scale - 690 - pinX;
          const r2 = dx * dx + dz * dz;
          const along = -(dx * 0.96 + dz * 0.28);
          const across = dz * 0.96 - dx * 0.28;
          const ambient =
            0.58 * Math.exp(-r2 / 60) + 0.12 * Math.exp(-r2 / 172);
          const penumbra =
            0.27 * Math.exp(-((along - 9) ** 2 / 151 + across ** 2 / 42));
          field[y * width + x] *= 1 - ambient - penumbra;
        }
      }
    }
  return occlusion(field, width, height);
}
function occlusion(field: Uint8Array, width: number, height: number) {
  const tex = new DataTexture(field, width, height, RedFormat);
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
// Unwrap the two curved bridges into narrow maps. Resolve contact at a
// fraction of a millimetre without a huge shadow map over the entire piano.
// The same coordinates also cover the bearing felt behind each bridge.
export function bridgeContact(bass: boolean) {
  const xStart = bass ? -328 : -592;
  const pitch = bass ? 0.25 : 0.4;
  const width = bass ? 2048 : 3072,
    height = 320;
  const field = new Uint8Array(width * height).fill(255);
  const pixel = (x: number) => Math.floor((x - xStart) / pitch);
  const line = (x: number) => bridge(bass, bridgeT(bass, x))[1];
  for (const course of scalePlan()) {
    if (course.bass !== bass) continue;
    const { at, bz, core, slope } = course;
    const normal = 1 / Math.hypot(slope, 1);
    for (const { dx, pins, tailZ, start, saddle } of course.voices) {
      // Tangential shadow of the bare core and the secondary shadow on
      // the felt. A wire lifts off the cap just behind the second pin.
      const xs = [at(tailZ) + dx, at(bz + 22) + dx];
      for (
        let u = Math.max(0, pixel(Math.min(...xs) - 6));
        u <= Math.min(width - 1, pixel(Math.max(...xs) + 6));
        u++
      ) {
        const x = xStart + (u + 0.5) * pitch;
        const z0 = line(x);
        for (let v = 0; v < height; v++) {
          const z = z0 + (v + 0.5) * 0.25 - 56;
          if (z < tailZ || z > bz + 22) continue;
          const distance = Math.abs(x - at(z) - dx) * normal;
          if (distance > 5) continue;
          const lift = Math.min(
            1,
            Math.max(0, (start - z) / 6),
            Math.max(0, (z - saddle) / 6),
          );
          const shade =
            (1 - lift * 0.76) *
            (0.55 * Math.exp(-((distance / (core * 1.52)) ** 2)) +
              0.21 * Math.exp(-((distance / 2.5) ** 2)));
          field[v * width + u] *= 1 - shade;
        }
      }
      for (const pin of pins) {
        const cx = pin.x - pin.side * 0.074 * core;
        for (
          let u = Math.max(0, pixel(cx - 6));
          u <= Math.min(width - 1, pixel(cx + 5));
          u++
        ) {
          const x = xStart + (u + 0.5) * pitch;
          const v0 = Math.floor((pin.z - line(x) + 56) * 4);
          for (
            let v = Math.max(0, v0 - 21);
            v <= Math.min(height - 1, v0 + 21);
            v++
          ) {
            const dz = (v - v0) * 0.25;
            const a = x - cx;
            const contact =
              0.76 *
              Math.exp(-(a * a + dz * dz) / (2.34 * course.pinRadius ** 2));
            const shadow =
              0.32 * Math.exp(-((a + 1.36) ** 2 / 5 + (dz + 0.39) ** 2 / 2.55));
            field[v * width + u] *= Math.max(0.05, 1 - contact - shadow);
          }
        }
      }
    }
  }
  return occlusion(field, width, height);
}

export const bearingShader = /*glsl*/ `
 #ifdef BASS
   float startX=-.328, span=.512;
 #else
   float startX=-.592, span=1.2288;
 #endif
 vec2 contactUv=vec2((localPos.x-startX)/span,(localPos.z-line+.056)/.08);
 float nearWire=texture2D(pinVisibility,contactUv).r;
 float coverage=mix(1.,nearWire,smoothstep(.15,.91,localN.y));
 reflectedLight.indirectDiffuse*=coverage;
 reflectedLight.indirectSpecular*=coverage;
 reflectedLight.directDiffuse*=coverage;
 reflectedLight.directSpecular*=coverage;
`;
export const contactShader = /*glsl*/ `
 vec2 pinUv=(localPos.xz-vec2(-.69,.32))/vec2(1.38,.1725);
 float contact=texture2D(pinVisibility,pinUv).r;
 float edgeDistance=min(localPos.z-.348,.458-localPos.z);
 contact*=1.-.4*exp(-max(edgeDistance,0.)/.009);
 float receiver=step(.329,localPos.z)*step(localPos.z,.476)*
    (1.-smoothstep(.0008,.0032,abs(localPos.y-.883)))*smoothstep(.96,.999,localN.y);
 float visibility=mix(1.,contact,receiver);
 reflectedLight.indirectDiffuse*=visibility;
 reflectedLight.indirectSpecular*=visibility;
 reflectedLight.directDiffuse*=visibility;
`;
