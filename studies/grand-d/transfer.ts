import { CanvasTexture } from "three";

// Ink on the spruce, generated from curves and type. No bitmaps or maker's
// insignia. The grain and the specular layer continue over the transfer.
export function transfer() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 768;
  const pen = canvas.getContext("2d");
  if (!pen) return null;
  pen.translate(512, 384);
  pen.strokeStyle = "#fff";
  pen.fillStyle = "#fff";
  const tau = Math.PI * 2;
  for (let i = 0; i < 32; i++) {
    pen.beginPath();
    for (let j = 0; j <= 640; j++) {
      const a = (j * tau) / 640;
      const rosette = 1 + 0.088 * Math.cos(8 * a) + 0.027 * Math.cos(28 * a);
      const braid =
        rosette * (1 + 0.064 * Math.sin(20 * a + (i * tau) / 32)) +
        0.06 * Math.cos((i * tau) / 32);
      pen.lineTo(Math.cos(a) * 399 * braid, Math.sin(a) * 272 * braid);
    }
    pen.lineWidth = 2.84;
    pen.closePath();
    pen.stroke();
  }
  for (const [x, y, t] of [
    [307, 194, 8],
    [327, 208, 3],
    [453, 302, 4],
  ]) {
    pen.beginPath();
    pen.lineWidth = t;
    pen.ellipse(0, 0, x, y, 0, 0, tau);
    pen.stroke();
  }
  const diamond = (cx: number, cy: number, s: number) => {
    pen.beginPath();
    pen.moveTo(cx - s, cy);
    pen.lineTo(cx, cy - 0.73 * s);
    pen.lineTo(cx + s, cy);
    pen.lineTo(cx, cy + 0.73 * s);
    pen.closePath();
    pen.lineWidth = 7;
    pen.stroke();
  };
  diamond(0, -96, 44);
  for (const sign of [-1, 1]) {
    diamond(sign * 381, 0, 42);
    pen.beginPath();
    pen.moveTo(sign * 18, 93);
    pen.lineTo(sign * 138, 93);
    pen.lineWidth = 4;
    pen.stroke();
  }
  diamond(0, 93, 12);
  pen.textAlign = "center";
  pen.font = "italic 118px Georgia, serif";
  pen.fillText("Sourceae", 0, 46);
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}
