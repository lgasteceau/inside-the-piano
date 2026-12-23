import {
  DepthTexture,
  DoubleSide,
  LinearFilter,
  LessEqualCompare,
  Matrix4,
  MeshBasicMaterial,
  OrthographicCamera,
  RedFormat,
  Vector3,
  WebGLRenderTarget,
  type Group,
  type WebGLRenderer,
} from "three";

// Ambient visibility from a stratified hemisphere. The maps stay in world
// coordinates during an orbit, including in the three reflected cameras.
// Rebuild once per lid pose, never per frame. Work on the instrument only.
export function visibility(tile = 768) {
  const width = 4,
    side = width * tile;
  const depth = new DepthTexture(side, side);
  depth.compareFunction = LessEqualCompare;
  depth.minFilter = depth.magFilter = LinearFilter;
  const atlas = new WebGLRenderTarget(side, side, {
    format: RedFormat,
    depthTexture: depth,
  });
  const depthOnly = new MeshBasicMaterial({
    colorWrite: false,
    side: DoubleSide,
  });
  const axis: Vector3[] = [],
    projection: Matrix4[] = [];
  const eye = new OrthographicCamera(-1.26, 1.26, 1.26, -1.26, 0.1, 5);
  const centre = new Vector3(0, 0.82, 0);
  for (let i = 0; i < width * width; i++) {
    const y = (i + 0.5) / (width * width);
    const a = i * 2.39996323;
    const r = Math.sqrt(1 - y * y);
    const dir = new Vector3(r * Math.sin(a), y, r * Math.cos(a));
    eye.position.copy(centre).addScaledVector(dir, 2.4);
    eye.lookAt(centre);
    eye.updateMatrixWorld();
    const local = new Matrix4().multiplyMatrices(
      eye.projectionMatrix,
      eye.matrixWorldInverse,
    );
    const scale = 0.5 / width;
    local.premultiply(
      new Matrix4()
        .makeScale(scale, scale, 0.5)
        .setPosition(
          ((i % width) + 0.5) / width,
          (Math.floor(i / width) + 0.5) / width,
          0.5,
        ),
    );
    projection.push(local);
    axis.push(dir);
  }
  const uniforms = {
    skyDepth: { value: depth },
    skyAxis: { value: axis },
    skyProjection: { value: projection },
    skyBias: { value: 1.55 / tile },
  };
  function update(gl: WebGLRenderer, piano: Group) {
    const before = gl.getRenderTarget();
    const autoClear = gl.autoClear;
    const old = gl.shadowMap.enabled;
    const thin = new Set<import("three").Mesh>();
    const previous = new Map<
      import("three").Mesh,
      import("three").Material | import("three").Material[]
    >();
    piano.traverseVisible((o) => {
      if ("isMesh" in o) {
        const mesh = o as import("three").Mesh;
        // A sub-texel wire would leave a much wider mark in this low-frequency
        // estimate. Its directional shadow is handled by the key light.
        if (["wire", "thread", "copper"].includes(mesh.name)) {
          thin.add(mesh);
          mesh.visible = false;
        } else {
          previous.set(mesh, mesh.material);
          mesh.material = depthOnly;
        }
      }
    });
    gl.shadowMap.enabled = false;
    gl.autoClear = false;
    atlas.viewport.set(0, 0, side, side);
    gl.setRenderTarget(atlas);
    gl.clear();
    try {
      axis.forEach((v, i) => {
        eye.position.copy(centre).addScaledVector(v, 2.4);
        eye.lookAt(centre);
        atlas.viewport.set(
          (i % width) * tile,
          Math.floor(i / width) * tile,
          tile,
          tile,
        );
        gl.setRenderTarget(atlas);
        gl.render(piano, eye);
      });
    } finally {
      gl.setRenderTarget(before);
      gl.autoClear = autoClear;
      gl.shadowMap.enabled = old;
      for (const [mesh, mat] of previous) mesh.material = mat;
      for (const mesh of thin) mesh.visible = true;
    }
  }
  return {
    uniforms,
    update,
    dispose() {
      atlas.dispose();
      depthOnly.dispose();
    },
  };
}

export const skyShader = /*glsl*/ `
uniform highp sampler2DShadow skyDepth;
uniform vec3 skyAxis[16];
uniform mat4 skyProjection[16];
uniform float skyBias;
float visibleSky(vec3 p, vec3 n) {
 float vis=0., total=0.;
 for(int i=0;i<16;i++){
   vec3 dir=skyAxis[i];
   float w=max(0.,dot(n,dir));
   vec3 uv=(skyProjection[i]*vec4(p+n*skyBias,1.)).xyz;
   vis+=w*texture(skyDepth,vec3(uv.xy,uv.z-.00014));
   total+=w;
 }
 return vis/max(total,.001);
}
`;
export const applySky = /*glsl*/ `
 vec3 localPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
 vec3 localN=transformNormalByInverseViewMatrix(nonPerturbedNormal,viewMatrix);
 float sky=visibleSky(localPos,localN);
 vec3 bounce=mix(vec3(.155,.114,.09),vec3(1.),sky);
 reflectedLight.indirectDiffuse*=bounce;
 reflectedLight.indirectSpecular*=mix(.255,1.,sky);
 if(material.roughness<.18) reflectedLight.indirectSpecular*=1.+.85*(1.-sky);
 reflectedLight.directDiffuse*=mix(bounce,vec3(1.),.24);
 reflectedLight.directSpecular*=mix(.315,1.,sky);
`;
