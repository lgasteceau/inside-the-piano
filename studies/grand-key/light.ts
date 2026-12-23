import {
  Color,
  DepthTexture,
  DoubleSide,
  MeshBasicMaterial,
  NearestFilter,
  type OrthographicCamera,
  RedFormat,
  type Scene,
  ShaderMaterial,
  Vector2,
  Vector4,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { onFilm } from "../grand-d/film";

// A short-range visibility term in the same camera as the contact sheet.
// Offsets are millimetres in eye space. Adjacent depth samples are read in
// the prepass, before the hardware multisample resolve of the main pass.
export const ambientShader = `
 uniform bool nearPass;
 uniform sampler2D closeDepth;
 uniform vec4 nearFarUv;
 float jointVisibility(vec3 normal,vec3 p){
  if(!nearPass)return 1.;
  vec2 stepMm=nearFarUv.zw;
  vec2 xy=.5-p.xy*1000.*stepMm;
  vec2 resolution=vec2(textureSize(closeDepth,0));
  float footprint=1./max(resolution.x*stepMm.x,1.);
  float bias=max(.018,.58*footprint);
  float occlusion=0.;
  // Sample the horizon around the part at small and larger radii.
  // A fixed pattern keeps a halted note stable in a still capture.
  const mat2 rotor=mat2(-.73737,.67549,-.67549,-.73737);
  vec2 dir=vec2(.6,.8);
  for(int j=0;j<28;j++){
     float ring=(float(j)+.5)/28.;
     float d=footprint*1.6+.26+ring*ring*13.8;
     vec2 uv=xy+dir*d*stepMm;
     dir=rotor*dir;
     if(uv.x<=0.||uv.y<=0.||uv.x>=1.||uv.y>=1.)continue;
     float z=texture2D(closeDepth,uv).r;
     vec2 offset=((floor(uv*resolution)+.5)/resolution-xy)/stepMm;
     vec3 to=vec3(offset,1000.*(p.z-mix(nearFarUv.x,nearFarUv.y,z)));
     float r2=max(.00001,dot(to,to));
     float cosTerm=max(0.,dot(normal,to)-bias)*inversesqrt(r2);
     occlusion+=cosTerm*(1./(1.+r2*.0048));
  }
  return max(.34,1.-occlusion*(2.61/28.));
 }`;
export function proximity() {
  const depth = new DepthTexture(1, 1);
  depth.minFilter = depth.magFilter = NearestFilter;
  const surface = new WebGLRenderTarget(1, 1, {
    depthTexture: depth,
    format: RedFormat,
  });
  const depthOnly = new MeshBasicMaterial({
    colorWrite: false,
    side: DoubleSide,
  });
  const sky = {
    nearPass: { value: false },
    closeDepth: { value: depth },
    nearFarUv: { value: new Vector4() },
  };
  const dims = new Vector2();
  return {
    sky,
    draw(
      gl: WebGLRenderer,
      scene: Scene,
      cam: OrthographicCamera,
      width: number,
      height: number,
      visible: boolean,
    ) {
      sky.nearPass.value = visible;
      if (!visible) return;
      gl.getDrawingBufferSize(dims);
      const s = Math.min(
        1.35,
        2304 / Math.max(dims.x, dims.y),
        Math.sqrt(2950000 / (dims.x * dims.y)),
      );
      surface.setSize(Math.round(s * dims.x), Math.round(s * dims.y));
      sky.nearFarUv.value.set(
        cam.near,
        cam.far,
        (cam.zoom / width) * 0.001,
        (cam.zoom / height) * 0.001,
      );
      const shadow = gl.shadowMap.enabled,
        previous = gl.getRenderTarget();
      const old = scene.overrideMaterial;
      try {
        gl.shadowMap.enabled = false;
        scene.overrideMaterial = depthOnly;
        gl.setRenderTarget(surface);
        gl.render(scene, cam);
      } finally {
        gl.setRenderTarget(previous);
        gl.shadowMap.enabled = shadow;
        scene.overrideMaterial = old;
      }
    },
    dispose() {
      surface.dispose();
      depthOnly.dispose();
    },
  };
}
export type Proximity = ReturnType<typeof proximity>["sky"];

// A depth-tested rendering of the entire piano under the active mechanism.
// It is cached only while the camera and the selected view are unchanged.
export function silhouette() {
  const target = new WebGLRenderTarget(1, 1, { samples: 4 });
  const dims = new Vector2();
  const overlay = new ShaderMaterial({
    uniforms: { underlay: { value: target.texture } },
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    transparent: false,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
    varying vec2 v;
    uniform sampler2D underlay;
    void main(){
      vec4 c=texture2D(underlay,v);
      float l=dot(c.rgb,vec3(.2126,.7152,.0722));
      float side=length((v-.5)*vec2(1.38,1.52));
      vec3 desaturated=mix(vec3(l),c.rgb,.41);
      float weight=.177+.325*smoothstep(.35,.91,side);
      gl_FragColor=vec4(desaturated*weight*c.a,weight*c.a);
    }`,
  });
  let previous = "";
  return {
    overlay,
    invalidate() {
      previous = "";
    },
    draw(gl: WebGLRenderer, scene: Scene, camera: OrthographicCamera) {
      gl.getDrawingBufferSize(dims);
      const next = [
        ...camera.matrixWorld.elements,
        ...camera.projectionMatrix.elements,
        dims.x,
        dims.y,
      ].join(",");
      if (previous === next) return;
      const saved = gl.getRenderTarget();
      const before = onFilm.value;
      try {
        target.setSize(dims.x, dims.y);
        gl.setRenderTarget(target);
        onFilm.value = true;
        gl.render(scene, camera);
        previous = next;
      } finally {
        onFilm.value = before;
        gl.setRenderTarget(saved);
      }
    },
    dispose() {
      overlay.dispose();
      target.dispose();
    },
  };
}

// Soft penumbrae of the six sections of the removable key frame. Keep
// their world-space contact even when the camera is below the horizon.
export function footing() {
  return new ShaderMaterial({
    depthWrite: false,
    transparent: true,
    side: DoubleSide,
    uniforms: { tint: { value: new Color(0.242, 0.185, 0.127) } },
    vertexShader: `varying vec2 p;
    void main(){
      vec4 wp=modelMatrix*vec4(position,1.);
      p=wp.xz*1000.;
      gl_Position=projectionMatrix*viewMatrix*wp;
    }`,
    fragmentShader: `varying vec2 p;
   uniform vec3 tint;
   float boxShadow(vec2 at, vec2 halfExtent){
      vec2 d=max(abs(p-at)-halfExtent,0.);
      float r2=dot(d,d);
      return .44*exp(-.094*r2)+.18*exp(-.008*r2)+.095*exp(-.0018*r2);
   }
   void main(){
     float shade=boxShadow(vec2(-59.3,707.),vec2(10.2,24.5));
     shade+=boxShadow(vec2(-44.34,502.),vec2(10.3,19.5));
     shade+=boxShadow(vec2(-51.62,273.),vec2(10.6,11.8));
     shade+=boxShadow(vec2(-51.62,234.),vec2(9.3,32.));
     shade+=boxShadow(vec2(-44.24,336.),vec2(6.6,12.));
     shade+=boxShadow(vec2(-44.24,440.),vec2(6.6,12.));
     vec2 d=max(abs(p-vec2(-62.,464.))-vec2(5.,244.),0.);
     shade+=.089*exp(-.00051*dot(d,d));
     gl_FragColor=vec4(tint,min(.71,shade));
   }`,
  });
}
