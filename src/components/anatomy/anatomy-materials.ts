import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from "three";
import type { Finish } from "./anatomy-geometry";

type Surface = { roughness: number; metalness?: number; clearcoat?: number; clearcoatRoughness?: number };

export const SURFACES: Record<Finish, Surface> = {
  ebony: { roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.23 },
  walnut: { roughness: 0.62 },
  spruce: { roughness: 0.58, clearcoat: 0.16, clearcoatRoughness: 0.42 },
  spruceRib: { roughness: 0.78 },
  maple: { roughness: 0.66 },
  white: { roughness: 0.34 },
  black: { roughness: 0.42 },
  felt: { roughness: 0.96 },
  hammerFelt: { roughness: 0.92 },
  brass: { roughness: 0.37, metalness: 0.76 },
  pedalBrass: { roughness: 0.21, metalness: 0.84 },
  cast: { roughness: 0.28, metalness: 0.85 },
  copper: { roughness: 0.31, metalness: 0.78 },
  steel: { roughness: 0.33, metalness: 0.78 },
  wire: { roughness: 0.19, metalness: 0.92 },
};

function texture(width: number, height: number, sample: (x: number, y: number) => number) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const start = (y * width + x) * 4;
      const shade = Math.round(sample(x, y));
      data.set([shade, shade, shade, 255], start);
    }
  }
  const map = new DataTexture(data, width, height);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

export function createSurfaceTextures() {
  let seed = 907;
  const cast = texture(64, 64, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return 40 + (seed >>> 24) * 0.7;
  });
  const spruce = texture(128, 16, (x, y) => {
    const grain = 2 * Math.PI * x / 128;
    const drift = 0.19 * Math.sin(2 * Math.PI * y / 16);
    return 239 + 6 * Math.sin(19 * grain + drift) + 5 * Math.cos(37 * grain) + 3 * Math.sin(53 * grain);
  });
  const winding = texture(8, 16, (x, y) => 127 + 100 * Math.cos(2 * Math.PI * (x / 8 + y / 16)));
  winding.repeat.y = 256;
  return { cast, spruce, winding };
}
