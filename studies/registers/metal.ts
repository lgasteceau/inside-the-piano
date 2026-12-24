import { MeshStandardMaterial } from "three";

// Coordinates in the local wire frame, in mm. Fade scratches below pixel size.
export function metal(color: number, steel = false) {
  const material = new MeshStandardMaterial({
    color,
    metalness: 0.91,
    roughness: steel ? 0.25 : 0.31,
  });
  material.customProgramCacheKey = () => (steel ? "drawn" : "wound");
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 wirePoint; varying float cavity;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 wirePoint=position;
 cavity=${steel ? "1.0" : "mix(.18,1.,smoothstep(.1,.94,dot(normal.yz,normalize(position.yz))))"};`,
      );
    shader.fragmentShader =
      `varying vec3 wirePoint; varying float cavity;
 float grain(vec3 p){
 vec3 q=fract(p*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z)-.5;
 }
 ` +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 vec3 p=wirePoint*${steel ? "vec3(2.,52.,52.)" : "vec3(48.,6.,6.)"};
 float scratches=grain(floor(p))*(1.-smoothstep(.8,2.,length(fwidth(p))));
 float flecks=grain(floor(wirePoint*68.))*(1.-smoothstep(.03,.12,length(fwidth(wirePoint))));
 float wear=scratches+.75*flecks;
 diffuseColor.rgb*=cavity*(1.+.17*wear);
 `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
 roughnessFactor+=.095*wear+.12*(1.-cavity);
 `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
 normal=normalize(normal+vec3(flecks,wear,0.)*.065);
 `,
        );
  };
  return material;
}
