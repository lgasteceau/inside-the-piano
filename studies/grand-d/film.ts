// Keep mirror textures linear. Only the visible MSAA pass is encoded to
// display values before sample resolve. Otherwise a single very bright
// reflection on the key bevel saturates the entire resolved pixel.
export const onFilm = { value: false };
export function encodeFilm(shader: {
  fragmentShader: string;
  uniforms: Record<string, unknown>;
}) {
  shader.uniforms.onFilm = onFilm;
  shader.fragmentShader =
    `
#ifndef TONE_MAPPING
#include <tonemapping_pars_fragment>
#endif
uniform bool onFilm;
` +
    shader.fragmentShader.replace(
      "#include <tonemapping_fragment>",
      `
  #include <tonemapping_fragment>
  if(onFilm)gl_FragColor=sRGBTransferOETF(vec4(ACESFilmicToneMapping(gl_FragColor.rgb),gl_FragColor.a));
  `,
    );
}
