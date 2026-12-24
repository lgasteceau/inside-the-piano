import {
  type Camera,
  type Scene,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { onFilm } from "../grand-d/film";
import { sampling } from "../grand-d/filter";

// Contrast-adaptive resolve on the display curve, avoiding temporal history
// and retaining low-contrast detail in varnish and brushed brass.
const vertexShader = /*glsl*/ `
varying vec2 sampleUv;
void main(){
  sampleUv=uv;
  gl_Position=vec4(position.xy,0.,1.);
}
`;
const fragmentShader = /*glsl*/ `
varying vec2 sampleUv;
uniform sampler2D hdr;
uniform vec2 pixel;
vec4 film(vec2 offset){
  return texture2D(hdr,sampleUv+offset*pixel);
}
void main(){
  vec4 c=film(vec2(0.));
  vec4 a=film(vec2(.385,.182));
  vec4 b=film(vec2(-.182,.385));
  vec4 e=film(vec2(-.385,-.182));
  vec4 f=film(vec2(.182,-.385));
  vec4 mean=.25*(a+b+e+f);
  vec3 contrast=abs((a-e).rgb)+abs((b-f).rgb)+abs(mean.rgb-c.rgb)*2.;
  float edge=smoothstep(.03,.46,max(contrast.r,max(contrast.g,contrast.b)));
  vec4 light=mix(c,mean,.25+.54*edge);
  gl_FragColor=light;
}
`;

// Same display-referred resolve as D. A regular 2×2 source grid reduces
// phase aliasing on the grain and spring at 1× desktop densities. Limit
// the larger allocation to isolated detail shots, without the D mirrors,
// and only when its multisampled colour target fits in eight megapixels.
export function grid(
  w: number,
  h: number,
  maxSize: number,
  detail: boolean,
  pixelRatio: number,
) {
  return detail &&
    pixelRatio <= 1.25 &&
    w * h <= 2_000_000 &&
    2 * Math.max(w, h) <= maxSize
    ? 2
    : sampling(w, h, maxSize);
}
export function antialias() {
  const virtual = new WebGLRenderTarget(1, 1, {
    type: UnsignedByteType,
    samples: 4,
    // The following pass reads only the resolved colour. Depth here is
    // transient. Joint occlusion uses its own single-sample depth texture.
    resolveDepthBuffer: false,
    storeMultisampledColorBuffer: false,
    storeMultisampledDepthBuffer: false,
  });
  const pixel = new Vector2(),
    size = new Vector2();
  const mat = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { hdr: { value: virtual.texture }, pixel: { value: pixel } },
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });
  const screen = new FullScreenQuad(mat);
  return {
    draw(
      renderer: WebGLRenderer,
      scene: Scene,
      camera: Camera,
      detail: boolean,
    ) {
      if (!renderer.extensions.has("EXT_color_buffer_float")) {
        renderer.render(scene, camera);
        return;
      }
      renderer.getDrawingBufferSize(size);
      const s = grid(
        size.x,
        size.y,
        renderer.capabilities.maxTextureSize,
        detail,
        renderer.getPixelRatio(),
      );
      if (s <= 1) {
        renderer.render(scene, camera);
        return;
      }
      virtual.setSize(Math.round(size.x * s), Math.round(size.y * s));
      pixel.set(1 / size.x, 1 / size.y);
      renderer.setRenderTarget(virtual);
      try {
        onFilm.value = true;
        renderer.render(scene, camera);
      } finally {
        onFilm.value = false;
        renderer.setRenderTarget(null);
      }

      screen.render(renderer);
    },
    dispose() {
      virtual.dispose();
      screen.dispose();
      mat.dispose();
    },
  };
}
