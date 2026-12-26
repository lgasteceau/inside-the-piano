import {
  CustomBlending,
  Mesh,
  MeshStandardMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  SrcAlphaFactor,
} from "three";
import { type FeltLook, feltIndex } from "./felts";
import { nap } from "./nap";
import type { Pose } from "./regulation";
import { action } from "./rig";
import { seats } from "./seats";
import { finish, microsurface } from "./stock";
import { carded } from "./wool";

export function mechanism() {
  const model = action(),
    contacts = seats();
  const sheet = microsurface(),
    wool = carded();
  const feltStudy = { value: 0 };
  let pad: MeshStandardMaterial | undefined;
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
      if (child.name === "wool" && child.parent?.name === "damper") pad = mat;
      finish(
        mat,
        child.name,
        child.parent?.name ?? "",
        sheet,
        wool,
        model.ao.sky,
        contacts.uniforms,
        feltStudy,
      );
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
  const pile = nap(
    [
      model.parts.hammer,
      model.parts.fork,
      model.parts.jack,
      model.parts.lever,
      model.parts.damper,
    ],
    model.cover(),
  );
  return {
    ...model,
    fibres: pile.display,
    felts(look: FeltLook) {
      if (pad && (look === "A") !== (feltStudy.value === 0))
        pad.needsUpdate = true;
      feltStudy.value = feltIndex[look];
      pile.profile(look === "C");
    },
    move(pose: Pose, seconds: number) {
      model.move(pose, seconds);
      contacts.update(pose);
    },
    dispose() {
      sheet.dispose();
      wool.dispose();
      pile.dispose();
      model.dispose();
    },
    reveal(progress: number) {
      for (const mat of mounts) mat.opacity = progress;
    },
  };
}
