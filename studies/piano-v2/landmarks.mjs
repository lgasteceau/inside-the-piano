// Nominal projection from the camera right/up unit vectors in millimetres. Photos stay unwarped.
// The inset coordinates are eyeballed on the named unscaled reference sheets.
// They locate projected pivots or visible material features, never dimensions
// taken from a piano. They allow us to show residuals without warping a photo.
// Order of each 3D point is longitudinal Z, height Y, and lateral X in mm.
const rig = {
  pin: [448, 802],
  roll: [430, 791.6],
  lever: [381, 770],
  jack: [426, 753],
  heel: [401.303, 748],
  cradle: [350, 758],
  balance: [502, 715.5, -44.34],
  head: [297.0482113, 826.7755377],
  front: [737, 735, -59.3],
  shoe: [256.122285, 911.0195, -57.10787],
  seat: [263.21704, 888.6195, -54.115476],
};
// Each row gives the subject, centre X/Y and crop width on the sheet,
// then the 3D target (Z,Y), orthographic field width in mm and optional X.
// All three views of each subject share their azimuth and elevation.
const refs = {
  mim: {
    sheet: [880, 449],
    az: 85,
    el: 5,
    marks: {
      pin: [588, 183],
      roll: [608, 204],
      lever: [659, 239],
      jack: [579, 288],
      cradle: [731, 284],
      balance: [439, 370],
      front: [6, 349],
    },
    series: [
      ["entier", 480, 214, 1120, 486, 792, 590.74, -44.34],
      ["profil", 550, 224, 596, 450, 785, 314.36],
      ["balancier", 443, 355, 238, 500, 723, 125.53, -44.34],
    ],
  },
  berlin: {
    sheet: [730, 487],
    az: 118,
    el: 24,
    marks: {
      pin: [367, 130],
      roll: [405, 168],
      jack: [362, 274],
      lever: [479, 253],
      cradle: [606, 319],
      heel: [454, 332],
    },
    series: [
      ["chevalet", 428, 257, 600, 412.79, 764.93, 204],
      ["support", 440, 223, 352, 408.16, 777.45, 119.68],
      ["pilote", 450, 332, 184, 402.7, 746.4, 44.5],
    ],
  },
  levers: {
    sheet: [760, 570],
    az: 100,
    el: 12,
    marks: {
      pin: [202, 40],
      roll: [322, 122],
      jack: [245, 485],
      lever: [552, 247],
    },
    series: [
      ["chaine", 380, 285, 760, 413.91, 772.22, 104.5],
      ["rouleau", 322, 147, 388, 430.43, 787.25, 55.37],
      ["axe", 552, 247, 302, 381, 770, 47.8],
    ],
  },
  reglage: {
    sheet: [760, 570],
    az: 103,
    el: 12,
    marks: {
      pin: [253, 113],
      roll: [320, 172],
      jack: [250, 405],
      lever: [527, 285],
      cradle: [683, 389],
    },
    series: [
      ["levier", 380, 285, 760, 412.44, 772.22, 151.37],
      ["echappement", 310, 202, 463, 433.33, 782.71, 108.81],
      ["vis", 244, 156, 245, 449.25, 793.24, 57.58],
    ],
  },
  etouffoir: {
    sheet: [732, 488],
    az: -150,
    el: 17,
    marks: { shoe: [389, 166], seat: [380, 264] },
    series: [
      ["cordes", 378, 218, 566, 278, 894, 106, -43.9],
      ["patin", 385, 193, 280, 271, 900.6, 52.44, -49.27],
      ["contact", 383, 235, 231, 267, 893.7, 43.26, -51.14],
    ],
  },
  head: {
    sheet: [366, 487],
    az: 68,
    el: 17,
    marks: { head: [225, 280] },
    series: [
      ["tete", 183, 281, 366, 311.4, 828.6, 116],
      ["feutre", 225, 280, 218, 297, 827, 69.1],
      ["noyau", 225, 280, 140, 297, 827, 44.4],
    ],
  },
};
export const compositions = Object.entries(refs).flatMap(
  ([photo, { sheet, az, el, series, marks }]) =>
    series.map(([topic, cx, cy, sw, z, y, w, x = -33.54]) => {
      const a = (az * Math.PI) / 180,
        b = (el * Math.PI) / 180;
      const h = w * 0.75,
        sh = sw * 0.75;
      const deltas = Object.entries(marks)
        .map(([id, [ox, oy]]) => {
          const [u, v, t = -33.54] = rig[id],
            du = u - z,
            dv = v - y,
            dt = t - x;
          const ref = [0.5 + (ox - cx) / sw, 0.5 + (oy - cy) / sh];
          const render = [
            0.5 + (dt * Math.cos(a) - du * Math.sin(a)) / w,
            0.5 +
              (Math.sin(b) * (dt * Math.sin(a) + du * Math.cos(a)) -
                dv * Math.cos(b)) /
                h,
          ];
          const err =
            100 * Math.hypot(render[0] - ref[0], 0.75 * (render[1] - ref[1]));
          return { id, ref, render, err };
        })
        .filter((m) => [...m.ref, ...m.render].every((v) => v >= 0 && v <= 1));
      const crop = [
        (cx - sw / 2) / sheet[0],
        (cy - sh / 2) / sheet[1],
        sw / sheet[0],
        sh / sheet[1],
      ];
      const frame = [x * 0.001, y * 0.001, z * 0.001, a, b, 169 / w];
      return {
        id: `${photo}-${topic}`,
        photo,
        topic,
        az,
        el,
        w,
        h,
        sheet,
        frame,
        crop,
        deltas,
        ratio: series[0][3] / sw,
        ratio3d: series[0][6] / w,
        query:
          "capture&mode=comprendre&plan=detail&detail=escape&phase=repos&cadre=" +
          frame.join(","),
      };
    }),
);
