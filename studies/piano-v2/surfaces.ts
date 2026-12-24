import {
  CustomBlending,
  Mesh,
  MeshStandardMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  SrcAlphaFactor,
} from "three";
import { nap } from "./nap";
import { action } from "./rig";

import { finish, microsurface } from "./stock";

export function mechanism() {
  const model = action();
  const sheet = microsurface();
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
      finish(mat, child.name, child.parent?.name ?? "", sheet, model.ao.sky);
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
  const pile = nap([
    model.parts.hammer,
    model.parts.fork,
    model.parts.jack,
    model.parts.lever,
    model.parts.damper,
  ]);
  return {
    ...model,
    fibres: pile.display,
    dispose() {
      sheet.dispose();
      pile.dispose();
      model.dispose();
    },
    reveal(progress: number) {
      for (const mat of mounts) mat.opacity = progress;
    },
  };
}
