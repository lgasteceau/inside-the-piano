import {
  OrthographicCamera,
  type Scene,
  Vector4,
  type WebGLRenderer,
} from "three";

// The large section owns the main stage. Project a fixed overview into
// the small return button only while it is actually on screen. One WebGL
// context and one armature, no texture readback or hidden full-size pass.
export function vignette(foot = false) {
  const view = new OrthographicCamera(-1, 1, 1, -1, 0.012, 20);
  view.position.set(1.644, 1.08, 0.84);
  view.lookAt(-0.044, 0.792, 0.468);
  if (foot) {

    view.position.set(0.085, 0.51, 1.38);
    view.lookAt(0, 0.082, 0.449);
  }
  const viewport = new Vector4(),
    scissor = new Vector4();
  return (
    gl: WebGLRenderer,
    scene: Scene,
    target: HTMLCanvasElement | null,
  ) => {
    if (
      !target?.clientWidth ||
      !target.clientHeight ||
      gl.getContext().isContextLost()
    )
      return;
    const dest = target.getContext("2d");
    if (!dest) return;
    const { clientWidth: w, clientHeight: h } = target;
    const src = gl.domElement;
    const budget = Math.sqrt((0.24 * src.width * src.height) / (w * h));
    const scale = Math.min(2, budget, src.width / w, src.height / h, 900 / w);
    const bw = Math.floor(w * scale),
      bh = Math.floor(h * scale);
    if (!bw || !bh) return;
    if (target.width !== bw) target.width = bw;
    if (target.height !== bh) target.height = bh;
    const ratio = gl.getPixelRatio(),
      zoom = foot
        ? Math.min(bw / 0.31, bh / 0.145)
        : Math.min(bw / 0.628, bh / 0.302);
    view.top = (bh * 0.5) / zoom;
    view.bottom = -view.top;
    view.left = (-bw * 0.5) / zoom;
    view.right = -view.left;
    view.updateProjectionMatrix();
    gl.getViewport(viewport);
    gl.getScissor(scissor);
    const clipped = gl.getScissorTest();
    try {
      gl.setViewport(0, 0, bw / ratio, bh / ratio);
      gl.setScissor(0, 0, bw / ratio, bh / ratio);
      gl.setScissorTest(true);
      gl.render(scene, view);
      dest.globalCompositeOperation = "copy";
      dest.drawImage(src, 0, src.height - bh, bw, bh, 0, 0, bw, bh);
    } finally {
      gl.setScissorTest(clipped);
      gl.setScissor(scissor);
      gl.setViewport(viewport);
    }
  };
}
