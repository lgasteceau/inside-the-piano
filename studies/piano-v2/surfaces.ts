import {
  CustomBlending,
  Mesh,
  MeshStandardMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  SrcAlphaFactor,
} from "three";
import { assembly } from "../grand-key/assembly";

// Only the demonstration cutaway has this finish. The moving key, strings
// and damper exchange their exterior finishes with the D cabinet on entry.
// Work in stock coordinates (millimetres), with a footprint guard along the
// narrow axis. Fixed fibres follow their lever even across a camera change.
const curl = `
  float rays=kn(vec3(p.x*.29,p.y*.54,p.z*.034));
  float growth=t*1.77+kn(p*.05)*2.;
  float stripes=pow(max(0.,cos(growth)),4.);
  float grainResolution=1.-smoothstep(.75,2.7,fwidth(growth));
  float pathDepth=grainResolution*(.088*stripes-.033*(rays-.5))+detail*(fiber-.53)*.165;
  diffuseColor.rgb*=vec3(1.)-grainResolution*(.49-rays)*vec3(.11,.18,.22)
   -stripes*grainResolution*vec3(.035,.065,.09)+detail*(fiber-.46)*vec3(.13,.21,.23);
`;
const nap = `
  float pathDepth=nearFibre*(fiber+fleck-1.)*.105;
  diffuseColor.rgb*=.978+.095*(kn(p*vec3(.83,.57,.45))-.5);
`;
const brush = `
  float cut=kn(keyStock*vec3(2.7,13.4,1.08));
  float pathDepth=(cut-.5)*(1.-smoothstep(.05,.35,length(fwidth(keyStock))))*.044;
`;
const relief = `
  vec3 dxSurf=dFdx(-vViewPosition);
  vec3 dySurf=dFdy(-vViewPosition);
  vec3 rowX=cross(dySurf,normal);
  vec3 rowY=cross(normal,dxSurf);
  float area=dot(dxSurf,rowX);
  vec3 change=(rowX*dFdx(pathDepth)+rowY*dFdy(pathDepth))*.001;
  normal=normalize(normal-sign(area)*change/max(abs(area),.00000012));
`;
function finish(mat: MeshStandardMaterial, kind: string, component: string) {
  let local = "",
    highlight = "";
  if (kind === "maple" || kind === "walnut") {
    local = curl;
    mat.roughness = kind === "maple" ? 0.373 : 0.399;
    if (kind === "maple")
      mat.color.set(
        component === "key"
          ? "#deb987"
          : component === "jack"
            ? "#e1b680"
            : "#d4a669",
      );
  } else if (["wool", "felt", "lining", "leather", "bassCut"].includes(kind)) {
    local = nap;
    highlight = `
   float edgePow=pow(1.-clamp(dot(normal,geometryViewDir),0.,1.),3.);
   outgoingLight+=diffuseColor.rgb*(.18+.09*nearFibre)*edgePow;
  `;
  } else if (mat.metalness > 0.6) {
    local = brush;
    if (kind === "brass" || kind === "gold") mat.roughness = 0.214;
  } else return;
  const original = mat.onBeforeCompile;
  const program = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => `${program}-piano-v2`;
  mat.onBeforeCompile = (shader, renderer) => {
    original.call(mat, shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        `${local}\n#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+pathDepth*.7,.09,1.);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>\n${relief}`,
      )
      .replace(
        "outgoingLight*=jointVisibility",
        `${highlight}\noutgoingLight*=jointVisibility`,
      );
  };
}
export function mechanism() {
  const model = assembly();
  const changed = new Set<MeshStandardMaterial>();
  for (const part of [model.root, model.anchorsOnly, model.guides]) {
    part.traverse((child) => {
      if (
        !(child instanceof Mesh) ||
        !(child.material instanceof MeshStandardMaterial) ||
        changed.has(child.material)
      )
        return;
      changed.add(child.material);
      const mat = child.material;
      finish(mat, child.name, child.parent?.name ?? "");
      // Share the same programs for the mounts and moving parts. Keep depth
      // writes and the opaque draw order when the supports are fully in place.
      const before = mat.onBeforeCompile;
      mat.onBeforeCompile = (shader, renderer) => {
        before.call(mat, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          "#include <opaque_fragment>\ngl_FragColor.a=opacity;",
        );
      };
    });
  }
  const mounts = new Set<MeshStandardMaterial>();
  for (const piece of [model.parts.stand, model.guides, model.anchorsOnly]) {
    piece.traverse((child) => {
      if (
        child instanceof Mesh &&
        child.material instanceof MeshStandardMaterial
      ) {
        child.material.blending = CustomBlending;
        child.material.blendSrc = SrcAlphaFactor;
        child.material.blendDst = OneMinusSrcAlphaFactor;
        child.material.blendSrcAlpha = OneFactor;
        child.material.blendDstAlpha = OneMinusSrcAlphaFactor;
        mounts.add(child.material);
      }
    });
  }
  return {
    ...model,
    reveal(progress: number) {
      for (const mat of mounts) mat.opacity = progress;
    },
  };
}
