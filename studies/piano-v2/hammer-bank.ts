import {
  type BufferGeometry,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
} from "three";
import { panel, path } from "../grand-d/workshop";
import { type FeltLook, feltIndex } from "./felts";

// D repeats a small profile on the existing shank mounts. Preserve their
// scale progression and leave the full-size articulated Do4 to the rig.
// One beveled outline for the entire rack. The cheeks are stained in the
// shader to show the section without extra internal, intersecting shells.
export function bankProfile() {
  return panel(
    path([
      [-3.65, -24],
      [3.65, -24],
      [4.1, -17],
      [5.82, -16.6],
      [9.56, -4.1],
      [10.84, 2.45],
      [10.92, 6.1],
      [10.39, 9.26],
      [9.03, 12.02],
      [6.81, 14.19],
      [4.35, 15.46],
      [1.71, 16.02],
      [-1.23, 15.97],
      [-4.25, 15.23],
      [-6.74, 13.67],
      [-8.7, 11.3],
      [-9.92, 8.26],
      [-10.31, 4.77],
      [-10.01, 0.87],
      [-8.88, -4.73],
      [-5.64, -16.6],
      [-4.1, -17],
    ]),
    10,
    0.55,
    1,
  );
}

const fibre = /* glsl */ `
 if (feltStudy>.5) {
  #ifdef BANK_HEAD
   vec2 cheek=feltLocal.xy-vec2(.24,4.7);
   float leg=max(0.,-cheek.y);
   float arch=length(vec2(cheek.x,max(0.,cheek.y)))+.0103*leg*leg;
   vec2 cut=vec2(cheek.y+feltLocal.z*.47,arch+feltLocal.z*.23);
   vec3 fold=texture2D(grainMap,cut*vec2(.0013,.008)).rgb-.5;
   vec3 mat=vec3(.862,.758,.584)*(.966+.26*surfaceNoise+.16*fold.x+.29*strands.g);
   mat*=.822+.202*smoothstep(-14.,14.,feltLocal.y);
   if (feltStudy>1.5) {
     float blur=clamp(.65*fwidth(arch),.095,2.4);
     float foot=1.-smoothstep(-17.4-blur,-17.4+blur,feltLocal.y);
     float side=smoothstep(4.28,4.93,abs(feltLocal.z));
     float width=5.1-.0024*leg*leg;
     float r=length(vec2(cheek.x,max(0.,cheek.y)));
     float wood=1.-smoothstep(width-blur,width+blur,r);
     float lining=1.-smoothstep(width+1.23-blur,width+1.23+blur,r);
     vec3 grain=texture2D(grainMap,vec2(feltLocal.x+.3*feltLocal.z,feltLocal.y)*vec2(.0091,.00085)).rgb-.5;
     vec3 maple=vec3(.711,.387,.189)*(.96+.29*grain.b+.13*grain.r);
     mat=mix(mat,vec3(.347,.021,.033)*(.97+.28*fold.r),lining*side);
     mat=mix(mat,maple,max(foot,wood*side));
   }
   diffuseColor.rgb=mat;
   grainNormal*=.37;
  #else
   // The damper pads, including the moving section in the full model.
   diffuseColor.rgb*=vec3(1.007,1.065,1.168);
   grainNormal*=.69;
  #endif
 }`;

function clothe(surface: MeshStandardMaterial, study: { value: number }) {
  const prior = surface.onBeforeCompile;
  const key = surface.customProgramCacheKey;
  surface.customProgramCacheKey = () => `${key.call(surface)}-hammer-bank`;
  surface.onBeforeCompile = (shader, renderer) => {
    prior.call(surface, shader, renderer);
    shader.uniforms.feltStudy = study;
    // Three defines USE_INSTANCING only in the vertex program.
    const varying = shader.instancing
      ? "#define BANK_HEAD\nvarying vec3 feltLocal;\n"
      : "";
    if (shader.instancing)
      shader.vertexShader =
        varying +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nfeltLocal=position;\n",
        );
    shader.fragmentShader =
      varying +
      "uniform float feltStudy;\n" +
      shader.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        `${fibre}\n#include <roughnessmap_fragment>`,
      );
  };
  surface.needsUpdate = true;
  return () => {
    surface.onBeforeCompile = prior;
    surface.customProgramCacheKey = key;
    surface.needsUpdate = true;
  };
}

export function hammerBank(groups: Object3D[]) {
  const study = { value: 0 };
  const racks = new Map<InstancedMesh, BufferGeometry>();
  const surfaces = new Set<MeshStandardMaterial>();
  for (const group of groups)
    for (const child of group.children) {
      if (!(child instanceof Mesh) || child.name !== "wool") continue;
      if (child.material instanceof MeshStandardMaterial)
        surfaces.add(child.material);
      if (child instanceof InstancedMesh) racks.set(child, child.geometry);
    }
  const restore = [...surfaces].map((m) => clothe(m, study));
  const shaped = bankProfile();
  function set(look: FeltLook) {
    const changed = (study.value === 2) !== (look === "C");
    study.value = feltIndex[look];
    if (changed)
      for (const [mesh, original] of racks) {
        mesh.geometry = look === "C" ? shaped : original;
        mesh.boundingBox = mesh.boundingSphere = null;
      }
    return changed;
  }
  return {
    set,
    dispose() {
      set("A");
      for (const reset of restore) reset();
      shaped.dispose();
    },
  };
}
